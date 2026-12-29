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
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;

function manifestFileCount(): int
{
    /** @var array{file_count: int} $manifest */
    $manifest = json_decode(File::get(base_path('kb/data/content-manifest.json')), true, 512, JSON_THROW_ON_ERROR);

    return (int) $manifest['file_count'];
}

it('imports all verified bangla files from content-manifest, 3 tracks, and planned lessons idempotently', function (): void {
    $expectedCount = manifestFileCount();

    $this->artisan('kb:sync', ['--strict' => true])
        ->assertSuccessful();

    expect(Article::query()->count())->toBe($expectedCount)
        ->and(Article::query()->where('locale', 'bn')->count())->toBe(71)
        ->and(Article::query()->where('locale', 'en')->count())->toBeGreaterThanOrEqual(1)
        ->and(Article::query()->where('locale', 'bn')->articles()->count())->toBe(32)
        ->and(Article::query()->where('locale', 'bn')->articles()->where('track', 'laravel-rust')->count())->toBe(18)
        ->and(Article::query()->where('locale', 'bn')->articles()->where('track', 'laravel-go')->count())->toBe(14)
        ->and(Article::query()->where('locale', 'bn')->where('content_type', ContentType::ProjectTutorial)->count())->toBe(2)
        ->and(Article::query()->where('locale', 'bn')->where('content_type', ContentType::Comparison)->count())->toBe(1)
        ->and(Article::query()->where('locale', 'bn')->quickTips()->count())->toBe(39)
        ->and(Track::query()->count())->toBe(3)
        ->and(Lesson::query()->where('curriculum_status', 'planned')->count())->toBeGreaterThan(0)
        ->and(Lesson::query()->where('curriculum_status', 'verified')->count())->toBe(71);

    $ftsCount = (int) DB::selectOne('SELECT COUNT(*) as total FROM article_search')->total;
    expect($ftsCount)->toBe($expectedCount);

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
    $expectedCount = manifestFileCount();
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
    $expectedCount = manifestFileCount();
    $this->artisan('kb:sync')->assertSuccessful();

    $article = Article::query()->where('slug', 'routing-for-laravel-developers')->firstOrFail();
    $article->update(['admin_status_override' => ArticleStatus::Draft]);

    app(UpdateSearchIndex::class)->upsertArticle($article->fresh());

    $ftsCount = (int) DB::selectOne('SELECT COUNT(*) as total FROM article_search')->total;
    expect($ftsCount)->toBe($expectedCount - 1);
});
