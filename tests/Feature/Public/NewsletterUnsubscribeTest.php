<?php

declare(strict_types=1);

use App\Models\NewsletterSubscriber;
use Inertia\Testing\AssertableInertia as Assert;

it('does not unsubscribe on GET and unsubscribes on POST in bangla and english', function (): void {
    $bnSubscriber = NewsletterSubscriber::query()->create([
        'email' => 'bn-user@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now(),
        'confirmed_at' => now(),
    ]);

    // GET only shows confirmation page without mutating state
    $this->get(route('newsletter.unsubscribe', ['token' => $bnSubscriber->unsubscribe_token]))
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/unsubscribe')
            ->where('email', 'bn-user@example.com')
            ->where('unsubscribed', false));

    expect($bnSubscriber->fresh()->unsubscribed_at)->toBeNull();

    // POST performs the unsubscribe
    $this->post(route('newsletter.unsubscribe.confirm', ['token' => $bnSubscriber->unsubscribe_token]))
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/unsubscribe')
            ->where('unsubscribed', true));

    expect($bnSubscriber->fresh()->unsubscribed_at)->not->toBeNull();

    $enSubscriber = NewsletterSubscriber::query()->create([
        'email' => 'en-user@example.com',
        'locale' => 'en',
        'source' => 'footer',
        'subscribed_at' => now(),
        'confirmed_at' => now(),
    ]);

    $this->get(route('en.newsletter.unsubscribe', ['token' => $enSubscriber->unsubscribe_token]))
        ->assertSuccessful()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/unsubscribe')
            ->where('unsubscribed', false));

    expect($enSubscriber->fresh()->unsubscribed_at)->toBeNull();

    // Also works with RFC 8058 One-Click POST body without CSRF token
    $this->post(route('en.newsletter.unsubscribe.confirm', ['token' => $enSubscriber->unsubscribe_token]), [
        'List-Unsubscribe' => 'One-Click',
    ])->assertSuccessful();

    expect($enSubscriber->fresh()->unsubscribed_at)->not->toBeNull();
});

it('returns 404 for unknown unsubscribe tokens', function (): void {
    $this->get(route('newsletter.unsubscribe', ['token' => 'invalidtoken123456']))
        ->assertNotFound();
    $this->post(route('newsletter.unsubscribe.confirm', ['token' => 'invalidtoken123456']))
        ->assertNotFound();
});
