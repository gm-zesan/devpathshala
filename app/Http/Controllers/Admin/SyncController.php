<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Actions\Kb\TriggerSyncFromAdmin;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\TriggerSyncRequest;
use App\Models\SyncRun;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class SyncController extends Controller
{
    public function index(): Response
    {
        $runs = SyncRun::query()
            ->with('triggeredByUser:id,name,email')
            ->latest('id')
            ->paginate(15)
            ->onEachSide(1)
            ->through(fn (SyncRun $run): array => [
                'id' => $run->id,
                'trigger' => $run->trigger,
                'triggered_by' => $run->triggeredByUser?->name,
                'status' => $run->status->value,
                'status_bn' => $run->status->labelBn(),
                'files_seen' => $run->files_seen,
                'created_count' => $run->created_count,
                'updated_count' => $run->updated_count,
                'unchanged_count' => $run->unchanged_count,
                'removed_count' => $run->removed_count,
                'warning_count' => $run->warning_count,
                'error_count' => $run->error_count,
                'duration_ms' => $run->duration_ms,
                'started_at_dhaka' => $run->started_at?->timezone('Asia/Dhaka')->format('Y-m-d H:i:s'),
                'finished_at_dhaka' => $run->finished_at?->timezone('Asia/Dhaka')->format('Y-m-d H:i:s'),
            ]);

        return Inertia::render('admin/sync/index', [
            'runs' => $runs,
        ]);
    }

    public function store(TriggerSyncRequest $request, TriggerSyncFromAdmin $triggerSync): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();

        $report = $triggerSync->execute(
            admin: $user,
            force: (bool) ($validated['force'] ?? false),
            strict: (bool) ($validated['strict'] ?? true),
        );

        if (! $report->succeeded()) {
            return redirect()
                ->route('admin.sync.index')
                ->with('error', "Sync ব্যর্থ হয়েছে ({$report->errorCount}টি ত্রুটি)। বিস্তারিত লগ দেখো।");
        }

        return redirect()
            ->route('admin.sync.index')
            ->with('success', "Sync সম্পন্ন: {$report->createdCount} তৈরি, {$report->updatedCount} আপডেট, {$report->unchangedCount} অপরিবর্তিত।");
    }

    public function show(SyncRun $syncRun): Response
    {
        $syncRun->load('triggeredByUser:id,name,email');

        return Inertia::render('admin/sync/show', [
            'run' => [
                'id' => $syncRun->id,
                'trigger' => $syncRun->trigger,
                'triggered_by' => $syncRun->triggeredByUser?->name,
                'status' => $syncRun->status->value,
                'status_bn' => $syncRun->status->labelBn(),
                'files_seen' => $syncRun->files_seen,
                'created_count' => $syncRun->created_count,
                'updated_count' => $syncRun->updated_count,
                'unchanged_count' => $syncRun->unchanged_count,
                'removed_count' => $syncRun->removed_count,
                'warning_count' => $syncRun->warning_count,
                'error_count' => $syncRun->error_count,
                'warnings' => $syncRun->warnings,
                'errors' => $syncRun->errors,
                'output' => $syncRun->output,
                'duration_ms' => $syncRun->duration_ms,
                'started_at_dhaka' => $syncRun->started_at?->timezone('Asia/Dhaka')->format('Y-m-d H:i:s'),
                'finished_at_dhaka' => $syncRun->finished_at?->timezone('Asia/Dhaka')->format('Y-m-d H:i:s'),
            ],
        ]);
    }
}
