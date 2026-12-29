<?php

declare(strict_types=1);

namespace App\Mail;

use App\Models\NewsletterSubscriber;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Headers;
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

    public function headers(): Headers
    {
        $unsubscribeUrl = $this->unsubscribeUrl();

        return new Headers(
            text: [
                'List-Unsubscribe' => "<{$unsubscribeUrl}>",
                'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click',
            ],
        );
    }

    public function content(): Content
    {
        $isEnglish = $this->subscriber->locale === 'en';
        $homeUrl = $isEnglish ? route('en.home') : route('home');
        $unsubscribeUrl = $this->unsubscribeUrl();

        return new Content(
            view: 'emails.newsletter.welcome',
            text: 'emails.newsletter.welcome-text',
            with: [
                'isEnglish' => $isEnglish,
                'homeUrl' => $homeUrl,
                'unsubscribeUrl' => $unsubscribeUrl,
            ],
        );
    }

    private function unsubscribeUrl(): string
    {
        $token = $this->subscriber->ensureUnsubscribeToken();

        return $this->subscriber->locale === 'en'
            ? route('en.newsletter.unsubscribe', ['token' => $token])
            : route('newsletter.unsubscribe', ['token' => $token]);
    }
}
