<?php

declare(strict_types=1);

namespace App\Actions\Data;

use App\Data\DataRefreshResult;
use App\Enums\Data\Framework;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTarget;
use App\Enums\Data\RefreshTrigger;
use App\Models\CrateDailyDownload;
use App\Models\CrateVersion;
use App\Models\DataRefreshRun;
use App\Models\GithubRepository;
use App\Models\StatSnapshot;
use App\Services\Data\CratesIoClient;
use App\Services\Data\GithubClient;
use App\Services\Data\GithubRateLimitException;
use App\Services\Data\GoModuleProxyClient;
use App\Services\Data\PkgGoDevClient;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Throwable;

class RefreshStatsAction
{
    public function __construct(
        private readonly GithubClient $github,
        private readonly CratesIoClient $crates,
        private readonly GoModuleProxyClient $goProxy,
        private readonly PkgGoDevClient $pkgGoDev,
    ) {}

    public function execute(RefreshTrigger $trigger = RefreshTrigger::Cli, ?int $userId = null): DataRefreshResult
    {
        $run = DataRefreshRun::query()->create([
            'target' => RefreshTarget::Stats,
            'trigger' => $trigger,
            'status' => RefreshStatus::Running,
            'started_at' => CarbonImmutable::now('UTC'),
            'triggered_by_user_id' => $userId,
        ]);

        $created = 0;
        $updated = 0;
        $errors = [];
        $hadSuccess = false;
        $todayDhaka = CarbonImmutable::now('Asia/Dhaka')->toDateString();

        $repos = [
            ['full_name' => 'laravel/rust', 'framework' => Framework::LaravelRust, 'role' => 'starter'],
            ['full_name' => 'laravel/rust-framework', 'framework' => Framework::LaravelRust, 'role' => 'framework'],
            ['full_name' => 'laravel/go', 'framework' => Framework::LaravelGo, 'role' => 'starter'],
            ['full_name' => 'laravel/go-framework', 'framework' => Framework::LaravelGo, 'role' => 'framework'],
        ];

        foreach ($repos as $meta) {
            try {
                $repoData = $this->github->repository($meta['full_name']);
                $counts = $this->github->openIssuesAndPullRequests($meta['full_name']);
                $contributors = $this->github->contributorCount($meta['full_name']);

                $previous = StatSnapshot::query()
                    ->where('subject_type', 'github_repo')
                    ->where('subject_key', $meta['full_name'])
                    ->orderByDesc('snapshot_date')
                    ->first();

                $prevMetrics = is_array($previous?->metrics) ? $previous->metrics : [];

                DB::transaction(function () use ($meta, $repoData, $counts, $contributors, $prevMetrics, $todayDhaka, &$created, &$updated): void {
                    $repo = GithubRepository::query()->updateOrCreate(
                        ['full_name' => $meta['full_name']],
                        [
                            'framework' => $meta['framework'],
                            'role' => $meta['role'],
                            'html_url' => (string) ($repoData['html_url'] ?? "https://github.com/{$meta['full_name']}"),
                            'description' => $repoData['description'] ?? null,
                            'default_branch' => (string) ($repoData['default_branch'] ?? '0.x'),
                            'license' => is_array($repoData['license'] ?? null) ? ($repoData['license']['spdx_id'] ?? null) : null,
                            'repo_created_at' => isset($repoData['created_at']) ? CarbonImmutable::parse((string) $repoData['created_at'])->utc() : null,
                        ]
                    );
                    $repo->wasRecentlyCreated ? $created++ : $updated++;

                    $snap = StatSnapshot::query()->updateOrCreate(
                        [
                            'subject_type' => 'github_repo',
                            'subject_key' => $meta['full_name'],
                            'snapshot_date' => $todayDhaka,
                        ],
                        [
                            'captured_at' => CarbonImmutable::now('UTC'),
                            'metrics' => [
                                'stars' => (int) ($repoData['stargazers_count'] ?? $prevMetrics['stars'] ?? 0),
                                'forks' => (int) ($repoData['forks_count'] ?? $prevMetrics['forks'] ?? 0),
                                'open_issues_and_prs' => (int) ($repoData['open_issues_count'] ?? $prevMetrics['open_issues_and_prs'] ?? 0),
                                'open_issues' => $counts['open_issues'],
                                'open_pull_requests' => $counts['open_pull_requests'],
                                'contributors' => $contributors ?? ($prevMetrics['contributors'] ?? null),
                                'subscribers' => isset($repoData['subscribers_count']) ? (int) $repoData['subscribers_count'] : ($prevMetrics['subscribers'] ?? null),
                            ],
                            'source_url' => "https://api.github.com/repos/{$meta['full_name']}",
                            'is_partial' => false,
                        ]
                    );
                    $snap->wasRecentlyCreated ? $created++ : $updated++;
                });

                $hadSuccess = true;
            } catch (GithubRateLimitException $e) {
                $errors[] = $e->getMessage();
                break;
            } catch (Throwable $e) {
                $errors[] = "GitHub {$meta['full_name']}: {$e->getMessage()}";
            }
        }

        // crates.io
        try {
            $cratePayload = $this->crates->crate('laravel-rust');
            $daily = $this->crates->downloads('laravel-rust');
            $crateInfo = is_array($cratePayload['crate'] ?? null) ? $cratePayload['crate'] : [];
            $versions = is_array($cratePayload['versions'] ?? null) ? $cratePayload['versions'] : [];
            $todayUtc = CarbonImmutable::now('UTC')->toDateString();

            DB::transaction(function () use ($crateInfo, $versions, $daily, $todayDhaka, $todayUtc, &$created, &$updated): void {
                $snap = StatSnapshot::query()->updateOrCreate(
                    [
                        'subject_type' => 'crate',
                        'subject_key' => 'laravel-rust',
                        'snapshot_date' => $todayDhaka,
                    ],
                    [
                        'captured_at' => CarbonImmutable::now('UTC'),
                        'metrics' => [
                            'total_downloads' => (int) ($crateInfo['downloads'] ?? 0),
                            'recent_downloads_90_days' => (int) ($crateInfo['recent_downloads'] ?? 0),
                            'versions_published' => count($versions),
                            'newest_version' => (string) ($crateInfo['newest_version'] ?? ($versions[0]['num'] ?? '')),
                            'first_published_at' => $crateInfo['created_at'] ?? null,
                        ],
                        'source_url' => 'https://crates.io/api/v1/crates/laravel-rust',
                        'is_partial' => false,
                    ]
                );
                $snap->wasRecentlyCreated ? $created++ : $updated++;

                foreach ($daily as $day) {
                    $row = CrateDailyDownload::query()->updateOrCreate(
                        [
                            'crate' => 'laravel-rust',
                            'date' => $day['date'],
                        ],
                        [
                            'downloads' => $day['downloads'],
                            'is_partial' => $day['date'] === $todayUtc,
                            'fetched_at' => CarbonImmutable::now('UTC'),
                        ]
                    );
                    $row->wasRecentlyCreated ? $created++ : $updated++;
                }

                foreach ($versions as $ver) {
                    if (! is_array($ver) || ! isset($ver['num'])) {
                        continue;
                    }
                    $row = CrateVersion::query()->updateOrCreate(
                        [
                            'crate' => 'laravel-rust',
                            'version' => (string) $ver['num'],
                        ],
                        [
                            'published_at' => isset($ver['created_at']) ? CarbonImmutable::parse((string) $ver['created_at'])->utc() : null,
                            'downloads' => (int) ($ver['downloads'] ?? 0),
                            'yanked' => (bool) ($ver['yanked'] ?? false),
                            'fetched_at' => CarbonImmutable::now('UTC'),
                        ]
                    );
                    $row->wasRecentlyCreated ? $created++ : $updated++;
                }
            });

            $hadSuccess = true;
        } catch (Throwable $e) {
            $errors[] = "crates.io: {$e->getMessage()}";
        }

        // Go module proxy + pkg.go.dev
        try {
            $latest = $this->goProxy->latest('go.laravel.com');
            $versions = $this->goProxy->versions('go.laravel.com');
            $importers = $this->pkgGoDev->importedByModules('go.laravel.com');

            $previousGo = StatSnapshot::query()
                ->where('subject_type', 'go_module')
                ->where('subject_key', 'go.laravel.com')
                ->orderByDesc('snapshot_date')
                ->first();
            $prevGoMetrics = is_array($previousGo?->metrics) ? $previousGo->metrics : [];

            if ($importers === null && config('data.pkg_go_dev_importers', true)) {
                $importers = isset($prevGoMetrics['imported_by_modules']) ? (int) $prevGoMetrics['imported_by_modules'] : null;
                $errors[] = 'pkg.go.dev: could not parse Imported by modules count; kept previous value.';
            }

            DB::transaction(function () use ($latest, $versions, $importers, $todayDhaka, &$created, &$updated): void {
                $snap = StatSnapshot::query()->updateOrCreate(
                    [
                        'subject_type' => 'go_module',
                        'subject_key' => 'go.laravel.com',
                        'snapshot_date' => $todayDhaka,
                    ],
                    [
                        'captured_at' => CarbonImmutable::now('UTC'),
                        'metrics' => [
                            'latest_version' => $latest['Version'] ?? null,
                            'versions_published' => count($versions),
                            'imported_by_modules' => $importers,
                            'download_count' => null,
                        ],
                        'source_url' => 'https://proxy.golang.org/go.laravel.com/@latest',
                        'is_partial' => false,
                    ]
                );
                $snap->wasRecentlyCreated ? $created++ : $updated++;
            });

            $hadSuccess = true;
        } catch (Throwable $e) {
            $errors[] = "Go module: {$e->getMessage()}";
        }

        $status = match (true) {
            $errors === [] => RefreshStatus::Success,
            $hadSuccess => RefreshStatus::Partial,
            default => RefreshStatus::Failed,
        };

        $requestsMade = $this->github->getRequestsMade()
            + $this->crates->getRequestsMade()
            + $this->goProxy->getRequestsMade()
            + $this->pkgGoDev->getRequestsMade();

        $message = $errors === []
            ? "Stats refreshed ({$created} created, {$updated} updated)."
            : implode(' | ', array_slice($errors, 0, 3));

        $run->update([
            'status' => $status,
            'finished_at' => CarbonImmutable::now('UTC'),
            'items_created' => $created,
            'items_updated' => $updated,
            'requests_made' => $requestsMade,
            'rate_limit_remaining' => $this->github->getRateLimitRemaining(),
            'message' => $message,
            'errors' => $errors,
        ]);

        return new DataRefreshResult(
            status: $status,
            created: $created,
            updated: $updated,
            requestsMade: $requestsMade,
            rateLimitRemaining: $this->github->getRateLimitRemaining(),
            message: $message,
            errors: $errors,
        );
    }
}
