<?php

declare(strict_types=1);

use App\Mail\ConfirmSubscriptionMail;
use App\Mail\WelcomeSubscriberMail;
use App\Models\NewsletterSubscriber;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;

it('sends double opt-in confirmation on subscribe and confirms via signed link', function (): void {
    Mail::fake();

    $this->from('/')
        ->post(route('newsletter.subscribe'), ['email' => 'Zesan@Example.com'])
        ->assertRedirect('/')
        ->assertSessionHas('subscribe_status', 'pending_confirmation');

    $subscriber = NewsletterSubscriber::query()->firstWhere('email', 'zesan@example.com');
    expect($subscriber)->not->toBeNull()
        ->and($subscriber->locale)->toBe('bn')
        ->and($subscriber->source)->toBe('footer')
        ->and($subscriber->confirmed_at)->toBeNull()
        ->and($subscriber->unsubscribe_token)->not->toBeEmpty();

    $confirmUrl = '';
    Mail::assertQueued(ConfirmSubscriptionMail::class, function (ConfirmSubscriptionMail $mail) use (&$confirmUrl): bool {
        $confirmUrl = $mail->confirmUrl;

        return $mail->hasTo('zesan@example.com');
    });

    // Confirm via signed URL
    $this->get($confirmUrl)->assertOk();
    expect($subscriber->fresh()->confirmed_at)->not->toBeNull();
    Mail::assertQueued(WelcomeSubscriberMail::class, 1);

    // Re-submitting same confirmed email returns same neutral status without sending extra mail
    $this->from('/en')
        ->post(route('en.newsletter.subscribe'), ['email' => 'zesan@example.com'])
        ->assertRedirect('/en')
        ->assertSessionHas('subscribe_status', 'pending_confirmation');

    expect(NewsletterSubscriber::query()->count())->toBe(1);
    Mail::assertQueuedCount(2); // 1 confirm + 1 welcome
});

it('allows unsubscribed users to re-subscribe via confirmation email', function (): void {
    Mail::fake();

    $subscriber = NewsletterSubscriber::query()->create([
        'email' => 'returning@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now()->subDays(5),
        'confirmed_at' => now()->subDays(5),
        'unsubscribed_at' => now()->subDay(),
    ]);

    $this->from('/en')
        ->post(route('en.newsletter.subscribe'), ['email' => 'returning@example.com'])
        ->assertRedirect('/en')
        ->assertSessionHas('subscribe_status', 'pending_confirmation');

    $subscriber->refresh();
    expect($subscriber->unsubscribed_at)->toBeNull()
        ->and($subscriber->confirmed_at)->toBeNull()
        ->and($subscriber->locale)->toBe('en');

    Mail::assertQueued(ConfirmSubscriptionMail::class, 1);
});

it('ignores honeypot submissions silently without saving or sending mail', function (): void {
    Mail::fake();

    $this->from('/')
        ->post(route('newsletter.subscribe'), [
            'email' => 'bot@example.com',
            'website' => 'https://spam.example.com',
        ])
        ->assertRedirect('/')
        ->assertSessionHas('subscribe_status', 'pending_confirmation');

    expect(NewsletterSubscriber::query()->count())->toBe(0);
    Mail::assertNothingQueued();
});

it('rejects unsigned or tampered confirmation links', function (): void {
    $subscriber = NewsletterSubscriber::query()->create([
        'email' => 'unsigned@example.com',
        'locale' => 'bn',
        'source' => 'footer',
        'subscribed_at' => now(),
    ]);

    $signed = URL::temporarySignedRoute('newsletter.confirm', now()->addHour(), ['subscriber' => $subscriber->id]);
    $tampered = str_replace('signature=', 'signature=bad', $signed);

    $this->get($tampered)->assertForbidden();
    expect($subscriber->fresh()->confirmed_at)->toBeNull();
});

it('validates email format and source on newsletter subscription', function (): void {
    $this->from('/en')
        ->post(route('en.newsletter.subscribe'), [
            'email' => 'not-an-email',
            'source' => 'invalid-source',
        ])
        ->assertRedirect('/en')
        ->assertSessionHasErrors(['email', 'source']);
});
