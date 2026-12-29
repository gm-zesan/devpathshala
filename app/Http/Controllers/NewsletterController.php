<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\SubscribeNewsletterRequest;
use App\Mail\ConfirmSubscriptionMail;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;

class NewsletterController extends Controller
{
    public function __invoke(SubscribeNewsletterRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        // Honeypot trap: return neutral success without persisting or sending email
        if (isset($validated['website']) && trim((string) $validated['website']) !== '') {
            return back()->with('subscribe_status', 'pending_confirmation');
        }

        $email = mb_strtolower(trim((string) $validated['email']), 'UTF-8');
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $source = isset($validated['source']) && $validated['source'] !== ''
            ? (string) $validated['source']
            : 'footer';

        $subscriber = NewsletterSubscriber::query()->firstWhere('email', $email);

        if ($subscriber === null) {
            $subscriber = NewsletterSubscriber::query()->create([
                'email' => $email,
                'locale' => $locale,
                'source' => $source,
                'unsubscribe_token' => Str::random(48),
                'subscribed_at' => now(),
                'confirmed_at' => null,
                'unsubscribed_at' => null,
            ]);

            $this->queueConfirmation($subscriber);
        } elseif ($subscriber->unsubscribed_at !== null || $subscriber->confirmed_at === null) {
            $subscriber->update([
                'locale' => $locale,
                'source' => $source,
                'subscribed_at' => now(),
                'confirmed_at' => null,
                'unsubscribed_at' => null,
            ]);
            $subscriber->ensureUnsubscribeToken();

            $this->queueConfirmation($subscriber);
        }

        // Always return a neutral status so existing subscribers cannot be enumerated
        return back()->with('subscribe_status', 'pending_confirmation');
    }

    private function queueConfirmation(NewsletterSubscriber $subscriber): void
    {
        $routeName = $subscriber->locale === 'en'
            ? 'en.newsletter.confirm'
            : 'newsletter.confirm';

        $confirmUrl = URL::temporarySignedRoute(
            $routeName,
            now()->addHours(48),
            ['subscriber' => $subscriber->id],
        );

        Mail::to($subscriber->email)->queue(new ConfirmSubscriptionMail($subscriber, $confirmUrl));
    }
}
