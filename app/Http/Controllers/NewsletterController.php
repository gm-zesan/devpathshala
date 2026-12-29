<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\SubscribeNewsletterRequest;
use App\Mail\WelcomeSubscriberMail;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class NewsletterController extends Controller
{
    public function __invoke(SubscribeNewsletterRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $email = mb_strtolower(trim((string) $validated['email']), 'UTF-8');
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $source = isset($validated['source']) && $validated['source'] !== ''
            ? (string) $validated['source']
            : 'footer';

        $subscriber = NewsletterSubscriber::query()->firstOrCreate(
            ['email' => $email],
            [
                'locale' => $locale,
                'source' => $source,
                'unsubscribe_token' => Str::random(48),
                'subscribed_at' => now(),
            ],
        );

        $shouldSendWelcome = $subscriber->wasRecentlyCreated;

        if (! $subscriber->wasRecentlyCreated && $subscriber->unsubscribed_at !== null) {
            $subscriber->update([
                'locale' => $locale,
                'source' => $source,
                'unsubscribed_at' => null,
                'subscribed_at' => now(),
                'unsubscribe_token' => $subscriber->unsubscribe_token ?: Str::random(48),
            ]);
            $shouldSendWelcome = true;
        }

        if ($shouldSendWelcome) {
            Mail::to($subscriber->email)->queue(new WelcomeSubscriberMail($subscriber));
        }

        $status = $shouldSendWelcome ? 'subscribed' : 'already_subscribed';

        return back()->with('subscribe_status', $status);
    }
}
