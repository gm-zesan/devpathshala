<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Mail\NewsletterCampaignMail;
use App\Models\NewsletterCampaign;
use App\Models\NewsletterSubscriber;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;

class SendNewsletterCampaignJob implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly int $campaignId,
    ) {}

    public function handle(): void
    {
        $campaign = NewsletterCampaign::query()->find($this->campaignId);

        if ($campaign === null) {
            return;
        }

        $query = NewsletterSubscriber::query()
            ->active()
            ->orderBy('id');

        if ($campaign->locale !== 'all') {
            $query->where('locale', $campaign->locale);
        }

        $totalRecipients = (clone $query)->count();

        $campaign->update([
            'status' => 'sending',
            'recipients_count' => $totalRecipients,
            'sent_count' => 0,
        ]);

        $sentCount = 0;

        $query->chunkById(100, function ($subscribers) use ($campaign, &$sentCount): void {
            foreach ($subscribers as $subscriber) {
                Mail::to($subscriber->email)->send(new NewsletterCampaignMail($campaign, $subscriber));
                $sentCount++;
            }

            $campaign->update([
                'sent_count' => $sentCount,
            ]);
        });

        $campaign->update([
            'status' => 'sent',
            'sent_count' => $sentCount,
            'sent_at' => now(),
        ]);
    }
}
