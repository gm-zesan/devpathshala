<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\SubscribeNewsletterRequest;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\RedirectResponse;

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
                'subscribed_at' => now(),
            ],
        );

        $status = $subscriber->wasRecentlyCreated ? 'subscribed' : 'already_subscribed';

        return back()->with('subscribe_status', $status);
    }
}
