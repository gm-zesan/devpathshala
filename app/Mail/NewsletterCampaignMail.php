<?php

declare(strict_types=1);

namespace App\Mail;

use App\Models\NewsletterCampaign;
use App\Models\NewsletterSubscriber;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Headers;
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

        $rawHtml = Str::markdown($this->campaign->body_markdown, [
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
        ]);

        $bodyHtml = self::absolutizeLinks($rawHtml);
        $plainBody = trim(html_entity_decode(strip_tags(str_replace(['</p>', '</li>', '<br>', '<br/>', '<br />'], ["\n\n", "\n", "\n", "\n", "\n"], $bodyHtml)), ENT_QUOTES | ENT_HTML5, 'UTF-8'));

        return new Content(
            view: 'emails.newsletter.campaign',
            text: 'emails.newsletter.campaign-text',
            with: [
                'subject' => $this->campaign->subject,
                'bodyHtml' => $bodyHtml,
                'plainBody' => $plainBody,
                'isEnglish' => $isEnglish,
                'homeUrl' => $homeUrl,
                'unsubscribeUrl' => $unsubscribeUrl,
            ],
        );
    }

    public static function absolutizeLinks(string $html): string
    {
        $baseUrl = rtrim((string) config('app.url', 'http://localhost'), '/');

        return (string) preg_replace_callback(
            '/\bhref=(["\'])(\/[^"\']*)\1/i',
            static fn (array $matches): string => 'href='.$matches[1].$baseUrl.$matches[2].$matches[1],
            $html,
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
