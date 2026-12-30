<?php

declare(strict_types=1);

namespace App\Actions\Data;

use App\Data\DataRefreshResult;
use App\Enums\Data\Framework;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTarget;
use App\Enums\Data\RefreshTrigger;
use App\Models\DataRefreshRun;
use App\Models\Release;
use App\Services\Data\CratesIoClient;
use App\Services\Data\GithubClient;
use App\Services\Data\GithubRateLimitException;
use App\Services\Data\GoModuleProxyClient;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Throwable;

class RefreshReleasesAction
{
    public function __construct(
        private readonly GithubClient $github,
        private readonly CratesIoClient $crates,
        private readonly GoModuleProxyClient $goProxy,
    ) {}

    public function execute(
        bool $overwriteSummaries = false,
        RefreshTrigger $trigger = RefreshTrigger::Cli,
        ?int $userId = null,
    ): DataRefreshResult {
        $run = DataRefreshRun::query()->create([
            'target' => RefreshTarget::Releases,
            'trigger' => $trigger,
            'status' => RefreshStatus::Running,
            'started_at' => CarbonImmutable::now('UTC'),
            'triggered_by_user_id' => $userId,
        ]);

        $created = 0;
        $updated = 0;
        $errors = [];
        $hadSuccess = false;

        // 1. Laravel Rust (git tags + crates.io versions)
        try {
            $repo = Framework::LaravelRust->frameworkRepo();
            $tags = $this->github->tags($repo);
            $changelog = $this->github->changelog($repo);
            $cratePayload = $this->crates->crate('laravel-rust');
            $crateVersions = [];
            foreach (($cratePayload['versions'] ?? []) as $ver) {
                if (is_array($ver) && isset($ver['num'])) {
                    $crateVersions[(string) $ver['num']] = $ver;
                }
            }

            $tagsByVersion = [];
            foreach ($tags as $tag) {
                $name = (string) ($tag['name'] ?? '');
                $version = ltrim($name, 'v');
                if ($version !== '') {
                    $tagsByVersion[$version] = $tag;
                }
            }

            $allVersions = array_unique(array_merge(array_keys($tagsByVersion), array_keys($crateVersions)));
            foreach ($allVersions as $version) {
                $tagData = $tagsByVersion[$version] ?? null;
                $crateData = $crateVersions[$version] ?? null;
                $tagName = $tagData['name'] ?? null;

                $tagMeta = ['date' => null, 'kind' => null, 'sha' => null];
                if ($tagName !== null) {
                    $tagMeta = $this->github->tagDate($repo, (string) $tagName);
                }

                $releasedAt = null;
                $releasedAtSource = 'git tag';
                if (is_array($crateData) && isset($crateData['created_at'])) {
                    $releasedAt = CarbonImmutable::parse((string) $crateData['created_at'])->utc();
                    $releasedAtSource = 'crates.io version created_at';
                } elseif ($tagMeta['date'] !== null) {
                    $releasedAt = CarbonImmutable::parse($tagMeta['date'])->utc();
                    $releasedAtSource = 'git tag';
                } else {
                    $releasedAt = CarbonImmutable::now('UTC');
                }

                $changelogEntry = $changelog[$version] ?? null;
                $isCrateOnly = $tagName === null && $crateData !== null;

                $this->upsertRelease(
                    framework: Framework::LaravelRust,
                    version: $version,
                    tag: is_string($tagName) ? $tagName : null,
                    releasedAt: $releasedAt,
                    releasedAtSource: $releasedAtSource,
                    gitTagDate: $tagMeta['date'] !== null ? CarbonImmutable::parse($tagMeta['date'])->utc() : null,
                    gitTagKind: $tagMeta['kind'],
                    commitSha: $tagMeta['sha'] ?? ($tagData['commit']['sha'] ?? null),
                    changelogDate: $changelogEntry['date'] ?? null,
                    yanked: (bool) ($crateData['yanked'] ?? false),
                    hasChangelogEntry: $changelogEntry !== null,
                    sourceUrl: $crateData !== null
                        ? "https://crates.io/api/v1/crates/laravel-rust/{$version}"
                        : "https://github.com/{$repo}/releases/tag/{$tagName}",
                    links: array_filter([
                        'crates_io' => $crateData !== null ? "https://crates.io/crates/laravel-rust/{$version}" : null,
                        'github_tree' => $tagName !== null ? "https://github.com/{$repo}/tree/{$tagName}" : null,
                        'changelog' => "https://github.com/{$repo}/blob/0.x/CHANGELOG.md",
                    ]),
                    changesVerified: ! $isCrateOnly,
                    overwriteSummaries: $overwriteSummaries,
                    created: $created,
                    updated: $updated,
                );
            }

            $hadSuccess = true;
        } catch (GithubRateLimitException $e) {
            $errors[] = $e->getMessage();
        } catch (Throwable $e) {
            $errors[] = "Laravel Rust releases: {$e->getMessage()}";
        }

        // 2. Laravel Go (git tags + Go module proxy)
        try {
            $repo = Framework::LaravelGo->frameworkRepo();
            $tags = $this->github->tags($repo);
            $changelog = $this->github->changelog($repo);
            $proxyVersions = $this->goProxy->versions('go.laravel.com');

            $tagsByVersion = [];
            foreach ($tags as $tag) {
                $name = (string) ($tag['name'] ?? '');
                $version = ltrim($name, 'v');
                if ($version !== '') {
                    $tagsByVersion[$version] = $tag;
                }
            }

            $allVersions = array_unique(array_merge(
                array_keys($tagsByVersion),
                array_map(fn (string $v) => ltrim($v, 'v'), $proxyVersions)
            ));

            foreach ($allVersions as $version) {
                $tagData = $tagsByVersion[$version] ?? null;
                $tagName = is_array($tagData) ? (string) $tagData['name'] : "v{$version}";

                $tagMeta = $this->github->tagDate($repo, $tagName);
                $releasedAt = $tagMeta['date'] !== null
                    ? CarbonImmutable::parse($tagMeta['date'])->utc()
                    : CarbonImmutable::now('UTC');
                $releasedAtSource = $tagMeta['kind'] === 'annotated' ? 'git annotated tagger date' : 'git commit date';

                $changelogEntry = $changelog[$version] ?? null;

                $this->upsertRelease(
                    framework: Framework::LaravelGo,
                    version: $version,
                    tag: $tagName,
                    releasedAt: $releasedAt,
                    releasedAtSource: $releasedAtSource,
                    gitTagDate: $tagMeta['date'] !== null ? CarbonImmutable::parse($tagMeta['date'])->utc() : null,
                    gitTagKind: $tagMeta['kind'],
                    commitSha: $tagMeta['sha'] ?? ($tagData['commit']['sha'] ?? null),
                    changelogDate: $changelogEntry['date'] ?? null,
                    yanked: false,
                    hasChangelogEntry: $changelogEntry !== null,
                    sourceUrl: "https://github.com/{$repo}/tree/{$tagName}",
                    links: [
                        'pkg_go_dev' => "https://pkg.go.dev/go.laravel.com@{$tagName}",
                        'github_tree' => "https://github.com/{$repo}/tree/{$tagName}",
                        'changelog' => "https://github.com/{$repo}/blob/0.x/CHANGELOG.md",
                    ],
                    changesVerified: true,
                    overwriteSummaries: $overwriteSummaries,
                    created: $created,
                    updated: $updated,
                );
            }

            $hadSuccess = true;
        } catch (GithubRateLimitException $e) {
            $errors[] = $e->getMessage();
        } catch (Throwable $e) {
            $errors[] = "Laravel Go releases: {$e->getMessage()}";
        }

        $status = match (true) {
            $errors === [] => RefreshStatus::Success,
            $hadSuccess => RefreshStatus::Partial,
            default => RefreshStatus::Failed,
        };

        $requestsMade = $this->github->getRequestsMade()
            + $this->crates->getRequestsMade()
            + $this->goProxy->getRequestsMade();

        $message = $errors === []
            ? "Releases refreshed ({$created} created, {$updated} updated)."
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

    /**
     * @param  array<string, string>  $links
     */
    private function upsertRelease(
        Framework $framework,
        string $version,
        ?string $tag,
        CarbonImmutable $releasedAt,
        string $releasedAtSource,
        ?CarbonImmutable $gitTagDate,
        ?string $gitTagKind,
        ?string $commitSha,
        ?string $changelogDate,
        bool $yanked,
        bool $hasChangelogEntry,
        string $sourceUrl,
        array $links,
        bool $changesVerified,
        bool $overwriteSummaries,
        int &$created,
        int &$updated,
    ): void {
        DB::transaction(function () use (
            $framework,
            $version,
            $tag,
            $releasedAt,
            $releasedAtSource,
            $gitTagDate,
            $gitTagKind,
            $commitSha,
            $changelogDate,
            $yanked,
            $hasChangelogEntry,
            $sourceUrl,
            $links,
            $changesVerified,
            $overwriteSummaries,
            &$created,
            &$updated,
        ): void {
            $existing = Release::query()
                ->where('framework', $framework->value)
                ->where('version', $version)
                ->first();

            if ($existing !== null) {
                $payload = [
                    'tag' => $tag,
                    'released_at' => $releasedAt,
                    'released_at_source' => $releasedAtSource,
                    'git_tag_date' => $gitTagDate,
                    'git_tag_kind' => $gitTagKind,
                    'commit_sha' => $commitSha,
                    'changelog_date' => $changelogDate,
                    'yanked' => $yanked,
                    'has_changelog_entry' => $hasChangelogEntry,
                    'source_url' => $sourceUrl,
                    'links' => $links,
                    'changes_verified' => $changesVerified,
                    'fetched_at' => CarbonImmutable::now('UTC'),
                ];

                if ($overwriteSummaries || ! $existing->summary_locked) {
                    if ($overwriteSummaries) {
                        $payload['highlights_bn'] = [];
                        $payload['highlights_en'] = [];
                        $payload['breaking_changes_bn'] = [];
                        $payload['breaking_changes_en'] = [];
                        $payload['needs_summary'] = true;
                        $payload['summary_locked'] = false;
                    }
                }

                $existing->update($payload);
                $updated++;

                return;
            }

            Release::query()->create([
                'framework' => $framework,
                'version' => $version,
                'tag' => $tag,
                'released_at' => $releasedAt,
                'released_at_source' => $releasedAtSource,
                'git_tag_date' => $gitTagDate,
                'git_tag_kind' => $gitTagKind,
                'commit_sha' => $commitSha,
                'changelog_date' => $changelogDate,
                'channel' => version_compare($version, '1.0.0', '>=') ? 'stable' : 'beta',
                'yanked' => $yanked,
                'has_changelog_entry' => $hasChangelogEntry,
                'highlights_bn' => [],
                'highlights_en' => [],
                'breaking_changes_bn' => [],
                'breaking_changes_en' => [],
                'source_url' => $sourceUrl,
                'links' => $links,
                'changes_verified' => $changesVerified,
                'summary_locked' => false,
                'needs_summary' => true,
                'is_published' => false,
                'fetched_at' => CarbonImmutable::now('UTC'),
            ]);
            $created++;
        });
    }
}
