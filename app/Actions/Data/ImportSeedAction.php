<?php

declare(strict_types=1);

namespace App\Actions\Data;

use App\Enums\Data\BenchmarkMetric;
use App\Enums\Data\BenchmarkStack;
use App\Enums\Data\BlogEntryType;
use App\Enums\Data\DatasetOrigin;
use App\Enums\Data\Framework;
use App\Enums\Data\NewsKind;
use App\Enums\Data\NewsStatus;
use App\Enums\Data\ResourceCategory;
use App\Models\BenchmarkDataset;
use App\Models\BenchmarkResult;
use App\Models\BenchmarkTest;
use App\Models\CrateDailyDownload;
use App\Models\CrateVersion;
use App\Models\GithubRepository;
use App\Models\NewsItem;
use App\Models\Release;
use App\Models\Resource;
use App\Models\StatSnapshot;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use RuntimeException;

class ImportSeedAction
{
    /**
     * @return array<string, array{created: int, updated: int}>
     */
    public function execute(?string $path = null): array
    {
        $basePath = $path ?: database_path('data/seed');
        if (! str_starts_with($basePath, '/')) {
            $basePath = base_path($basePath);
        }

        if (! File::isDirectory($basePath)) {
            throw new RuntimeException("Seed directory not found: {$basePath}");
        }

        $summary = [];

        $summary['benchmarks.json'] = $this->importBenchmarks($this->readJson($basePath.'/benchmarks.json'));
        $summary['stats-snapshot.json'] = $this->importStats($this->readJson($basePath.'/stats-snapshot.json'));
        $summary['releases.json'] = $this->importReleases($this->readJson($basePath.'/releases.json'));
        $summary['news.json'] = $this->importNews($this->readJson($basePath.'/news.json'));
        $summary['resources.json'] = $this->importResources($this->readJson($basePath.'/resources.json'));

        return $summary;
    }

    /**
     * @return array<string, mixed>
     */
    private function readJson(string $filePath): array
    {
        if (! File::exists($filePath)) {
            throw new RuntimeException("Seed file not found: {$filePath}");
        }

        $decoded = json_decode((string) File::get($filePath), true);
        if (! is_array($decoded)) {
            throw new RuntimeException("Invalid JSON in seed file: {$filePath}");
        }

        return $decoded;
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{created: int, updated: int}
     */
    private function importBenchmarks(array $data): array
    {
        $created = 0;
        $updated = 0;

        DB::transaction(function () use ($data, &$created, &$updated): void {
            $datasetMap = [];

            foreach (($data['datasets'] ?? []) as $row) {
                $attr = is_array($row['attribution'] ?? null) ? $row['attribution'] : null;

                $dataset = BenchmarkDataset::query()->updateOrCreate(
                    ['slug' => (string) $row['slug']],
                    [
                        'name_bn' => (string) $row['name_bn'],
                        'name_en' => (string) $row['name_en'],
                        'origin' => DatasetOrigin::from((string) $row['origin']),
                        'compiler_name' => $attr['compiler'] ?? null,
                        'compiler_url' => $attr['compiler_url'] ?? null,
                        'license' => $attr['license'] ?? null,
                        'license_url' => $attr['license_url'] ?? null,
                        'attribution_bn' => $attr['required_credit_bn'] ?? null,
                        'attribution_en' => $attr['required_credit_en'] ?? null,
                        'changes_note_bn' => $attr['changes_made_bn'] ?? null,
                        'changes_note_en' => $attr['changes_made_en'] ?? null,
                        'source_url' => $row['source_url'] ?? null,
                        'fetched_at' => $this->parseDate($row['fetched_at'] ?? null),
                        'is_published' => true,
                    ]
                );

                $datasetMap[$dataset->slug] = $dataset->id;
                $dataset->wasRecentlyCreated ? $created++ : $updated++;
            }

            $testMap = [];
            foreach (($data['tests'] ?? []) as $index => $row) {
                $datasetId = $datasetMap[(string) $row['dataset']] ?? null;
                if ($datasetId === null) {
                    continue;
                }

                $phpRuntime = null;
                $phpSetup = null;
                foreach (($row['results'] ?? []) as $res) {
                    if (($res['stack'] ?? null) === 'laravel-php') {
                        $phpRuntime = $res['runtime'] ?? $phpRuntime;
                        $phpSetup = $res['setup'] ?? $phpSetup;
                    }
                }

                $test = BenchmarkTest::query()->updateOrCreate(
                    [
                        'benchmark_dataset_id' => $datasetId,
                        'slug' => (string) $row['slug'],
                    ],
                    [
                        'title' => (string) ($row['title_original'] ?? $row['title'] ?? $row['slug']),
                        'author' => (string) $row['author'],
                        'published_on' => $row['published_on'] ?? null,
                        'source_url' => (string) $row['source_url'],
                        'historical_source_url' => $row['historical_source_url'] ?? null,
                        'is_official_laravel' => (bool) ($row['is_official_laravel'] ?? false),
                        'is_vendor' => (bool) ($row['is_vendor'] ?? false),
                        'php_runtime' => $phpRuntime,
                        'php_setup' => $phpSetup,
                        'machine' => $row['machine'] ?? null,
                        'workload' => $row['workload'] ?? null,
                        'caveat_en' => $row['caveat_original_en'] ?? $row['caveat_en'] ?? null,
                        'caveat_bn' => $row['caveat_bn'] ?? null,
                        'ratio_rust_vs_php' => $row['ratio_rust_vs_php'] ?? null,
                        'ratio_go_vs_php' => $row['ratio_go_vs_php'] ?? null,
                        'ratio_is_minimum' => (bool) ($row['ratio_is_minimum'] ?? false),
                        'verification_status' => (string) ($row['verification_status'] ?? 'verified'),
                        'verification_note' => $row['verification_note'] ?? null,
                        'source_checked_at' => $this->parseDate($row['source_checked_at'] ?? null),
                        'fetched_at' => $this->parseDate($row['fetched_at'] ?? null),
                        'sort_order' => $index + 1,
                        'is_published' => true,
                    ]
                );

                $testMap[$test->slug] = $test->id;
                $test->wasRecentlyCreated ? $created++ : $updated++;

                foreach (($row['results'] ?? []) as $res) {
                    $result = BenchmarkResult::query()->updateOrCreate(
                        [
                            'benchmark_test_id' => $test->id,
                            'scenario' => 'main',
                            'stack' => BenchmarkStack::from((string) $res['stack'])->value,
                            'metric' => BenchmarkMetric::from((string) $res['metric'])->value,
                        ],
                        [
                            'value' => (float) $res['value'],
                            'unit' => (string) $res['unit'],
                            'is_lower_bound' => (bool) ($res['is_lower_bound'] ?? false),
                            'notes' => $res['go_value_basis'] ?? $res['notes'] ?? null,
                            'source_url' => (string) $row['source_url'],
                        ]
                    );

                    $result->wasRecentlyCreated ? $created++ : $updated++;
                }
            }

            foreach (($data['extra_metrics'] ?? []) as $extra) {
                $testId = $testMap[(string) ($extra['test'] ?? '')] ?? null;
                if ($testId === null) {
                    continue;
                }

                $result = BenchmarkResult::query()->updateOrCreate(
                    [
                        'benchmark_test_id' => $testId,
                        'scenario' => (string) ($extra['scenario'] ?? 'main'),
                        'stack' => BenchmarkStack::from((string) $extra['stack'])->value,
                        'metric' => BenchmarkMetric::from((string) $extra['metric'])->value,
                    ],
                    [
                        'value' => (float) $extra['value'],
                        'unit' => (string) $extra['unit'],
                        'is_lower_bound' => (bool) ($extra['is_lower_bound'] ?? false),
                        'notes' => $extra['notes'] ?? null,
                        'source_url' => $extra['source_url'] ?? null,
                    ]
                );

                $result->wasRecentlyCreated ? $created++ : $updated++;
            }
        });

        return ['created' => $created, 'updated' => $updated];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{created: int, updated: int}
     */
    private function importStats(array $data): array
    {
        $created = 0;
        $updated = 0;

        DB::transaction(function () use ($data, &$created, &$updated): void {
            $snapshotAt = $this->parseDate($data['snapshot_at'] ?? null) ?? CarbonImmutable::now('UTC');
            $snapshotDate = $snapshotAt->timezone('Asia/Dhaka')->toDateString();

            foreach (($data['github_repos'] ?? []) as $repoData) {
                $repo = GithubRepository::query()->updateOrCreate(
                    ['full_name' => (string) $repoData['full_name']],
                    [
                        'framework' => Framework::from((string) $repoData['framework']),
                        'role' => (string) $repoData['role'],
                        'html_url' => (string) $repoData['html_url'],
                        'description' => $repoData['description'] ?? null,
                        'default_branch' => (string) ($repoData['default_branch'] ?? '0.x'),
                        'license' => $repoData['license'] ?? null,
                        'repo_created_at' => $this->parseDate($repoData['created_at'] ?? null),
                    ]
                );
                $repo->wasRecentlyCreated ? $created++ : $updated++;

                $capturedAt = $this->parseDate($repoData['fetched_at'] ?? null) ?? $snapshotAt;
                $snap = StatSnapshot::query()->updateOrCreate(
                    [
                        'subject_type' => 'github_repo',
                        'subject_key' => $repo->full_name,
                        'snapshot_date' => $capturedAt->timezone('Asia/Dhaka')->toDateString(),
                    ],
                    [
                        'captured_at' => $capturedAt->utc(),
                        'metrics' => [
                            'stars' => (int) ($repoData['stars'] ?? 0),
                            'forks' => (int) ($repoData['forks'] ?? 0),
                            'open_issues_and_prs' => (int) ($repoData['open_issues_and_prs'] ?? 0),
                            'open_issues' => isset($repoData['open_issues']) ? (int) $repoData['open_issues'] : null,
                            'open_pull_requests' => isset($repoData['open_pull_requests']) ? (int) $repoData['open_pull_requests'] : null,
                            'contributors' => isset($repoData['contributors']) ? (int) $repoData['contributors'] : null,
                            'subscribers' => isset($repoData['watchers_subscribers']) ? (int) $repoData['watchers_subscribers'] : null,
                        ],
                        'source_url' => $repoData['source_url'] ?? $repoData['html_url'],
                        'is_partial' => false,
                    ]
                );
                $snap->wasRecentlyCreated ? $created++ : $updated++;
            }

            if (is_array($data['crates_io'] ?? null)) {
                $crate = $data['crates_io'];
                $crateName = (string) ($crate['crate'] ?? 'laravel-rust');
                $capturedAt = $this->parseDate($crate['fetched_at'] ?? null) ?? $snapshotAt;

                $snap = StatSnapshot::query()->updateOrCreate(
                    [
                        'subject_type' => 'crate',
                        'subject_key' => $crateName,
                        'snapshot_date' => $capturedAt->timezone('Asia/Dhaka')->toDateString(),
                    ],
                    [
                        'captured_at' => $capturedAt->utc(),
                        'metrics' => [
                            'total_downloads' => (int) ($crate['total_downloads'] ?? 0),
                            'recent_downloads_90_days' => (int) ($crate['recent_downloads_90_days'] ?? 0),
                            'versions_published' => (int) ($crate['versions_published'] ?? 0),
                            'newest_version' => (string) ($crate['newest_version'] ?? ''),
                            'first_published_at' => $crate['first_published_at'] ?? null,
                        ],
                        'source_url' => $crate['source_url'] ?? null,
                        'is_partial' => false,
                    ]
                );
                $snap->wasRecentlyCreated ? $created++ : $updated++;

                foreach (($crate['daily_downloads'] ?? []) as $day) {
                    $row = CrateDailyDownload::query()->updateOrCreate(
                        [
                            'crate' => $crateName,
                            'date' => (string) $day['date'],
                        ],
                        [
                            'downloads' => (int) ($day['downloads'] ?? 0),
                            'is_partial' => (bool) ($day['partial_day'] ?? false),
                            'fetched_at' => $capturedAt->utc(),
                        ]
                    );
                    $row->wasRecentlyCreated ? $created++ : $updated++;
                }

                foreach (($crate['version_downloads'] ?? []) as $ver) {
                    $row = CrateVersion::query()->updateOrCreate(
                        [
                            'crate' => $crateName,
                            'version' => (string) $ver['version'],
                        ],
                        [
                            'published_at' => $this->parseDate($ver['published_at'] ?? null),
                            'downloads' => (int) ($ver['downloads'] ?? 0),
                            'yanked' => (bool) ($ver['yanked'] ?? false),
                            'fetched_at' => $capturedAt->utc(),
                        ]
                    );
                    $row->wasRecentlyCreated ? $created++ : $updated++;
                }
            }

            if (is_array($data['go_module'] ?? null)) {
                $go = $data['go_module'];
                $capturedAt = $this->parseDate($go['fetched_at'] ?? null) ?? $snapshotAt;

                $snap = StatSnapshot::query()->updateOrCreate(
                    [
                        'subject_type' => 'go_module',
                        'subject_key' => (string) ($go['module'] ?? 'go.laravel.com'),
                        'snapshot_date' => $capturedAt->timezone('Asia/Dhaka')->toDateString() ?: $snapshotDate,
                    ],
                    [
                        'captured_at' => $capturedAt->utc(),
                        'metrics' => [
                            'latest_version' => $go['latest_version'] ?? null,
                            'versions_published' => (int) ($go['versions_published'] ?? 0),
                            'imported_by_modules' => isset($go['pkg_go_dev_imported_by_modules']) ? (int) $go['pkg_go_dev_imported_by_modules'] : null,
                            'download_count' => null,
                        ],
                        'source_url' => $go['source_url'] ?? null,
                        'is_partial' => false,
                    ]
                );
                $snap->wasRecentlyCreated ? $created++ : $updated++;
            }
        });

        return ['created' => $created, 'updated' => $updated];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{created: int, updated: int}
     */
    private function importReleases(array $data): array
    {
        $created = 0;
        $updated = 0;

        DB::transaction(function () use ($data, &$created, &$updated): void {
            foreach (($data['releases'] ?? []) as $row) {
                $framework = Framework::from((string) $row['framework']);
                $version = (string) $row['version'];

                $existing = Release::query()
                    ->where('framework', $framework->value)
                    ->where('version', $version)
                    ->first();

                if ($existing !== null && $existing->summary_locked) {
                    continue;
                }

                $release = Release::query()->updateOrCreate(
                    [
                        'framework' => $framework->value,
                        'version' => $version,
                    ],
                    [
                        'tag' => $row['tag'] ?? null,
                        'released_at' => $this->parseDate($row['released_at']) ?? CarbonImmutable::now('UTC'),
                        'released_at_source' => (string) ($row['released_at_source'] ?? 'git tag'),
                        'git_tag_date' => $this->parseDate($row['git_tag_date'] ?? null),
                        'git_tag_kind' => $row['git_tag_kind'] ?? null,
                        'commit_sha' => $row['commit_sha'] ?? null,
                        'changelog_date' => $row['changelog_date'] ?? null,
                        'channel' => (string) ($row['channel'] ?? 'beta'),
                        'yanked' => (bool) ($row['yanked'] ?? false),
                        'has_changelog_entry' => (bool) ($row['has_changelog_entry'] ?? false),
                        'highlights_bn' => array_values($row['highlights_bn'] ?? []),
                        'highlights_en' => array_values($row['highlights_en'] ?? []),
                        'breaking_changes_bn' => array_values($row['breaking_changes_bn'] ?? []),
                        'breaking_changes_en' => array_values($row['breaking_changes_en'] ?? []),
                        'compare_url' => $row['compare_url'] ?? null,
                        'upgrade_guide_url' => $row['upgrade_guide_url'] ?? null,
                        'source_url' => (string) $row['source_url'],
                        'links' => is_array($row['links'] ?? null) ? $row['links'] : [],
                        'changes_verified' => (bool) ($row['changes_verified'] ?? true),
                        'needs_summary' => empty($row['highlights_en']) && empty($row['highlights_bn']),
                        'fetched_at' => $this->parseDate($row['fetched_at'] ?? null),
                    ]
                );

                $release->wasRecentlyCreated ? $created++ : $updated++;
            }
        });

        return ['created' => $created, 'updated' => $updated];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{created: int, updated: int}
     */
    private function importNews(array $data): array
    {
        $created = 0;
        $updated = 0;

        DB::transaction(function () use ($data, &$created, &$updated): void {
            foreach (($data['items'] ?? []) as $row) {
                $item = NewsItem::query()->updateOrCreate(
                    ['slug' => (string) $row['slug']],
                    [
                        'entry_type' => BlogEntryType::News,
                        'is_own' => false,
                        'kind' => NewsKind::from((string) $row['kind']),
                        'tracks' => array_values($row['tracks'] ?? []),
                        'framework' => isset($row['framework']) && $row['framework'] !== null
                            ? Framework::from((string) $row['framework'])
                            : null,
                        'version' => $row['version'] ?? null,
                        'published_at' => $this->parseDate($row['published_at']) ?? CarbonImmutable::now('UTC'),
                        'source_name' => (string) $row['source_name'],
                        'source_url' => (string) $row['source_url'],
                        'title_bn' => (string) $row['title_bn'],
                        'title_en' => (string) $row['title_en'],
                        'summary_bn' => (string) $row['summary_bn'],
                        'summary_en' => (string) $row['summary_en'],
                        'tags' => array_values($row['tags'] ?? []),
                        'status' => NewsStatus::from((string) ($row['status'] ?? 'published')),
                        'is_official_source' => (bool) ($row['is_official_source'] ?? true),
                        'fetched_at' => $this->parseDate($row['fetched_at'] ?? null),
                    ]
                );

                $item->wasRecentlyCreated ? $created++ : $updated++;
            }
        });

        return ['created' => $created, 'updated' => $updated];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{created: int, updated: int}
     */
    private function importResources(array $data): array
    {
        $created = 0;
        $updated = 0;

        DB::transaction(function () use ($data, &$created, &$updated): void {
            foreach (($data['resources'] ?? []) as $index => $row) {
                $fetchedAt = $this->parseDate($row['fetched_at'] ?? null);
                $resource = Resource::query()->updateOrCreate(
                    ['slug' => (string) $row['slug']],
                    [
                        'category' => ResourceCategory::from((string) $row['category']),
                        'tracks' => array_values($row['tracks'] ?? []),
                        'url' => (string) $row['url'],
                        'title_bn' => (string) $row['title_bn'],
                        'title_en' => (string) $row['title_en'],
                        'description_bn' => $row['description_bn'] ?? null,
                        'description_en' => $row['description_en'] ?? null,
                        'is_official' => (bool) ($row['is_official'] ?? true),
                        'is_featured' => (bool) ($row['is_featured'] ?? false),
                        'sort_order' => (int) ($row['sort_order'] ?? ($index + 1)),
                        'is_published' => (bool) ($row['is_published'] ?? true),
                        'http_status' => isset($row['http_status']) ? (int) $row['http_status'] : null,
                        'link_checked_at' => isset($row['http_status']) ? $fetchedAt : null,
                        'source_url' => $row['source_url'] ?? $row['url'],
                        'fetched_at' => $fetchedAt,
                    ]
                );

                $resource->wasRecentlyCreated ? $created++ : $updated++;
            }
        });

        return ['created' => $created, 'updated' => $updated];
    }

    private function parseDate(mixed $value): ?CarbonImmutable
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        return CarbonImmutable::parse($value)->utc();
    }
}
