<?php

declare(strict_types=1);

use App\Models\NewsletterSubscriber;
use Inertia\Testing\AssertableInertia as Assert;

it('unsubscribes a subscriber via token in bangla and english', function (): void {
    $bnSubscriber = NewsletterSubscriber::query()->create([
        'email' => 'bn-user@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now(),
    ]);

    $this->get(route('newsletter.unsubscribe', ['token' => $bnSubscriber->unsubscribe_token]))
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/unsubscribe')
            ->where('email', 'bn-user@example.com'));

    expect($bnSubscriber->fresh()->unsubscribed_at)->not->toBeNull();

    $enSubscriber = NewsletterSubscriber::query()->create([
        'email' => 'en-user@example.com',
        'locale' => 'en',
        'source' => 'footer',
        'subscribed_at' => now(),
    ]);

    $this->get(route('en.newsletter.unsubscribe', ['token' => $enSubscriber->unsubscribe_token]))
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/unsubscribe')
            ->where('email', 'en-user@example.com'));

    expect($enSubscriber->fresh()->unsubscribed_at)->not->toBeNull();
});

it('returns 404 for unknown unsubscribe tokens', function (): void {
    $this->get(route('newsletter.unsubscribe', ['token' => 'invalidtoken123456']))
        ->assertNotFound();
});
