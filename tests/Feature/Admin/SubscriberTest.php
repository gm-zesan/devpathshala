<?php

declare(strict_types=1);

use App\Models\NewsletterSubscriber;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests and non-admin users cannot access admin subscribers', function (): void {
    $this->get('/admin/subscribers')->assertRedirect('/login');

    $user = User::factory()->create(['is_admin' => false]);
    $this->actingAs($user)
        ->get('/admin/subscribers')
        ->assertForbidden();
});

test('admin can view and filter newsletter subscribers', function (): void {
    $admin = User::factory()->create(['is_admin' => true]);

    NewsletterSubscriber::query()->create([
        'email' => 'bangla@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now()->subDay(),
        'confirmed_at' => now()->subDay(),
    ]);

    NewsletterSubscriber::query()->create([
        'email' => 'english@example.com',
        'locale' => 'en',
        'source' => 'footer',
        'subscribed_at' => now(),
        'confirmed_at' => now(),
    ]);

    $this->actingAs($admin)
        ->get('/admin/subscribers')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/subscribers/index')
            ->where('stats.total', 2)
            ->where('stats.bn', 1)
            ->where('stats.en', 1)
            ->has('subscribers.data', 2)
        );

    $this->actingAs($admin)
        ->get('/admin/subscribers?locale=en&q=english')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/subscribers/index')
            ->has('subscribers.data', 1)
            ->where('subscribers.data.0.email', 'english@example.com')
        );
});

test('admin can export and delete newsletter subscribers', function (): void {
    $admin = User::factory()->create(['is_admin' => true]);

    $subscriber = NewsletterSubscriber::query()->create([
        'email' => 'export-me@example.com',
        'locale' => 'bn',
        'source' => '=SUM(1,2)',
        'subscribed_at' => now(),
        'confirmed_at' => now(),
    ]);

    $exportResponse = $this->actingAs($admin)
        ->get('/admin/subscribers/export');

    $exportResponse->assertOk();
    expect((string) $exportResponse->headers->get('content-type'))->toContain('text/csv');
    $csv = $exportResponse->streamedContent();
    expect($csv)->toContain('export-me@example.com')
        ->and($csv)->toContain('Status')
        ->and($csv)->toContain('Unsubscribed At')
        ->and($csv)->toContain("'=SUM(1,2)");

    $this->actingAs($admin)
        ->delete("/admin/subscribers/{$subscriber->id}")
        ->assertRedirect();

    $this->assertDatabaseMissing('newsletter_subscribers', [
        'id' => $subscriber->id,
    ]);
});
