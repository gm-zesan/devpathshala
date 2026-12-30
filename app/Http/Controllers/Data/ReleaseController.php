<?php

declare(strict_types=1);

namespace App\Http\Controllers\Data;

use App\Enums\Data\Framework;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTarget;
use App\Http\Controllers\Controller;
use App\Models\DataRefreshRun;
use App\Models\Release;
use App\Services\Data\DataSeoService;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class ReleaseController extends Controller
{
    public function __invoke(Request $request, DataSeoService $seoService): InertiaResponse
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $frameworkParam = (string) $request->query('framework', 'all');
        $framework = in_array($frameworkParam, ['all', 'laravel-rust', 'laravel-go'], true)
            ? $frameworkParam
            : 'all';

        $allReleases = Release::query()
            ->published()
            ->orderByDesc('released_at')
            ->orderByDesc('id')
            ->get();

        $latestVersionByFramework = [];
        foreach ([Framework::LaravelRust, Framework::LaravelGo] as $fw) {
            $first = $allReleases->first(fn (Release $r) => $r->framework === $fw && ! $r->yanked);
            if ($first !== null) {
                $latestVersionByFramework[$fw->value] = $first->version;
            }
        }

        $filtered = $framework === 'all'
            ? $allReleases
            : $allReleases->where('framework', Framework::from($framework))->values();

        $mapRelease = function (Release $release) use ($locale, $latestVersionByFramework): array {
            $links = is_array($release->links) ? $release->links : [];
            $fwVal = $release->framework->value;

            return [
                'framework' => $fwVal,
                'version' => $release->version,
                'tag' => $release->tag,
                'releasedAt' => $release->released_at->utc()->toIso8601String(),
                'channel' => $release->channel,
                'isLatest' => ($latestVersionByFramework[$fwVal] ?? null) === $release->version,
                'highlights' => $locale === 'en'
                    ? array_values($release->highlights_en ?? [])
                    : array_values($release->highlights_bn ?? []),
                'breakingChanges' => $locale === 'en'
                    ? array_values($release->breaking_changes_en ?? [])
                    : array_values($release->breaking_changes_bn ?? []),
                'needsSummary' => $release->needs_summary,
                'changesVerified' => $release->changes_verified,
                'links' => [
                    'source' => $links['github_tree'] ?? $release->source_url,
                    'compare' => $release->compare_url,
                    'changelog' => $links['changelog'] ?? null,
                    'upgradeGuide' => $release->upgrade_guide_url,
                    'package' => $links['crates_io'] ?? $links['pkg_go_dev'] ?? null,
                ],
            ];
        };

        $mappedAll = $allReleases->map($mapRelease)->values();
        $current = [];
        foreach ([Framework::LaravelRust->value, Framework::LaravelGo->value] as $fwVal) {
            $cur = $mappedAll->first(fn (array $r) => $r['framework'] === $fwVal && $r['isLatest']);
            if ($cur !== null) {
                $current[$fwVal] = $cur;
            }
        }

        $mappedFiltered = $filtered->map($mapRelease)->values()->all();
        $latestFetchedRaw = Release::query()->max('fetched_at');
        $fetchedAt = $latestFetchedRaw !== null ? CarbonImmutable::parse((string) $latestFetchedRaw, 'UTC') : null;
        $lastRun = DataRefreshRun::query()
            ->where('target', RefreshTarget::Releases)
            ->orderByDesc('id')
            ->first();

        return Inertia::render('data/releases', [
            'locale' => $locale,
            'seo' => $seoService->forReleases($locale, $mappedFiltered)->toArray(),
            'lastUpdated' => [
                'at' => $fetchedAt?->toIso8601String(),
                'stale' => $fetchedAt !== null && $fetchedAt->lt(CarbonImmutable::now('UTC')->subHours(48)),
                'lastRunFailed' => $lastRun !== null && $lastRun->status === RefreshStatus::Failed,
            ],
            'framework' => $framework,
            'current' => $current,
            'releases' => $mappedFiltered,
        ]);
    }
}
