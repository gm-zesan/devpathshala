<?php

declare(strict_types=1);

use App\Enums\ArticleStatus;
use App\Models\Article;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('lists and filters articles in admin', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->get(route('admin.articles.index', ['track' => 'laravel-rust', 'status' => 'verified']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/articles/index')
            ->where('filters.track', 'laravel-rust')
            ->where('filters.status', 'verified')
            ->has('articles.data.0')
        );
});

it('updates overrides with validation and changes public visibility on status override', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();
    $admin = User::factory()->admin()->create();
    $article = Article::query()->where('slug', 'routing-for-laravel-developers')->firstOrFail();

    // Validation error on overly long seo_title
    $this->actingAs($admin)
        ->put(route('admin.articles.update', $article), [
            'seo_title' => str_repeat('a', 80),
            'seo_description' => 'Valid description',
            'sort_order' => 5,
            'is_listed' => true,
        ])
        ->assertSessionHasErrors('seo_title');

    // Valid update
    $this->actingAs($admin)
        ->put(route('admin.articles.update', $article), [
            'seo_title' => 'কাস্টম SEO শিরোনাম',
            'seo_description' => 'কাস্টম SEO বিবরণ',
            'sort_order' => 3,
            'is_listed' => false,
        ])
        ->assertRedirect(route('admin.articles.show', $article));

    $article->refresh();
    expect($article->seo_title)->toBe('কাস্টম SEO শিরোনাম')
        ->and($article->sort_order)->toBe(3)
        ->and($article->is_listed)->toBeFalse();

    // Status override to draft makes public route 404
    $this->get('/laravel-rust/routing-for-laravel-developers')->assertOk();

    $this->actingAs($admin)
        ->patch(route('admin.articles.status', $article), [
            'admin_status_override' => ArticleStatus::Draft->value,
        ])
        ->assertRedirect();

    $this->get('/laravel-rust/routing-for-laravel-developers')->assertNotFound();
});
