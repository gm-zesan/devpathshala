<?php

declare(strict_types=1);

use App\Enums\Data\Framework;
use App\Enums\Data\NewsStatus;
use App\Enums\Data\RefreshStatus;
use App\Models\BenchmarkDataset;
use App\Models\BenchmarkTest;
use App\Models\CrateDailyDownload;
use App\Models\DataRefreshRun;
use App\Models\NewsItem;
use App\Models\Release;
use App\Models\Resource;
use App\Models\StatSnapshot;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

it('imports seed files idempotently without duplicating rows', function (): void {
    $this->artisan('data:import-seed')->assertSuccessful();

    $counts = [
        'datasets' => BenchmarkDataset::query()->count(),
        'tests' => BenchmarkTest::query()->count(),
        'releases' => Release::query()->count(),
        'news' => NewsItem::query()->count(),
        'resources' => Resource::query()->count(),
    ];

    expect($counts['datasets'])->toBe(2)
        ->and($counts['tests'])->toBe(16)
        ->and($counts['releases'])->toBe(22)
        ->and($counts['news'])->toBe(12)
        ->and($counts['resources'])->toBe(33);

    $this->artisan('data:import-seed')->assertSuccessful();

    expect(BenchmarkDataset::query()->count())->toBe($counts['datasets'])
        ->and(BenchmarkTest::query()->count())->toBe($counts['tests'])
        ->and(Release::query()->count())->toBe($counts['releases'])
        ->and(NewsItem::query()->count())->toBe($counts['news'])
        ->and(Resource::query()->count())->toBe($counts['resources']);
});

it('refreshes stats from official APIs, computes daily downloads, and handles ETag 304', function (): void {
    Http::fake([
        'api.github.com/repos/*' => function (Request $request) {
            if ($request->hasHeader('If-None-Match', '"etag-gh"')) {
                return Http::response('', 304, ['x-ratelimit-remaining' => '59']);
            }
            if (str_contains($request->url(), '/contributors')) {
                return Http::response([['id' => 1]], 200, [
                    'x-ratelimit-remaining' => '58',
                    'Link' => '<https://api.github.com/repos/x/y/contributors?per_page=1&page=42>; rel="last"',
                ]);
            }

            return Http::response([
                'html_url' => 'https://github.com/laravel/rust',
                'stargazers_count' => 4001,
                'forks_count' => 210,
                'open_issues_count' => 7,
                'subscribers_count' => 45,
                'default_branch' => '0.x',
                'license' => ['spdx_id' => 'MIT'],
                'created_at' => '2026-10-05T12:48:56Z',
            ], 200, [
                'ETag' => '"etag-gh"',
                'x-ratelimit-remaining' => '59',
            ]);
        },
        'api.github.com/search/issues*' => Http::response(['total_count' => 3], 200, ['x-ratelimit-remaining' => '29']),
        'crates.io/api/v1/crates/laravel-rust' => Http::response([
            'crate' => ['downloads' => 540000, 'recent_downloads' => 540000, 'newest_version' => '0.7.0', 'created_at' => '2026-11-29T21:20:36Z'],
            'versions' => [['num' => '0.7.0', 'created_at' => '2026-12-27T00:09:34Z', 'downloads' => 26000, 'yanked' => false]],
        ], 200),
        'crates.io/api/v1/crates/laravel-rust/downloads' => Http::response([
            'version_downloads' => [
                ['date' => '2026-12-28', 'downloads' => 20000],
                ['date' => '2026-12-28', 'downloads' => 4000],
            ],
            'meta' => [
                'extra_downloads' => [
                    ['date' => '2026-12-28', 'downloads' => 501],
                ],
            ],
        ], 200),
        'proxy.golang.org/go.laravel.com/@latest' => Http::response(['Version' => 'v0.7.0', 'Time' => '2026-12-27T00:02:42Z'], 200),
        'proxy.golang.org/go.laravel.com/@v/list' => Http::response("v0.6.0\nv0.7.0\n", 200),
        'pkg.go.dev/go.laravel.com' => Http::response('<div>Imported by: 510 modules</div>', 200),
    ]);

    $this->artisan('data:refresh-stats')->assertSuccessful();

    $daily = CrateDailyDownload::query()->where('date', '2026-12-28')->first();
    expect($daily?->downloads)->toBe(24501);

    $goSnap = StatSnapshot::query()->where('subject_type', 'go_module')->first();
    expect($goSnap?->metrics['imported_by_modules'])->toBe(510);

    // Second run triggers 304 ETag reuse cleanly
    $this->artisan('data:refresh-stats')->assertSuccessful();
});

it('preserves old values and records partial/failed run when GitHub returns 403 rate limit', function (): void {
    $this->artisan('data:import-seed')->assertSuccessful();

    Http::fake([
        'api.github.com/*' => Http::response(['message' => 'API rate limit exceeded'], 403, [
            'x-ratelimit-remaining' => '0',
            'x-ratelimit-reset' => (string) (time() + 600),
        ]),
        'crates.io/*' => Http::response([], 500),
        'proxy.golang.org/*' => Http::response([], 500),
        'pkg.go.dev/*' => Http::response('', 500),
    ]);

    $this->artisan('data:refresh-stats')->assertFailed();

    $run = DataRefreshRun::query()->latest('id')->first();
    expect($run?->status)->toBe(RefreshStatus::Failed);

    $rustSnap = StatSnapshot::query()
        ->where('subject_type', 'github_repo')
        ->where('subject_key', 'laravel/rust')
        ->first();
    expect($rustSnap?->metrics['stars'])->toBe(3990);
});

it('refreshes releases from annotated and lightweight git tags without overwriting summary_locked', function (): void {
    Release::query()->create([
        'framework' => Framework::LaravelRust,
        'version' => '0.7.0',
        'tag' => 'v0.7.0',
        'released_at' => '2026-12-27 00:09:34',
        'released_at_source' => 'crates.io',
        'highlights_bn' => ['Locked BN'],
        'highlights_en' => ['Locked EN'],
        'breaking_changes_bn' => [],
        'breaking_changes_en' => [],
        'source_url' => 'https://crates.io/crates/laravel-rust/0.7.0',
        'summary_locked' => true,
        'needs_summary' => false,
    ]);

    Http::fake([
        'api.github.com/repos/laravel/rust-framework/tags*' => Http::response([
            ['name' => 'v0.7.0', 'commit' => ['sha' => 'abc1']],
            ['name' => 'v0.8.0', 'commit' => ['sha' => 'abc2']],
        ], 200),
        'api.github.com/repos/laravel/rust-framework/git/ref/tags/v0.7.0' => Http::response(['object' => ['type' => 'tag', 'sha' => 'tag1']], 200),
        'api.github.com/repos/laravel/rust-framework/git/tags/tag1' => Http::response(['tagger' => ['date' => '2026-12-27T00:09:00Z'], 'object' => ['sha' => 'abc1']], 200),
        'api.github.com/repos/laravel/rust-framework/git/ref/tags/v0.8.0' => Http::response(['object' => ['type' => 'commit', 'sha' => 'abc2']], 200),
        'api.github.com/repos/laravel/rust-framework/commits/abc2' => Http::response(['commit' => ['committer' => ['date' => '2026-12-29T10:00:00Z']]], 200),
        'api.github.com/repos/laravel/go-framework/tags*' => Http::response([], 200),
        'raw.githubusercontent.com/*' => Http::response('', 404),
        'crates.io/api/v1/crates/laravel-rust' => Http::response([
            'crate' => ['downloads' => 540000],
            'versions' => [['num' => '0.7.0', 'created_at' => '2026-12-27T00:09:34Z', 'yanked' => false]],
        ], 200),
        'proxy.golang.org/go.laravel.com/@v/list' => Http::response('', 200),
    ]);

    $this->artisan('data:refresh-releases')->assertSuccessful();

    $locked = Release::query()->where('framework', 'laravel-rust')->where('version', '0.7.0')->first();
    expect($locked?->highlights_en)->toBe(['Locked EN'])
        ->and($locked?->summary_locked)->toBeTrue();

    $newRel = Release::query()->where('framework', 'laravel-rust')->where('version', '0.8.0')->first();
    expect($newRel?->needs_summary)->toBeTrue()
        ->and($newRel?->is_published)->toBeFalse()
        ->and($newRel?->git_tag_kind)->toBe('lightweight');

    $this->get('/en/releases?framework=laravel-rust')
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('releases', fn ($rows) => collect($rows)->pluck('version')->doesntContain('0.8.0'))
        );
});

it('creates draft news items without duplicating by source_url and records 429 as unknown in link checker', function (): void {
    Http::fake([
        'laravel.com/feed' => Http::response(<<<'XML'
<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <item>
    <title>Introducing Laravel Rust Beta</title>
    <link>https://laravel.com/blog/introducing-laravel-rust</link>
    <description>New Laravel Rust framework post.</description>
    <pubDate>Mon, 29 Dec 2026 12:00:00 +0000</pubDate>
  </item>
</channel></rss>
XML, 200),
    ]);

    $this->artisan('data:refresh-news')->assertSuccessful();
    $this->artisan('data:refresh-news')->assertSuccessful();

    $items = NewsItem::query()->where('source_url', 'https://laravel.com/blog/introducing-laravel-rust')->get();
    expect($items)->toHaveCount(1)
        ->and($items->first()?->status)->toBe(NewsStatus::Draft);

    Resource::query()->create([
        'slug' => 'rate-limited-link',
        'category' => 'documentation',
        'tracks' => ['laravel-rust'],
        'url' => 'https://example.com/rate-limited',
        'title_bn' => 'টেস্ট',
        'title_en' => 'Test',
        'sort_order' => 1,
        'is_published' => true,
    ]);

    Http::fake([
        'example.com/*' => Http::response('Too Many Requests', 429),
        'laravel.com/*' => Http::response('OK', 200),
    ]);

    $this->artisan('data:check-links')->assertSuccessful();

    $resource = Resource::query()->where('slug', 'rate-limited-link')->first();
    expect($resource?->http_status)->toBeNull()
        ->and($resource?->link_checked_at)->not->toBeNull();
});

it('registers scheduled data refresh commands in console schedule', function (): void {
    $events = collect(app(Schedule::class)->events())->map(fn ($e) => $e->command)->implode(' ');

    expect($events)->toContain('data:refresh-stats')
        ->toContain('data:refresh-releases')
        ->toContain('data:refresh-news')
        ->toContain('data:check-links');
});
