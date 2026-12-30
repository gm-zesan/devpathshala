<?php

declare(strict_types=1);

namespace App\Actions\Data;

use App\Data\DataRefreshResult;
use App\Enums\Data\BlogEntryType;
use App\Enums\Data\NewsKind;
use App\Enums\Data\NewsStatus;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTarget;
use App\Enums\Data\RefreshTrigger;
use App\Models\DataRefreshRun;
use App\Models\NewsItem;
use App\Models\Release;
use App\Services\Data\LaravelBlogFeedClient;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;
use Throwable;

class RefreshNewsAction
{
    public function __construct(
        private readonly LaravelBlogFeedClient $feedClient,
    ) {}

    public function execute(RefreshTrigger $trigger = RefreshTrigger::Cli, ?int $userId = null): DataRefreshResult
    {
        $run = DataRefreshRun::query()->create([
            'target' => RefreshTarget::News,
            'trigger' => $trigger,
            'status' => RefreshStatus::Running,
            'started_at' => CarbonImmutable::now('UTC'),
            'triggered_by_user_id' => $userId,
        ]);

        $created = 0;
        $updated = 0;
        $errors = [];

        try {
            $items = $this->feedClient->fetchRelevantItems();

            foreach ($items as $entry) {
                $existing = NewsItem::query()->where('source_url', $entry['url'])->first();
                if ($existing !== null) {
                    continue;
                }

                $slug = Str::slug($entry['title']);
                if (NewsItem::query()->where('slug', $slug)->exists()) {
                    $slug .= '-'.substr(sha1($entry['url']), 0, 6);
                }

                NewsItem::query()->create([
                    'slug' => $slug,
                    'entry_type' => BlogEntryType::News,
                    'is_own' => false,
                    'kind' => NewsKind::Announcement,
                    'tracks' => $entry['tracks'],
                    'published_at' => $entry['published_at'] !== null
                        ? CarbonImmutable::parse($entry['published_at'])->utc()
                        : CarbonImmutable::now('UTC'),
                    'source_name' => 'Laravel Blog',
                    'source_url' => $entry['url'],
                    'title_bn' => $entry['title'],
                    'title_en' => $entry['title'],
                    'summary_bn' => Str::limit($entry['description'], 280),
                    'summary_en' => Str::limit($entry['description'], 280),
                    'tags' => array_merge(['official', 'laravel-blog'], $entry['tracks']),
                    'status' => NewsStatus::Draft,
                    'is_official_source' => true,
                    'fetched_at' => CarbonImmutable::now('UTC'),
                ]);

                $created++;
            }
        } catch (Throwable $e) {
            $errors[] = "Laravel blog feed: {$e->getMessage()}";
        }

        // Also create draft news items for newly detected releases not yet in news_items
        $recentReleases = Release::query()
            ->orderByDesc('released_at')
            ->limit(20)
            ->get();

        foreach ($recentReleases as $release) {
            $existsBySource = NewsItem::query()->where('source_url', $release->source_url)->exists();
            $existsByRelease = NewsItem::query()
                ->where('framework', $release->framework->value)
                ->where('version', $release->version)
                ->exists();

            if ($existsBySource || $existsByRelease) {
                continue;
            }

            $slug = Str::slug("{$release->framework->value}-{$release->version}");
            if (NewsItem::query()->where('slug', $slug)->exists()) {
                $slug .= '-'.substr(sha1($release->source_url), 0, 6);
            }

            $frameworkLabel = $release->framework->label();
            NewsItem::query()->create([
                'slug' => $slug,
                'entry_type' => BlogEntryType::News,
                'is_own' => false,
                'kind' => NewsKind::Release,
                'tracks' => [$release->framework->value],
                'framework' => $release->framework,
                'version' => $release->version,
                'published_at' => $release->released_at,
                'source_name' => $release->framework->frameworkRepo(),
                'source_url' => $release->source_url,
                'title_bn' => "{$frameworkLabel} {$release->version} প্রকাশিত হয়েছে",
                'title_en' => "{$frameworkLabel} {$release->version} released",
                'summary_bn' => "{$frameworkLabel} {$release->version} রিলিজ হয়েছে। পরিবর্তনের সারাংশ রিভিউয়ের অপেক্ষায়।",
                'summary_en' => "{$frameworkLabel} {$release->version} has been released. Summary pending editorial review.",
                'tags' => ['release', $release->framework->value, "v{$release->version}"],
                'status' => NewsStatus::Draft,
                'is_official_source' => true,
                'fetched_at' => CarbonImmutable::now('UTC'),
            ]);

            $created++;
        }

        $status = $errors === [] ? RefreshStatus::Success : ($created > 0 ? RefreshStatus::Partial : RefreshStatus::Failed);
        $requestsMade = $this->feedClient->getRequestsMade();
        $message = $errors === []
            ? "News refresh complete ({$created} drafts created)."
            : implode(' | ', $errors);

        $run->update([
            'status' => $status,
            'finished_at' => CarbonImmutable::now('UTC'),
            'items_created' => $created,
            'items_updated' => $updated,
            'requests_made' => $requestsMade,
            'message' => $message,
            'errors' => $errors,
        ]);

        return new DataRefreshResult(
            status: $status,
            created: $created,
            updated: $updated,
            requestsMade: $requestsMade,
            message: $message,
            errors: $errors,
        );
    }
}
