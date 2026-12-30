<?php

declare(strict_types=1);

namespace App\Http\Controllers\Data;

use App\Enums\Data\Framework;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTarget;
use App\Http\Controllers\Controller;
use App\Models\CrateDailyDownload;
use App\Models\CrateVersion;
use App\Models\DataRefreshRun;
use App\Models\GithubRepository;
use App\Models\Release;
use App\Models\StatSnapshot;
use App\Services\Data\DataSeoService;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class StatsController extends Controller
{
    public function __invoke(Request $request, DataSeoService $seoService): InertiaResponse
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $frameworkParam = (string) $request->query('framework', 'all');
        $framework = in_array($frameworkParam, ['all', 'laravel-rust', 'laravel-go'], true)
            ? $frameworkParam
            : 'all';

        $reposQuery = GithubRepository::query()->orderBy('id');
        if ($framework !== 'all') {
            $reposQuery->where('framework', $framework);
        }
        $repos = $reposQuery->get();

        $latestRepoSnapshots = [];
        $allRepoSnapshots = StatSnapshot::query()
            ->where('subject_type', 'github_repo')
            ->orderBy('snapshot_date')
            ->get();

        $starHistoryByDate = [];
        foreach ($allRepoSnapshots as $snap) {
            $latestRepoSnapshots[$snap->subject_key] = $snap;
            $date = substr((string) $snap->snapshot_date, 0, 10);
            $starHistoryByDate[$date][$snap->subject_key] = (int) ($snap->metrics['stars'] ?? 0);
        }

        $repoProps = $repos->map(function (GithubRepository $repo) use ($latestRepoSnapshots): array {
            $snap = $latestRepoSnapshots[$repo->full_name] ?? null;
            $m = is_array($snap?->metrics) ? $snap->metrics : [];

            return [
                'fullName' => $repo->full_name,
                'framework' => $repo->framework->value,
                'role' => $repo->role,
                'url' => $repo->html_url,
                'stars' => (int) ($m['stars'] ?? 0),
                'forks' => (int) ($m['forks'] ?? 0),
                'openIssues' => isset($m['open_issues']) ? (int) $m['open_issues'] : null,
                'openPullRequests' => isset($m['open_pull_requests']) ? (int) $m['open_pull_requests'] : null,
                'openIssuesAndPrs' => (int) ($m['open_issues_and_prs'] ?? 0),
                'contributors' => isset($m['contributors']) ? (int) $m['contributors'] : null,
                'capturedAt' => $snap?->captured_at?->utc()->toIso8601String() ?? '',
            ];
        })->values()->all();

        $crateSnap = StatSnapshot::query()
            ->where('subject_type', 'crate')
            ->where('subject_key', 'laravel-rust')
            ->orderByDesc('snapshot_date')
            ->first();

        $releasesByDate = [];
        foreach (Release::query()->where('framework', Framework::LaravelRust->value)->get() as $rel) {
            $d = $rel->released_at->utc()->toDateString();
            $releasesByDate[$d][] = $rel->version;
        }

        $dailyRows = CrateDailyDownload::query()
            ->where('crate', 'laravel-rust')
            ->orderBy('date')
            ->get();

        $fullDays = $dailyRows->where('is_partial', false)->values();
        $lastFull = $fullDays->last();
        $prevFull = $fullDays->count() >= 2 ? $fullDays->get($fullDays->count() - 2) : null;
        $busiestFull = $fullDays->sortByDesc('downloads')->first();

        $crateVersions = CrateVersion::query()
            ->where('crate', 'laravel-rust')
            ->orderByDesc('published_at')
            ->get();
        $sumVersionDownloads = max(1, (int) $crateVersions->sum('downloads'));

        $crateProp = $crateSnap !== null ? [
            'name' => 'laravel-rust',
            'totalDownloads' => (int) ($crateSnap->metrics['total_downloads'] ?? 0),
            'versionsPublished' => (int) ($crateSnap->metrics['versions_published'] ?? $crateVersions->count()),
            'newestVersion' => (string) ($crateSnap->metrics['newest_version'] ?? ''),
            'lastFullDay' => $lastFull !== null ? [
                'date' => substr((string) $lastFull->date, 0, 10),
                'downloads' => $lastFull->downloads,
            ] : null,
            'previousFullDay' => $prevFull !== null ? [
                'date' => substr((string) $prevFull->date, 0, 10),
                'downloads' => $prevFull->downloads,
            ] : null,
            'busiestFullDay' => $busiestFull !== null ? [
                'date' => substr((string) $busiestFull->date, 0, 10),
                'downloads' => $busiestFull->downloads,
            ] : null,
            'daily' => $dailyRows->map(function (CrateDailyDownload $row) use ($releasesByDate): array {
                $dateStr = substr((string) $row->date, 0, 10);

                return [
                    'date' => $dateStr,
                    'downloads' => $row->downloads,
                    'partialDay' => $row->is_partial,
                    'releases' => $releasesByDate[$dateStr] ?? [],
                ];
            })->values()->all(),
            'versions' => $crateVersions->map(fn (CrateVersion $ver) => [
                'version' => $ver->version,
                'publishedAt' => $ver->published_at?->utc()->toIso8601String() ?? '',
                'downloads' => $ver->downloads,
                'share' => round(($ver->downloads / $sumVersionDownloads) * 100, 1),
                'yanked' => $ver->yanked,
            ])->values()->all(),
        ] : null;

        $goSnap = StatSnapshot::query()
            ->where('subject_type', 'go_module')
            ->where('subject_key', 'go.laravel.com')
            ->orderByDesc('snapshot_date')
            ->first();

        $goModule = [
            'module' => 'go.laravel.com',
            'latestVersion' => $goSnap?->metrics['latest_version'] ?? null,
            'versionsPublished' => (int) ($goSnap?->metrics['versions_published'] ?? 0),
            'downloadCount' => null,
            'importedByModules' => isset($goSnap?->metrics['imported_by_modules']) ? (int) $goSnap->metrics['imported_by_modules'] : null,
        ];

        $releaseCounts = [
            Framework::LaravelRust->value => Release::query()->where('framework', Framework::LaravelRust->value)->count(),
            Framework::LaravelGo->value => Release::query()->where('framework', Framework::LaravelGo->value)->count(),
        ];

        $starHistory = [];
        foreach ($starHistoryByDate as $date => $values) {
            $starHistory[] = ['date' => $date, 'values' => $values];
        }

        $latestCapturedRaw = StatSnapshot::query()->max('captured_at');
        $capturedAt = $latestCapturedRaw !== null ? CarbonImmutable::parse((string) $latestCapturedRaw, 'UTC') : null;
        $lastRun = DataRefreshRun::query()
            ->where('target', RefreshTarget::Stats)
            ->orderByDesc('id')
            ->first();

        return Inertia::render('data/stats', [
            'locale' => $locale,
            'seo' => $seoService->forStats($locale, $capturedAt?->toDateString())->toArray(),
            'lastUpdated' => [
                'at' => $capturedAt?->toIso8601String(),
                'stale' => $capturedAt !== null && $capturedAt->lt(CarbonImmutable::now('UTC')->subHours(48)),
                'lastRunFailed' => $lastRun !== null && $lastRun->status === RefreshStatus::Failed,
            ],
            'framework' => $framework,
            'repos' => $repoProps,
            'crate' => $crateProp,
            'goModule' => $goModule,
            'releaseCounts' => $releaseCounts,
            'starHistory' => $starHistory,
        ]);
    }
}
