<?php

declare(strict_types=1);

use App\Enums\ArticleStatus;
use App\Models\Article;
use Inertia\Testing\AssertableInertia as Assert;

it('renders a verified article with html, toc, sources, and metadata', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    $this->get(route('articles.show', ['track' => 'laravel-rust', 'article' => 'routing-for-laravel-developers']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/articles/show')
            ->where('article.slug', 'routing-for-laravel-developers')
            ->where('article.frameworkVersion', '0.7.0')
            ->has('article.html')
            ->has('article.toc')
            ->has('article.sources')
        );

    $this->get(route('articles.show', ['track' => 'laravel-go', 'article' => 'laravel-go-vs-laravel-php']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/articles/show')
            ->where('article.slug', 'laravel-go-vs-laravel-php')
            ->where('article.content_type', 'comparison')
            ->where('article.frameworkVersion', '0.7.0')
            ->has('article.html')
        );

    $this->get(route('articles.show', ['track' => 'laravel-go', 'article' => 'build-a-url-shortener-with-laravel-go']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/articles/show')
            ->where('article.slug', 'build-a-url-shortener-with-laravel-go')
            ->where('article.content_type', 'project-tutorial')
            ->has('article.toc')
            ->has('article.html')
        );
});

it('renders a verified quick tip and returns 404 for non-tip on /tips', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    $this->get(route('tips.show', ['article' => 'tip-which-laravel']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/tips/show')
            ->where('article.slug', 'tip-which-laravel')
        );

    $this->get(route('tips.show', ['article' => 'routing-for-laravel-developers']))
        ->assertNotFound();
});

it('returns 404 for wrong track, draft override, and unknown slug', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    $this->get('/laravel-go/routing-for-laravel-developers')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page->component('errors/not-found'));

    $article = Article::query()->where('slug', 'routing-for-laravel-developers')->firstOrFail();
    $article->update(['admin_status_override' => ArticleStatus::Draft]);

    $this->get('/laravel-rust/routing-for-laravel-developers')
        ->assertNotFound();

    $this->get('/laravel-rust/does-not-exist-slug')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page->component('errors/not-found'));
});
