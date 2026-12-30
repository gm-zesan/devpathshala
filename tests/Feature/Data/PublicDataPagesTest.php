<?php

declare(strict_types=1);

use App\Enums\Data\NewsKind;
use App\Enums\Data\NewsStatus;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTarget;
use App\Enums\Data\RefreshTrigger;
use App\Models\DataRefreshRun;
use App\Models\NewsItem;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

it('renders all public data page routes with correct Inertia components and locales', function (string $url, string $component, string $expectedLocale): void {
    $this->artisan('data:import-seed')->assertSuccessful();

    $response = $this->get($url);

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component($component)
        ->where('locale', $expectedLocale)
    );
})->with([
    ['/stats', 'data/stats', 'bn'],
    ['/en/stats', 'data/stats', 'en'],
    ['/releases', 'data/releases', 'bn'],
    ['/en/releases', 'data/releases', 'en'],
    ['/blog', 'data/blog', 'bn'],
    ['/en/blog', 'data/blog', 'en'],
    ['/resources', 'data/resources', 'bn'],
    ['/en/resources', 'data/resources', 'en'],
]);

it('shows last good snapshot on stats page when last refresh failed and keeps go downloadCount null', function (): void {
    $this->artisan('data:import-seed')->assertSuccessful();

    DataRefreshRun::query()->create([
        'target' => RefreshTarget::Stats,
        'trigger' => RefreshTrigger::Schedule,
        'status' => RefreshStatus::Failed,
        'started_at' => now()->subMinutes(5),
        'finished_at' => now()->subMinutes(4),
        'message' => 'Upstream timeout',
        'errors' => ['timeout'],
    ]);

    $this->get('/en/stats')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('lastUpdated.lastRunFailed', true)
            ->where('goModule.downloadCount', null)
            ->has('repos', 4)
        );
});

it('orders releases newest first, sets latest flags, and filters by framework', function (): void {
    $this->artisan('data:import-seed')->assertSuccessful();

    $this->get('/en/releases?framework=laravel-go')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('framework', 'laravel-go')
            ->where('releases.0.version', '0.7.0')
            ->where('releases.0.isLatest', true)
        );
});

it('shows only published news items, hides drafts, filters, and paginates', function (): void {
    $this->artisan('data:import-seed')->assertSuccessful();

    NewsItem::query()->create([
        'slug' => 'secret-draft-item',
        'kind' => NewsKind::Announcement,
        'tracks' => ['laravel-rust'],
        'published_at' => now(),
        'source_name' => 'Laravel Blog',
        'source_url' => 'https://laravel.com/blog/draft-only',
        'title_bn' => 'ড্রাফট',
        'title_en' => 'Secret Draft Item',
        'summary_bn' => 'ড্রাফট',
        'summary_en' => 'Hidden draft',
        'tags' => ['draft'],
        'status' => NewsStatus::Draft,
    ]);

    $this->get('/en/blog?track=laravel-rust')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.track', 'laravel-rust')
            ->where('items', fn ($items) => collect($items)->pluck('slug')->doesntContain('secret-draft-item'))
        );
});

it('groups published resources by category and filters by track', function (): void {
    $this->artisan('data:import-seed')->assertSuccessful();

    $this->get('/en/resources?track=laravel-go')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('track', 'laravel-go')
            ->has('groups')
        );
});

it('renders empty states cleanly when data tables are empty', function (): void {
    $this->get('/stats')->assertOk();
    $this->get('/releases')->assertOk();
    $this->get('/blog')->assertOk();
    $this->get('/resources')->assertOk();
});

it('includes data page URLs with hreflang alternates in sitemap.xml', function (): void {
    $this->artisan('data:import-seed')->assertSuccessful();

    $sitemap = $this->get('/sitemap.xml');
    $sitemap->assertOk();
    $xml = $sitemap->getContent();
    foreach (['/stats', '/en/stats', '/releases', '/en/releases', '/blog', '/en/blog', '/resources', '/en/resources'] as $path) {
        expect($xml)->toContain($path);
    }
    expect($xml)->toContain('hreflang="bn"')->toContain('hreflang="en"');
});
