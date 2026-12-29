<?php

declare(strict_types=1);

namespace App\Mail;

use App\Models\NewsletterCampaign;
use App\Models\NewsletterSubscriber;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Str;

class NewsletterCampaignMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly NewsletterCampaign $campaign,
        public readonly NewsletterSubscriber $subscriber,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->campaign->subject,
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

        $bodyHtml = Str::markdown($this->campaign->body_markdown, [
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
        ]);

        return new Content(
            view: 'emails.newsletter.campaign',
            with: [
                'subject' => $this->campaign->subject,
                'bodyHtml' => $bodyHtml,
                'isEnglish' => $isEnglish,
                'homeUrl' => $homeUrl,
                'unsubscribeUrl' => $unsubscribeUrl,
            ],
        );
    }
}
