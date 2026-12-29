<?php

declare(strict_types=1);

use App\Actions\Kb\UpdateSearchIndex;
use App\Enums\ArticleStatus;
use App\Enums\ContentType;
use App\Enums\SyncStatus;
use App\Models\Article;
use App\Models\Lesson;
use App\Models\SyncRun;
use App\Models\Track;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Symfony\Component\Yaml\Yaml;

/**
 * @return Collection<int, array{locale: string, track: string, content_type: string, status: string, is_listed: bool}>
 */
function kbDiskFrontmatter(): Collection
{
    $entries = collect();

    foreach (['bn', 'en'] as $locale) {
        $dir = base_path("kb/{$locale}");
        if (! File::isDirectory($dir)) {
            continue;
        }

        foreach (File::allFiles($dir) as $file) {
            if ($file->getExtension() !== 'md') {
                continue;
            }

            $raw = File::get($file->getPathname());
            if (preg_match('/\A---\r?\n(.*?)\r?\n---/s', $raw, $matches) !== 1) {
                continue;
            }

            /** @var array<string, mixed> $fm */
            $fm = Yaml::parse($matches[1]) ?? [];
            $entries->push([
                'locale' => $locale,
                'track' => (string) ($fm['track'] ?? ''),
                'content_type' => (string) ($fm['content_type'] ?? ''),
                'status' => (string) ($fm['status'] ?? 'verified'),
                'is_listed' => (bool) ($fm['is_listed'] ?? true),
            ]);
        }
    }

    return $entries;
}

it('imports all verified bangla files from content-manifest, 3 tracks, and planned lessons idempotently', function (): void {
    $diskEntries = kbDiskFrontmatter();
    $expectedCount = $diskEntries->count();
    $bnEntries = $diskEntries->where('locale', 'bn');
    $expectedFts = $diskEntries
        ->filter(fn (array $e): bool => in_array($e['status'], ['verified', 'published'], true) && $e['is_listed'])
        ->count();

    $this->artisan('kb:sync', ['--strict' => true])
        ->assertSuccessful();

    expect(Article::query()->count())->toBe($expectedCount)
        ->and(Article::query()->where('locale', 'bn')->count())->toBe($bnEntries->count())
        ->and(Article::query()->where('locale', 'en')->count())->toBe($diskEntries->where('locale', 'en')->count())
        ->and(Article::query()->where('locale', 'bn')->articles()->count())->toBe($bnEntries->where('content_type', '!=', 'quick-tip')->count())
        ->and(Article::query()->where('locale', 'bn')->articles()->where('track', 'laravel-rust')->count())->toBe($bnEntries->where('content_type', '!=', 'quick-tip')->where('track', 'laravel-rust')->count())
        ->and(Article::query()->where('locale', 'bn')->articles()->where('track', 'laravel-go')->count())->toBe($bnEntries->where('content_type', '!=', 'quick-tip')->where('track', 'laravel-go')->count())
        ->and(Article::query()->where('locale', 'bn')->where('content_type', ContentType::ProjectTutorial)->count())->toBe($bnEntries->where('content_type', ContentType::ProjectTutorial->value)->count())
        ->and(Article::query()->where('locale', 'bn')->where('content_type', ContentType::Comparison)->count())->toBe($bnEntries->where('content_type', ContentType::Comparison->value)->count())
        ->and(Article::query()->where('locale', 'bn')->quickTips()->count())->toBe($bnEntries->where('content_type', 'quick-tip')->count())
        ->and(Track::query()->count())->toBe(3)
        ->and(Lesson::query()->where('curriculum_status', 'planned')->count())->toBeGreaterThan(0)
        ->and(Lesson::query()->where('curriculum_status', 'verified')->count())->toBeGreaterThanOrEqual(71);

    $ftsCount = (int) DB::selectOne('SELECT COUNT(*) as total FROM article_search')->total;
    expect($ftsCount)->toBe($expectedFts);

    // Second run must be a no-op
    $this->artisan('kb:sync', ['--strict' => true])
        ->assertSuccessful();

    $latestRun = SyncRun::query()->latest('id')->first();
    expect($latestRun)->not->toBeNull()
        ->and($latestRun->status)->toBe(SyncStatus::Success)
        ->and($latestRun->files_seen)->toBe($expectedCount)
        ->and($latestRun->created_count)->toBe(0)
        ->and($latestRun->updated_count)->toBe(0)
        ->and($latestRun->unchanged_count)->toBe($expectedCount)
        ->and(Article::query()->count())->toBe($expectedCount);
});

it('renders callouts, code comparison tabs including go, mermaid placeholders, tables, toc, and rewrites internal links', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    $routing = Article::query()->where('slug', 'routing-for-laravel-developers')->firstOrFail();
    expect($routing->toc)->not->toBeEmpty()
        ->and($routing->html)->toContain('data-code-compare')
        ->and($routing->html)->toContain('mermaid-diagram')
        ->and($routing->html)->toContain('table-scroll')
        ->and($routing->html)->not->toContain('/content/');

    $goComparison = Article::query()->where('slug', 'laravel-go-vs-laravel-php')->firstOrFail();
    expect($goComparison->content_type)->toBe(ContentType::Comparison)
        ->and($goComparison->html)->toContain('data-code-compare')
        ->and($goComparison->html)->toContain('data-lang="go"')
        ->and($goComparison->html)->toContain('data-lang="php"')
        ->and($goComparison->html)->toContain('table-scroll')
        ->and($goComparison->html)->not->toContain('/content/');

    $tutorial = Article::query()->where('slug', 'build-a-url-shortener-with-laravel-go')->firstOrFail();
    expect($tutorial->content_type)->toBe(ContentType::ProjectTutorial)
        ->and($tutorial->toc)->not->toBeEmpty()
        ->and($tutorial->html)->toContain('data-code-compare')
        ->and($tutorial->html)->toContain('mermaid-diagram')
        ->and($tutorial->html)->not->toContain('/content/');

    $allHtml = Article::query()->pluck('html')->implode("\n");
    expect($allHtml)->toContain('callout-tip')
        ->and($allHtml)->toContain('callout-warning')
        ->and($allHtml)->toContain('callout-note')
        ->and($allHtml)->not->toContain('/content/');
});

it('updates only a modified file and aborts cleanly on invalid frontmatter', function (): void {
    $expectedCount = kbDiskFrontmatter()->count();
    $fixturePath = storage_path('framework/testing/kb-sync-'.uniqid('', true));
    File::ensureDirectoryExists($fixturePath);
    File::copyDirectory(base_path('kb/bn'), $fixturePath.'/bn');
    File::copyDirectory(base_path('kb/en'), $fixturePath.'/en');
    File::copyDirectory(base_path('kb/data'), $fixturePath.'/data');

    try {
        config()->set('kb.path', $fixturePath);

        $this->artisan('kb:sync')->assertSuccessful();
        expect(Article::query()->count())->toBe($expectedCount);

        // Modify one file
        $targetFile = $fixturePath.'/bn/quick-tip/tip-which-laravel.md';
        $originalContent = File::get($targetFile);
        File::put($targetFile, $originalContent."\n\nঅতিরিক্ত পরীক্ষা নোট।\n");

        $this->artisan('kb:sync')->assertSuccessful();
        $updateRun = SyncRun::query()->latest('id')->firstOrFail();
        expect($updateRun->updated_count)->toBe(1)
            ->and($updateRun->unchanged_count)->toBe($expectedCount - 1);

        // Corrupt frontmatter on one file and verify sync aborts and keeps previous state
        $corruptFile = $fixturePath.'/bn/guide/routing-for-laravel-developers.md';
        $beforeHtml = Article::query()->where('locale', 'bn')->where('slug', 'routing-for-laravel-developers')->value('html');
        File::put($corruptFile, "---\nid: \"routing-for-laravel-developers\"\ntrack: \"invalid-track\"\n---\n# Broken\n");

        $this->artisan('kb:sync')->assertFailed();

        $failedRun = SyncRun::query()->latest('id')->firstOrFail();
        expect($failedRun->status)->toBe(SyncStatus::Failed)
            ->and($failedRun->error_count)->toBeGreaterThan(0)
            ->and(Article::query()->count())->toBe($expectedCount)
            ->and(Article::query()->where('locale', 'bn')->where('slug', 'routing-for-laravel-developers')->value('html'))->toBe($beforeHtml);
    } finally {
        File::deleteDirectory($fixturePath);
    }
});

it('excludes draft articles from fts search index', function (): void {
    $expectedFts = kbDiskFrontmatter()
        ->filter(fn (array $e): bool => in_array($e['status'], ['verified', 'published'], true) && $e['is_listed'])
        ->count();
    $this->artisan('kb:sync')->assertSuccessful();

    $article = Article::query()->where('slug', 'routing-for-laravel-developers')->firstOrFail();
    $article->update(['admin_status_override' => ArticleStatus::Draft]);

    app(UpdateSearchIndex::class)->upsertArticle($article->fresh());

    $ftsCount = (int) DB::selectOne('SELECT COUNT(*) as total FROM article_search')->total;
    expect($ftsCount)->toBe($expectedFts - 1);
});
