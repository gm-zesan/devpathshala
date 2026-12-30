<?php

declare(strict_types=1);

namespace App\Actions\Data;

use App\Data\DataRefreshResult;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTarget;
use App\Enums\Data\RefreshTrigger;
use App\Models\DataRefreshRun;
use App\Models\NewsItem;
use App\Models\Resource;
use App\Services\Data\LinkChecker;
use Carbon\CarbonImmutable;

class CheckLinksAction
{
    public function __construct(
        private readonly LinkChecker $checker,
    ) {}

    public function execute(RefreshTrigger $trigger = RefreshTrigger::Cli, ?int $userId = null): DataRefreshResult
    {
        $run = DataRefreshRun::query()->create([
            'target' => RefreshTarget::Links,
            'trigger' => $trigger,
            'status' => RefreshStatus::Running,
            'started_at' => CarbonImmutable::now('UTC'),
            'triggered_by_user_id' => $userId,
        ]);

        $updated = 0;
        $requests = 0;
        $errors = [];

        foreach (Resource::query()->get() as $resource) {
            $requests++;
            $res = $this->checker->check($resource->url);
            $resource->update([
                'http_status' => $res['unknown'] ? null : $res['status'],
                'link_checked_at' => CarbonImmutable::now('UTC'),
            ]);
            $updated++;

            if ($res['error'] !== null) {
                $errors[] = "Resource {$resource->slug}: {$res['error']}";
            } elseif (! $res['unknown'] && $res['status'] !== null && $res['status'] >= 400) {
                $errors[] = "Resource {$resource->slug}: HTTP {$res['status']}";
            }
        }

        foreach (NewsItem::query()->get() as $item) {
            $requests++;
            $res = $this->checker->check($item->source_url);
            $item->update([
                'http_status' => $res['unknown'] ? null : $res['status'],
                'link_checked_at' => CarbonImmutable::now('UTC'),
            ]);
            $updated++;

            if ($res['error'] !== null) {
                $errors[] = "News {$item->slug}: {$res['error']}";
            } elseif (! $res['unknown'] && $res['status'] !== null && $res['status'] >= 400) {
                $errors[] = "News {$item->slug}: HTTP {$res['status']}";
            }
        }

        $status = $errors === [] ? RefreshStatus::Success : RefreshStatus::Partial;
        $message = $errors === []
            ? "Checked {$requests} links."
            : "Checked {$requests} links with ".count($errors).' issue(s).';

        $run->update([
            'status' => $status,
            'finished_at' => CarbonImmutable::now('UTC'),
            'items_updated' => $updated,
            'requests_made' => $requests,
            'message' => $message,
            'errors' => $errors,
        ]);

        return new DataRefreshResult(
            status: $status,
            created: 0,
            updated: $updated,
            requestsMade: $requests,
            message: $message,
            errors: $errors,
        );
    }
}
