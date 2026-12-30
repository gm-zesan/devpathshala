<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin\Data;

use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTarget;
use App\Http\Controllers\Controller;
use App\Models\DataRefreshRun;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class DataOverviewController extends Controller
{
    public function index(): InertiaResponse
    {
        $targets = [];
        foreach (RefreshTarget::cases() as $target) {
            $latest = DataRefreshRun::query()
                ->where('target', $target)
                ->orderByDesc('id')
                ->first();

            $lastSuccess = DataRefreshRun::query()
                ->where('target', $target)
                ->whereIn('status', [RefreshStatus::Success->value, RefreshStatus::Partial->value])
                ->orderByDesc('id')
                ->first();

            $targets[] = [
                'target' => $target->value,
                'latestStatus' => $latest?->status?->value,
                'latestAt' => $latest?->started_at?->utc()->toIso8601String(),
                'lastSuccessAt' => $lastSuccess?->finished_at?->utc()->toIso8601String(),
                'errorCount' => is_array($latest?->errors) ? count($latest->errors) : 0,
                'message' => $latest?->message,
            ];
        }

        $runs = DataRefreshRun::query()
            ->with('triggeredBy:id,name,email')
            ->orderByDesc('id')
            ->limit(25)
            ->get()
            ->map(fn (DataRefreshRun $run) => [
                'id' => $run->id,
                'target' => $run->target->value,
                'trigger' => $run->trigger->value,
                'status' => $run->status->value,
                'startedAt' => $run->started_at->utc()->toIso8601String(),
                'finishedAt' => $run->finished_at?->utc()->toIso8601String(),
                'itemsCreated' => $run->items_created,
                'itemsUpdated' => $run->items_updated,
                'requestsMade' => $run->requests_made,
                'rateLimitRemaining' => $run->rate_limit_remaining,
                'message' => $run->message,
                'errors' => $run->errors ?? [],
                'triggeredBy' => $run->triggeredBy?->name,
            ])
            ->all();

        return Inertia::render('admin/data/index', [
            'targets' => $targets,
            'runs' => $runs,
        ]);
    }

    public function refresh(Request $request, string $target): RedirectResponse
    {
        $refreshTarget = RefreshTarget::tryFrom($target);
        abort_if($refreshTarget === null, 404);

        $lock = Cache::lock("data-refresh-{$refreshTarget->value}", 120);
        if (! $lock->get()) {
            return back()->with('error', "A {$refreshTarget->value} refresh is already running.");
        }

        try {
            $command = match ($refreshTarget) {
                RefreshTarget::Stats => 'data:refresh-stats',
                RefreshTarget::Releases => 'data:refresh-releases',
                RefreshTarget::News => 'data:refresh-news',
                RefreshTarget::Links => 'data:check-links',
                RefreshTarget::Feeds => 'blog:import-feeds',
            };

            Artisan::call($command, ['--trigger' => 'admin']);

            $latestRun = DataRefreshRun::query()
                ->where('target', $refreshTarget)
                ->orderByDesc('id')
                ->first();

            if ($latestRun !== null && $request->user() !== null) {
                $latestRun->update(['triggered_by_user_id' => $request->user()->id]);
            }

            return back()->with('success', "Refresh {$refreshTarget->value} completed.");
        } finally {
            $lock->release();
        }
    }
}
