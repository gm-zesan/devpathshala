<?php

declare(strict_types=1);

use App\Mail\WelcomeSubscriberMail;
use App\Models\NewsletterSubscriber;
use Illuminate\Support\Facades\Mail;

it('subscribes a new email idempotently in bangla and english and queues welcome email', function (): void {
    Mail::fake();

    $this->from('/')
        ->post(route('newsletter.subscribe'), ['email' => 'Zesan@Example.com'])
        ->assertRedirect('/')
        ->assertSessionHas('subscribe_status', 'subscribed');

    $subscriber = NewsletterSubscriber::query()->firstWhere('email', 'zesan@example.com');
    expect($subscriber)->not->toBeNull()
        ->and($subscriber->locale)->toBe('bn')
        ->and($subscriber->source)->toBe('footer')
        ->and($subscriber->unsubscribe_token)->not->toBeEmpty();

    Mail::assertQueued(WelcomeSubscriberMail::class, function (WelcomeSubscriberMail $mail): bool {
        return $mail->hasTo('zesan@example.com');
    });

    // Re-submitting same email returns already_subscribed without duplicate row or extra mail
    $this->from('/en')
        ->post(route('en.newsletter.subscribe'), ['email' => 'zesan@example.com'])
        ->assertRedirect('/en')
        ->assertSessionHas('subscribe_status', 'already_subscribed');

    expect(NewsletterSubscriber::query()->count())->toBe(1);
    Mail::assertQueuedCount(1);
});

it('allows unsubscribed users to re-subscribe cleanly', function (): void {
    Mail::fake();

    $subscriber = NewsletterSubscriber::query()->create([
        'email' => 'returning@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now()->subDays(5),
        'unsubscribed_at' => now()->subDay(),
    ]);

    $this->from('/en')
        ->post(route('en.newsletter.subscribe'), ['email' => 'returning@example.com'])
        ->assertRedirect('/en')
        ->assertSessionHas('subscribe_status', 'subscribed');

    $subscriber->refresh();
    expect($subscriber->unsubscribed_at)->toBeNull()
        ->and($subscriber->locale)->toBe('en');

    Mail::assertQueued(WelcomeSubscriberMail::class, 1);
});

it('validates email format on newsletter subscription', function (): void {
    $this->from('/en')
        ->post(route('en.newsletter.subscribe'), ['email' => 'not-an-email'])
        ->assertRedirect('/en')
        ->assertSessionHasErrors('email');
});
