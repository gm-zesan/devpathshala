<?php

declare(strict_types=1);

use App\Models\Article;
use App\Models\NewsletterSubscriber;
use App\Models\Track;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('admin dashboard includes bilingual coverage and subscriber count', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();
    $admin = User::factory()->admin()->create();

    NewsletterSubscriber::query()->create([
        'email' => 'sub@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now(),
    ]);

    $this->actingAs($admin)
        ->get('/admin')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/dashboard')
            ->where('stats.subscribersCount', 1)
            ->has('localeCoverage.bnArticles')
            ->has('localeCoverage.enArticles')
        );
});

test('admin can filter articles and quick tips by locale and run bulk actions', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->get('/admin/articles?locale=en')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/articles/index')
            ->where('filters.locale', 'en')
        );

    $this->actingAs($admin)
        ->get('/admin/quick-tips?locale=bn')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/quick-tips/index')
            ->where('filters.locale', 'bn')
        );

    $ids = Article::query()->limit(2)->pluck('id')->all();

    $this->actingAs($admin)
        ->post('/admin/articles/bulk', [
            'ids' => $ids,
            'action' => 'draft',
        ])
        ->assertRedirect();

    expect(Article::query()->whereIn('id', $ids)->pluck('admin_status_override')->map->value->all())
        ->toBe(['draft', 'draft']);
});

test('admin can toggle track visibility and bulk delete subscribers and view create guide page', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();
    $admin = User::factory()->admin()->create();
    $track = Track::query()->firstOrFail();
    $initialVisibility = $track->is_visible;

    $this->actingAs($admin)
        ->patch("/admin/tracks/{$track->id}/visibility")
        ->assertRedirect();

    expect($track->fresh()->is_visible)->toBe(! $initialVisibility);

    $sub1 = NewsletterSubscriber::query()->create([
        'email' => 'bulk1@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now(),
    ]);
    $sub2 = NewsletterSubscriber::query()->create([
        'email' => 'bulk2@example.com',
        'locale' => 'en',
        'source' => 'footer',
        'subscribed_at' => now(),
    ]);

    $this->actingAs($admin)
        ->post('/admin/subscribers/bulk-delete', [
            'ids' => [$sub1->id, $sub2->id],
        ])
        ->assertRedirect();

    $this->assertDatabaseMissing('newsletter_subscribers', ['id' => $sub1->id]);
    $this->assertDatabaseMissing('newsletter_subscribers', ['id' => $sub2->id]);

    $this->actingAs($admin)
        ->get('/admin/guides/create')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/articles/create')
            ->has('options.tracks')
        );
});
