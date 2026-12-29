<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\ArticleStatus;
use App\Enums\Track as TrackEnum;
use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\Lesson;
use App\Models\NewsletterSubscriber;
use App\Models\SyncRun;
use App\Services\Kb\NavigationService;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(NavigationService $navigation): Response
    {
        $allArticles = Article::query()->get([
            'id',
            'locale',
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
        $subscribersCount = NewsletterSubscriber::query()->count();

        $localeCoverage = [
            'bnTotal' => $allArticles->where('locale', 'bn')->count(),
            'enTotal' => $allArticles->where('locale', 'en')->count(),
            'bnArticles' => $nonTips->where('locale', 'bn')->count(),
            'enArticles' => $nonTips->where('locale', 'en')->count(),
            'bnTips' => $quickTips->where('locale', 'bn')->count(),
            'enTips' => $quickTips->where('locale', 'en')->count(),
        ];

        $lastSync = SyncRun::query()->latest('id')->first();

        $recentArticles = Article::query()
            ->articles()
            ->orderByDesc('verified_at')
            ->orderByDesc('id')
            ->limit(6)
            ->get([
                'id',
                'locale',
                'slug',
                'track',
                'content_type',
                'status',
                'admin_status_override',
                'title_bn',
                'title_en',
                'framework_version',
                'verified_at',
            ])
            ->map(fn (Article $article): array => [
                'id' => $article->id,
                'locale' => $article->locale,
                'slug' => $article->slug,
                'title' => $article->locale === 'en' ? ($article->title_en ?: $article->title_bn) : $article->title_bn,
                'title_bn' => $article->title_bn,
                'title_en' => $article->title_en,
                'track_bn' => $article->track->labelBn(),
                'content_type_bn' => $article->content_type->labelBn(),
                'effective_status' => $article->effectiveStatus()->value,
                'effective_status_bn' => $article->effectiveStatus()->labelBn(),
                'framework_version' => $article->framework_version,
                'verified_at' => $article->verified_at?->toDateString(),
                'public_url' => $article->publicUrl(),
            ])
            ->values()
            ->all();

        return Inertia::render('admin/dashboard', [
            'stats' => [
                'articlesCount' => $nonTips->count(),
                'quickTipsCount' => $quickTips->count(),
                'publicListedCount' => $publicListedCount,
                'plannedLessonsCount' => $plannedLessonsCount,
                'subscribersCount' => $subscribersCount,
                'ftsCount' => $ftsCount,
                'searchHealthy' => $ftsCount === $publicListedCount,
            ],
            'localeCoverage' => $localeCoverage,
            'statusCounts' => $statusCounts,
            'trackCounts' => $trackCounts,
            'trackProgress' => $navigation->trackSummaries(),
            'recentArticles' => $recentArticles,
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
