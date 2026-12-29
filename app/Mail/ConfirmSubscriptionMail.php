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

class ConfirmSubscriptionMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly NewsletterSubscriber $subscriber,
        public readonly string $confirmUrl,
    ) {}

    public function envelope(): Envelope
    {
        $subject = $this->subscriber->locale === 'en'
            ? 'Confirm your DevPathshala newsletter subscription'
            : 'DevPathshala নিউজলেটার সাবস্ক্রিপশন নিশ্চিত করো';

        return new Envelope(
            subject: $subject,
        );
    }

    public function content(): Content
    {
        $isEnglish = $this->subscriber->locale === 'en';
        $homeUrl = $isEnglish ? route('en.home') : route('home');

        return new Content(
            view: 'emails.newsletter.confirm',
            text: 'emails.newsletter.confirm-text',
            with: [
                'isEnglish' => $isEnglish,
                'homeUrl' => $homeUrl,
                'confirmUrl' => $this->confirmUrl,
            ],
        );
    }
}
