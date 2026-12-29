<?php

declare(strict_types=1);

namespace App\Mail;

use App\Models\NewsletterSubscriber;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class WelcomeSubscriberMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly NewsletterSubscriber $subscriber,
    ) {}

    public function envelope(): Envelope
    {
        $subject = $this->subscriber->locale === 'en'
            ? 'Welcome to DevPathshala Newsletter'
            : 'DevPathshala নিউজলেটারে স্বাগতম';

        return new Envelope(
            subject: $subject,
        );
    }

    public function content(): Content
    {
        $isEnglish = $this->subscriber->locale === 'en';
        $homeUrl = $isEnglish ? route('en.home') : route('home');
        $unsubscribeUrl = $this->subscriber->unsubscribe_token
            ? ($isEnglish
                ? route('en.newsletter.unsubscribe', ['token' => $this->subscriber->unsubscribe_token])
                : route('newsletter.unsubscribe', ['token' => $this->subscriber->unsubscribe_token]))
            : $homeUrl;

        return new Content(
            view: 'emails.newsletter.welcome',
            with: [
                'isEnglish' => $isEnglish,
                'homeUrl' => $homeUrl,
                'unsubscribeUrl' => $unsubscribeUrl,
            ],
        );
    }
}
