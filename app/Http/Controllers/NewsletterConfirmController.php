<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Mail\WelcomeSubscriberMail;
use App\Models\NewsletterSubscriber;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;

class NewsletterConfirmController extends Controller
{
    public function __invoke(NewsletterSubscriber $subscriber): Response
    {
        $wasConfirmed = $subscriber->confirmed_at !== null && $subscriber->unsubscribed_at === null;

        if (! $wasConfirmed) {
            $subscriber->update([
                'confirmed_at' => now(),
                'unsubscribed_at' => null,
            ]);
            $subscriber->ensureUnsubscribeToken();

            Mail::to($subscriber->email)->queue(new WelcomeSubscriberMail($subscriber));
        }

        $isEnglish = app()->getLocale() === 'en';

        return Inertia::render('public/newsletter-confirmed', [
            'email' => $subscriber->email,
            'seo' => [
                'title' => $isEnglish
                    ? 'Subscription Confirmed | DevPathshala'
                    : 'সাবস্ক্রিপশন নিশ্চিত হয়েছে | DevPathshala',
                'description' => $isEnglish
                    ? 'Your DevPathshala newsletter subscription is now confirmed.'
                    : 'তোমার DevPathshala নিউজলেটার সাবস্ক্রিপশন নিশ্চিত হয়েছে।',
                'robots' => 'noindex, nofollow',
            ],
        ]);
    }
}
