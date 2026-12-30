<?php

declare(strict_types=1);

namespace App\Services\Data;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class LaravelBlogFeedClient
{
    private int $requestsMade = 0;

    public function getRequestsMade(): int
    {
        return $this->requestsMade;
    }

    /**
     * @return list<array{title: string, url: string, published_at: ?string, description: string, tracks: list<string>}>
     */
    public function fetchRelevantItems(string $feedUrl = 'https://laravel.com/feed'): array
    {
        $this->requestsMade++;
        $response = Http::timeout(10)
            ->connectTimeout(5)
            ->retry(2, 500, fn ($e) => $e instanceof ConnectionException || ($e instanceof RequestException && $e->response->serverError()), throw: false)
            ->withHeaders(['User-Agent' => (string) config('data.user_agent', 'DevPathshala/1.0')])
            ->get($feedUrl);

        if ($response->failed()) {
            throw new RuntimeException("Failed to fetch Laravel blog feed: HTTP {$response->status()}");
        }

        $xml = @simplexml_load_string($response->body(), 'SimpleXMLElement', LIBXML_NOCDATA);
        if ($xml === false) {
            throw new RuntimeException('Failed to parse Laravel blog RSS/Atom XML.');
        }

        $items = [];

        // RSS 2.0
        if (isset($xml->channel->item)) {
            foreach ($xml->channel->item as $entry) {
                $title = trim((string) $entry->title);
                $link = trim((string) $entry->link);
                $desc = trim(strip_tags((string) $entry->description));
                $pubDate = trim((string) $entry->pubDate);

                $tracks = $this->detectTracks($title.' '.$desc);
                if ($tracks !== [] && $link !== '') {
                    $items[] = [
                        'title' => $title,
                        'url' => $link,
                        'published_at' => $pubDate !== '' ? $pubDate : null,
                        'description' => $desc,
                        'tracks' => $tracks,
                    ];
                }
            }
        }

        // Atom
        if (isset($xml->entry)) {
            foreach ($xml->entry as $entry) {
                $title = trim((string) $entry->title);
                $link = trim((string) ($entry->link['href'] ?? ''));
                $desc = trim(strip_tags((string) ($entry->summary ?: $entry->content)));
                $pubDate = trim((string) ($entry->published ?: $entry->updated));

                $tracks = $this->detectTracks($title.' '.$desc);
                if ($tracks !== [] && $link !== '') {
                    $items[] = [
                        'title' => $title,
                        'url' => $link,
                        'published_at' => $pubDate !== '' ? $pubDate : null,
                        'description' => $desc,
                        'tracks' => $tracks,
                    ];
                }
            }
        }

        return $items;
    }

    /**
     * @return list<string>
     */
    private function detectTracks(string $text): array
    {
        $lower = mb_strtolower($text);
        $tracks = [];

        if (str_contains($lower, 'laravel rust') || str_contains($lower, 'laravel-rust')) {
            $tracks[] = 'laravel-rust';
        }

        if (str_contains($lower, 'laravel go') || str_contains($lower, 'go.laravel.com')) {
            $tracks[] = 'laravel-go';
        }

        return $tracks;
    }
}
