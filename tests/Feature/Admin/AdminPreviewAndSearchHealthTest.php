<?php

declare(strict_types=1);

use App\Actions\Kb\RenderArticleHtml;
use App\Models\Article;
use Illuminate\Support\Facades\DB;

it('renders sanitized callouts in markdown renderer and populates fts5 search index', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();
    $expectedPublicCount = Article::query()->public()->listed()->count();

    $rendered = app(RenderArticleHtml::class)->execute(
        "## প্রিভিউ হেডিং\n\n> [!TIP]\n> এটি একটি টিপস।\n\n<script>alert('xss')</script>",
    );

    expect($rendered->html)
        ->toContain('callout-tip')
        ->not->toContain('<script>');
    expect($rendered->toc)->not->toBeEmpty();
    expect($rendered->computedReadTimeMin)->toBeGreaterThanOrEqual(1);

    $ftsCount = (int) DB::selectOne('SELECT COUNT(*) AS total FROM article_search')->total;
    expect($ftsCount)->toBe($expectedPublicCount);
});
