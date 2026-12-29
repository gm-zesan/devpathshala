<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\NewsletterSubscriber;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;
use Inertia\Response;

class NewsletterUnsubscribeController extends Controller
{
    public function show(string $token): Response
    {
        $subscriber = NewsletterSubscriber::query()
            ->where('unsubscribe_token', $token)
            ->firstOrFail();

        $isEnglish = app()->getLocale() === 'en';

        return Inertia::render('public/unsubscribe', [
            'email' => $subscriber->email,
            'token' => $token,
            'unsubscribed' => $subscriber->unsubscribed_at !== null,
            'seo' => [
                'title' => $isEnglish
                    ? ($subscriber->unsubscribed_at !== null ? 'Unsubscribed | DevPathshala' : 'Unsubscribe | DevPathshala')
                    : ($subscriber->unsubscribed_at !== null ? 'আনসাবস্ক্রাইব সম্পন্ন | DevPathshala' : 'আনসাবস্ক্রাইব | DevPathshala'),
                'description' => $isEnglish
                    ? 'Manage your DevPathshala newsletter subscription.'
                    : 'তোমার DevPathshala নিউজলেটার সাবস্ক্রিপশন ম্যানেজ করো।',
                'robots' => 'noindex, nofollow',
            ],
        ]);
    }

    public function destroy(Request $request, string $token): Response|HttpResponse
    {
        $subscriber = NewsletterSubscriber::query()
            ->where('unsubscribe_token', $token)
            ->firstOrFail();

        if ($subscriber->unsubscribed_at === null) {
            $subscriber->update([
                'unsubscribed_at' => now(),
            ]);
        }

        // Support RFC 8058 One-Click non-Inertia POST requests from mail clients
        if (! $request->header('X-Inertia') && $request->isMethod('POST') && str_contains((string) $request->getContent(), 'List-Unsubscribe=One-Click')) {
            return response('Unsubscribed.', 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
        }

        $isEnglish = app()->getLocale() === 'en';

        return Inertia::render('public/unsubscribe', [
            'email' => $subscriber->email,
            'token' => $token,
            'unsubscribed' => true,
            'seo' => [
                'title' => $isEnglish
                    ? 'Unsubscribed | DevPathshala'
                    : 'আনসাবস্ক্রাইব সম্পন্ন | DevPathshala',
                'description' => $isEnglish
                    ? 'You have been unsubscribed from DevPathshala newsletter emails.'
                    : 'DevPathshala নিউজলেটার ইমেইল তালিকা থেকে তোমার ঠিকানা সরানো হয়েছে।',
                'robots' => 'noindex, nofollow',
            ],
        ]);
    }
}
