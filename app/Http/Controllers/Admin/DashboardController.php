<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\ArticleStatus;
use App\Enums\Track as TrackEnum;
use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\Lesson;
use App\Models\SyncRun;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(): Response
    {
        $allArticles = Article::query()->get([
            'id',
            'track',
            'content_type',
            'status',
            'admin_status_override',
            'is_listed',
        ]);

        $nonTips = $allArticles->filter(fn (Article $a): bool => ! $a->content_type->isQuickTip());
        $quickTips = $allArticles->filter(fn (Article $a): bool => $a->content_type->isQuickTip());

        $statusCounts = [];
        foreach (ArticleStatus::cases() as $status) {
            $statusCounts[$status->value] = [
                'label_bn' => $status->labelBn(),
                'count' => $allArticles->filter(fn (Article $a): bool => $a->effectiveStatus() === $status)->count(),
            ];
        }

        $trackCounts = [];
        foreach (TrackEnum::cases() as $track) {
            $trackCounts[$track->value] = [
                'label_bn' => $track->labelBn(),
                'count' => $allArticles->filter(fn (Article $a): bool => $a->track === $track)->count(),
            ];
        }

        $publicListedCount = $allArticles->filter(fn (Article $a): bool => $a->isPublic() && $a->is_listed)->count();
        $ftsCount = (int) DB::selectOne('SELECT COUNT(*) AS total FROM article_search')->total;
        $plannedLessonsCount = Lesson::query()->where('curriculum_status', 'planned')->count();

        $lastSync = SyncRun::query()->latest('id')->first();

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'articlesCount' => $nonTips->count(),
                'quickTipsCount' => $quickTips->count(),
                'publicListedCount' => $publicListedCount,
                'plannedLessonsCount' => $plannedLessonsCount,
                'ftsCount' => $ftsCount,
                'searchHealthy' => $ftsCount === $publicListedCount,
            ],
            'statusCounts' => $statusCounts,
            'trackCounts' => $trackCounts,
            'lastSync' => $lastSync ? [
                'id' => $lastSync->id,
                'trigger' => $lastSync->trigger,
                'status' => $lastSync->status->value,
                'status_bn' => $lastSync->status->labelBn(),
                'files_seen' => $lastSync->files_seen,
                'warning_count' => $lastSync->warning_count,
                'error_count' => $lastSync->error_count,
                'duration_ms' => $lastSync->duration_ms,
                'finished_at_dhaka' => $lastSync->finished_at?->timezone('Asia/Dhaka')->format('Y-m-d H:i:s'),
            ] : null,
        ]);
    }
}
