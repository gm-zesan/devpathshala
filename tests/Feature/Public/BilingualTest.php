<?php

declare(strict_types=1);

use App\Models\Article;
use Inertia\Testing\AssertableInertia as Assert;

it('serves bangla at root and english under /en with hreflang alternates without browser auto-redirect', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    // First visit at root with Accept-Language: en stays in Bangla (no redirect)
    $this->withHeaders(['Accept-Language' => 'en-US,en;q=0.9'])
        ->get('/')
        ->assertOk()
        ->assertSee('<html lang="bn"', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/home')
            ->where('locale', 'bn')
            ->has('seo.alternates.bn')
            ->has('seo.alternates.en')
            ->has('seo.alternates.x-default')
        );

    $this->get('/en')
        ->assertOk()
        ->assertSee('<html lang="en"', false)
        ->assertPlainCookie('devpathshala_locale', 'en')
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/home')
            ->where('locale', 'en')
        );
});

it('serves translated english guide at /en and falls back gracefully to bangla for untranslated guides', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    // Translated English guide
    $this->get('/en/laravel-rust/getting-started-with-laravel-rust')
        ->assertOk()
        ->assertSee('<html lang="en"', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/articles/show')
            ->where('locale', 'en')
            ->where('article.locale', 'en')
            ->where('article.isFallbackLocale', false)
            ->where('article.slug', 'getting-started-with-laravel-rust')
            ->where('seo.title', 'Getting Started with Laravel Rust: Install and Build Your First App')
        );

    // Bangla version at root
    $this->get('/laravel-rust/getting-started-with-laravel-rust')
        ->assertOk()
        ->assertSee('<html lang="bn"', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/articles/show')
            ->where('locale', 'bn')
            ->where('article.locale', 'bn')
            ->where('article.isFallbackLocale', false)
        );

    // Remove English version of routing guide in test DB to verify Bangla-only fallback on /en
    Article::query()
        ->where('slug', 'routing-for-laravel-developers')
        ->where('locale', 'en')
        ->delete();

    $this->get('/en/laravel-rust/routing-for-laravel-developers')
        ->assertOk()
        ->assertSee('<html lang="en"', false)
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/articles/show')
            ->where('locale', 'en')
            ->where('article.locale', 'bn')
            ->where('article.isFallbackLocale', true)
        );
});

it('prioritizes current locale first in search suggestions', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    $enResponse = $this->getJson('/en/search/suggest?q=DeshCourier')
        ->assertOk()
        ->json('results');

    expect($enResponse)->not->toBeEmpty()
        ->and($enResponse[0]['locale'])->toBe('en');

    $bnResponse = $this->getJson('/search/suggest?q=DeshCourier')
        ->assertOk()
        ->json('results');

    expect($bnResponse)->not->toBeEmpty()
        ->and($bnResponse[0]['locale'])->toBe('bn');
});

it('keeps bn.json and en.json translation keys in sync', function (): void {
    $bn = json_decode((string) file_get_contents(lang_path('bn.json')), true, 512, JSON_THROW_ON_ERROR);
    $en = json_decode((string) file_get_contents(lang_path('en.json')), true, 512, JSON_THROW_ON_ERROR);

    $bnKeys = array_keys($bn);
    $enKeys = array_keys($en);
    sort($bnKeys);
    sort($enKeys);

    expect($bnKeys)->toBe($enKeys);
});
