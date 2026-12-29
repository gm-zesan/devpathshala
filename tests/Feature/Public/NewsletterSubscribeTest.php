<?php

declare(strict_types=1);

use App\Models\NewsletterSubscriber;

it('subscribes a new email idempotently in bangla and english', function (): void {
    $this->from('/')
        ->post(route('newsletter.subscribe'), ['email' => 'Zesan@Example.com'])
        ->assertRedirect('/')
        ->assertSessionHas('subscribe_status', 'subscribed');

    $subscriber = NewsletterSubscriber::query()->firstWhere('email', 'zesan@example.com');
    expect($subscriber)->not->toBeNull()
        ->and($subscriber->locale)->toBe('bn')
        ->and($subscriber->source)->toBe('footer');

    // Re-submitting same email returns already_subscribed without duplicate row
    $this->from('/en')
        ->post(route('en.newsletter.subscribe'), ['email' => 'zesan@example.com'])
        ->assertRedirect('/en')
        ->assertSessionHas('subscribe_status', 'already_subscribed');

    expect(NewsletterSubscriber::query()->count())->toBe(1);
});

it('validates email format on newsletter subscription', function (): void {
    $this->from('/en')
        ->post(route('en.newsletter.subscribe'), ['email' => 'not-an-email'])
        ->assertRedirect('/en')
        ->assertSessionHasErrors('email');
});
