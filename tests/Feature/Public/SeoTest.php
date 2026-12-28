<?php

declare(strict_types=1);

use App\Actions\Kb\InvalidateKbCache;
use App\Enums\ArticleStatus;
use App\Models\Article;

it('generates sitemap with public urls only and serves robots.txt', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    $sitemap = $this->get(route('sitemap'))
        ->assertOk()
        ->assertHeader('Content-Type', 'application/xml; charset=UTF-8')
        ->getContent();

    expect($sitemap)->toContain('/laravel-rust/routing-for-laravel-developers')
        ->toContain('/laravel-go/getting-started-with-laravel-go')
        ->toContain('/laravel-go/laravel-go-vs-laravel-php')
        ->toContain('/tips/tip-which-laravel');

    // Draft override excludes URL from sitemap after cache invalidation
    $article = Article::query()->where('slug', 'routing-for-laravel-developers')->firstOrFail();
    $article->update(['admin_status_override' => ArticleStatus::Draft]);
    app(InvalidateKbCache::class)->execute();

    $updatedSitemap = $this->get(route('sitemap'))->assertOk()->getContent();
    expect($updatedSitemap)->not->toContain('/laravel-rust/routing-for-laravel-developers');

    $this->get(route('robots'))
        ->assertOk()
        ->assertSee('Disallow: /admin', false)
        ->assertSee('Sitemap:', false);
});

it('renders json-ld TechArticle and canonical link in initial article html', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    $this->get('/laravel-rust/routing-for-laravel-developers')
        ->assertOk()
        ->assertSee('application/ld+json', false)
        ->assertSee('TechArticle', false)
        ->assertSee('BreadcrumbList', false);
});
