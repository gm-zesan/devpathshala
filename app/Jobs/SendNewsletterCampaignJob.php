<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Models\NewsletterCampaign;
use App\Models\NewsletterCampaignDelivery;
use App\Models\NewsletterSubscriber;
use Illuminate\Bus\Batch;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\DB;
use Throwable;

class SendNewsletterCampaignJob implements ShouldQueue
{
    use Queueable;

    public int $timeout = 120;

    public int $tries = 1;

    public function __construct(
        public readonly int $campaignId,
    ) {}

    public function handle(): void
    {
        $campaign = NewsletterCampaign::query()->find($this->campaignId);

        if ($campaign === null) {
            return;
        }

        $subscriberQuery = NewsletterSubscriber::query()
            ->active()
            ->orderBy('id');

        if ($campaign->locale !== 'all') {
            $subscriberQuery->where('locale', $campaign->locale);
        }

        $now = now();
        $subscriberQuery->chunkById(200, function ($subscribers) use ($campaign, $now): void {
            $rows = [];
            foreach ($subscribers as $subscriber) {
                $rows[] = [
                    'campaign_id' => $campaign->id,
                    'subscriber_id' => $subscriber->id,
                    'status' => 'pending',
                    'error' => null,
                    'sent_at' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            if ($rows !== []) {
                DB::table('newsletter_campaign_deliveries')->insertOrIgnore($rows);
            }
        });

        $pendingIds = NewsletterCampaignDelivery::query()
            ->where('campaign_id', $campaign->id)
            ->where('status', 'pending')
            ->orderBy('id')
            ->pluck('id')
            ->all();

        $totalRecipients = NewsletterCampaignDelivery::query()
            ->where('campaign_id', $campaign->id)
            ->count();

        $sentCount = NewsletterCampaignDelivery::query()
            ->where('campaign_id', $campaign->id)
            ->where('status', 'sent')
            ->count();

        $failedCount = NewsletterCampaignDelivery::query()
            ->where('campaign_id', $campaign->id)
            ->where('status', 'failed')
            ->count();

        $campaign->update([
            'recipients_count' => $totalRecipients,
            'sent_count' => $sentCount,
            'failed_count' => $failedCount,
        ]);

        if ($pendingIds === []) {
            self::finalizeCampaignStatus($campaign->id);

            return;
        }

        $jobs = [];
        foreach (array_chunk($pendingIds, 20) as $chunk) {
            $jobs[] = new SendNewsletterChunkJob($campaign->id, $chunk);
        }

        $campaignId = $campaign->id;

        Bus::batch($jobs)
            ->name("newsletter-campaign-{$campaignId}")
            ->allowFailures()
            ->finally(function (Batch $batch) use ($campaignId): void {
                self::finalizeCampaignStatus($campaignId);
            })
            ->dispatch();
    }

    public function failed(Throwable $exception): void
    {
        report($exception);

        $campaign = NewsletterCampaign::query()->find($this->campaignId);
        if ($campaign === null) {
            return;
        }

        $sentCount = NewsletterCampaignDelivery::query()
            ->where('campaign_id', $campaign->id)
            ->where('status', 'sent')
            ->count();

        $failedCount = NewsletterCampaignDelivery::query()
            ->where('campaign_id', $campaign->id)
            ->where('status', 'failed')
            ->count();

        $campaign->update([
            'status' => $sentCount > 0 ? 'sent_with_errors' : 'failed',
            'sent_count' => $sentCount,
            'failed_count' => $failedCount,
        ]);
    }

    public static function finalizeCampaignStatus(int $campaignId): void
    {
        $campaign = NewsletterCampaign::query()->find($campaignId);
        if ($campaign === null) {
            return;
        }

        $sentCount = NewsletterCampaignDelivery::query()
            ->where('campaign_id', $campaignId)
            ->where('status', 'sent')
            ->count();

        $failedCount = NewsletterCampaignDelivery::query()
            ->where('campaign_id', $campaignId)
            ->where('status', 'failed')
            ->count();

        $status = 'sent';
        if ($failedCount > 0 && $sentCount > 0) {
            $status = 'sent_with_errors';
        } elseif ($failedCount > 0 && $sentCount === 0) {
            $status = 'failed';
        }

        $campaign->update([
            'status' => $status,
            'sent_count' => $sentCount,
            'failed_count' => $failedCount,
            'sent_at' => $sentCount > 0 || $failedCount === 0 ? ($campaign->sent_at ?? now()) : null,
        ]);
    }
}
