<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\NewsletterSubscriber;
use Inertia\Inertia;
use Inertia\Response;

class NewsletterUnsubscribeController extends Controller
{
    public function __invoke(string $token): Response
    {
        $subscriber = NewsletterSubscriber::query()
            ->where('unsubscribe_token', $token)
            ->firstOrFail();

        if ($subscriber->unsubscribed_at === null) {
            $subscriber->update([
                'unsubscribed_at' => now(),
            ]);
        }

        $isEnglish = app()->getLocale() === 'en';

        return Inertia::render('public/unsubscribe', [
            'email' => $subscriber->email,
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
