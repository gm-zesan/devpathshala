<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Jobs\SendNewsletterCampaignJob;
use App\Models\NewsletterCampaign;
use App\Models\NewsletterCampaignDelivery;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class RetryFailedNewsletterCommand extends Command
{
    protected $signature = 'newsletter:retry-failed {campaign : The campaign ID}';

    protected $description = 'Re-queue failed deliveries for a newsletter campaign';

    public function handle(): int
    {
        $campaignId = (int) $this->argument('campaign');

        $failedCount = DB::transaction(function () use ($campaignId): int {
            $campaign = NewsletterCampaign::query()
                ->where('id', $campaignId)
                ->lockForUpdate()
                ->first();

            if ($campaign === null) {
                return -1;
            }

            if ($campaign->status === 'sending') {
                return -2;
            }

            $reset = NewsletterCampaignDelivery::query()
                ->where('campaign_id', $campaign->id)
                ->where('status', 'failed')
                ->update([
                    'status' => 'pending',
                    'error' => null,
                    'updated_at' => now(),
                ]);

            if ($reset === 0) {
                return 0;
            }

            $campaign->update([
                'status' => 'sending',
                'failed_count' => 0,
            ]);

            return $reset;
        });

        if ($failedCount === -1) {
            $this->error("Campaign #{$campaignId} not found.");

            return self::FAILURE;
        }

        if ($failedCount === -2) {
            $this->warn("Campaign #{$campaignId} is currently sending.");

            return self::FAILURE;
        }

        if ($failedCount === 0) {
            $this->info("Campaign #{$campaignId} has no failed deliveries to retry.");

            return self::SUCCESS;
        }

        SendNewsletterCampaignJob::dispatch($campaignId);

        $this->info("Re-queued {$failedCount} failed deliveries for campaign #{$campaignId}.");

        return self::SUCCESS;
    }
}
