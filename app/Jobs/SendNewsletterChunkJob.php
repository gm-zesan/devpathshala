<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Mail\NewsletterCampaignMail;
use App\Models\NewsletterCampaign;
use App\Models\NewsletterCampaignDelivery;
use Illuminate\Bus\Batchable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

class SendNewsletterChunkJob implements ShouldQueue
{
    use Batchable, Queueable;

    public int $tries = 3;

    public int $timeout = 180;

    /**
     * @var list<int>
     */
    public array $backoff = [60, 300, 900];

    /**
     * @param  list<int>  $deliveryIds
     */
    public function __construct(
        public readonly int $campaignId,
        public readonly array $deliveryIds,
    ) {}

    public function handle(): void
    {
        if ($this->batch()?->cancelled()) {
            return;
        }

        $campaign = NewsletterCampaign::query()->find($this->campaignId);
        if ($campaign === null) {
            return;
        }

        $deliveries = NewsletterCampaignDelivery::query()
            ->where('campaign_id', $this->campaignId)
            ->whereIn('id', $this->deliveryIds)
            ->where('status', 'pending')
            ->with('subscriber')
            ->get();

        foreach ($deliveries as $delivery) {
            $subscriber = $delivery->subscriber;
            if ($subscriber === null || $subscriber->unsubscribed_at !== null || $subscriber->confirmed_at === null) {
                $delivery->update([
                    'status' => 'failed',
                    'error' => 'Subscriber is inactive or unconfirmed.',
                ]);
                NewsletterCampaign::query()
                    ->where('id', $this->campaignId)
                    ->increment('failed_count');

                continue;
            }

            try {
                Mail::to($subscriber->email)->send(new NewsletterCampaignMail($campaign, $subscriber));

                $updated = NewsletterCampaignDelivery::query()
                    ->where('id', $delivery->id)
                    ->where('status', 'pending')
                    ->update([
                        'status' => 'sent',
                        'error' => null,
                        'sent_at' => now(),
                        'updated_at' => now(),
                    ]);

                if ($updated > 0) {
                    NewsletterCampaign::query()
                        ->where('id', $this->campaignId)
                        ->increment('sent_count');
                }
            } catch (Throwable $e) {
                report($e);

                $updated = NewsletterCampaignDelivery::query()
                    ->where('id', $delivery->id)
                    ->where('status', 'pending')
                    ->update([
                        'status' => 'failed',
                        'error' => Str::limit($e->getMessage(), 500),
                        'updated_at' => now(),
                    ]);

                if ($updated > 0) {
                    NewsletterCampaign::query()
                        ->where('id', $this->campaignId)
                        ->increment('failed_count');
                }
            }
        }
    }
}
