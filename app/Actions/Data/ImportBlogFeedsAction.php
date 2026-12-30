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
use App\Models\BlogFeed;
use App\Models\DataRefreshRun;
use App\Models\NewsItem;
use App\Services\Data\SafeUrlFetcher;
use Carbon\CarbonImmutable;
use Illuminate\Support\Str;
use Throwable;

class ImportBlogFeedsAction
{
    public function __construct(
        private readonly SafeUrlFetcher $fetcher,
    ) {}

    public function execute(
        RefreshTrigger $trigger = RefreshTrigger::Cli,
        ?int $userId = null,
        ?BlogFeed $onlyFeed = null,
    ): DataRefreshResult {
        $run = DataRefreshRun::query()->create([
            'target' => RefreshTarget::Feeds,
            'trigger' => $trigger,
            'status' => RefreshStatus::Running,
            'started_at' => CarbonImmutable::now('UTC'),
            'triggered_by_user_id' => $userId,
        ]);

        $created = 0;
        $requests = 0;
        $errors = [];

        $feeds = $onlyFeed !== null
            ? collect([$onlyFeed])
            : BlogFeed::query()->where('is_active', true)->orderBy('id')->get();

        foreach ($feeds as $feed) {
            $requests++;
            try {
                $xmlRaw = $this->fetcher->fetch($feed->feed_url);
                $entries = $this->parseFeedXml($xmlRaw);

                foreach ($entries as $entry) {
                    if ($entry['url'] === '' || NewsItem::query()->where('source_url', $entry['url'])->exists()) {
                        continue;
                    }

                    $slug = Str::slug($entry['title']) ?: 'post-'.substr(sha1($entry['url']), 0, 8);
                    if (NewsItem::query()->where('slug', $slug)->exists()) {
                        $slug .= '-'.substr(sha1($entry['url']), 0, 6);
                    }

                    $publishedAt = CarbonImmutable::now('UTC');
                    if ($entry['published_at'] !== null) {
                        try {
                            $publishedAt = CarbonImmutable::parse($entry['published_at'])->utc();
                        } catch (Throwable) {
                            $publishedAt = CarbonImmutable::now('UTC');
                        }
                    }

                    NewsItem::query()->create([
                        'slug' => $slug,
                        'entry_type' => BlogEntryType::External,
                        'is_own' => true,
                        'platform' => $feed->platform,
                        'kind' => NewsKind::Article,
                        'tracks' => ['shared'],
                        'published_at' => $publishedAt,
                        'source_name' => $feed->name,
                        'source_url' => $entry['url'],
                        'title_bn' => $entry['title'],
                        'title_en' => $entry['title'],
                        'summary_bn' => Str::limit($entry['summary'], 280),
                        'summary_en' => Str::limit($entry['summary'], 280),
                        'tags' => array_values(array_filter([$feed->platform])),
                        'status' => $feed->auto_publish ? NewsStatus::Published : NewsStatus::Draft,
                        'is_official_source' => false,
                        'fetched_at' => CarbonImmutable::now('UTC'),
                    ]);

                    $created++;
                }

                $feed->update([
                    'last_fetched_at' => CarbonImmutable::now('UTC'),
                    'last_status' => 'success',
                    'last_error' => null,
                ]);
            } catch (Throwable $e) {
                $errors[] = "{$feed->name}: {$e->getMessage()}";
                $feed->update([
                    'last_fetched_at' => CarbonImmutable::now('UTC'),
                    'last_status' => 'failed',
                    'last_error' => $e->getMessage(),
                ]);
            }
        }

        $status = match (true) {
            $errors === [] => RefreshStatus::Success,
            $created > 0 || count($errors) < $feeds->count() => RefreshStatus::Partial,
            default => RefreshStatus::Failed,
        };

        $message = $errors === []
            ? "Imported {$created} external post(s) from {$feeds->count()} feed(s)."
            : implode(' | ', array_slice($errors, 0, 3));

        $run->update([
            'status' => $status,
            'finished_at' => CarbonImmutable::now('UTC'),
            'items_created' => $created,
            'requests_made' => $requests,
            'message' => $message,
            'errors' => $errors,
        ]);

        return new DataRefreshResult(
            status: $status,
            created: $created,
            updated: 0,
            requestsMade: $requests,
            message: $message,
            errors: $errors,
        );
    }

    /**
     * @return list<array{title: string, url: string, summary: string, published_at: ?string}>
     */
    private function parseFeedXml(string $xmlRaw): array
    {
        $xml = @simplexml_load_string($xmlRaw, 'SimpleXMLElement', LIBXML_NOCDATA);
        if ($xml === false) {
            throw new \RuntimeException('Invalid RSS/Atom XML.');
        }

        $items = [];

        if (isset($xml->channel->item)) {
            foreach ($xml->channel->item as $entry) {
                $title = trim((string) $entry->title);
                $link = trim((string) $entry->link);
                $desc = trim(strip_tags((string) $entry->description));
                $pubDate = trim((string) $entry->pubDate);

                if ($link !== '' && $title !== '') {
                    $items[] = [
                        'title' => $title,
                        'url' => $link,
                        'summary' => $desc !== '' ? $desc : $title,
                        'published_at' => $pubDate !== '' ? $pubDate : null,
                    ];
                }
            }
        }

        if (isset($xml->entry)) {
            foreach ($xml->entry as $entry) {
                $title = trim((string) $entry->title);
                $link = trim((string) ($entry->link['href'] ?? ''));
                $desc = trim(strip_tags((string) ($entry->summary ?: $entry->content)));
                $pubDate = trim((string) ($entry->published ?: $entry->updated));

                if ($link !== '' && $title !== '') {
                    $items[] = [
                        'title' => $title,
                        'url' => $link,
                        'summary' => $desc !== '' ? $desc : $title,
                        'published_at' => $pubDate !== '' ? $pubDate : null,
                    ];
                }
            }
        }

        return $items;
    }
}
