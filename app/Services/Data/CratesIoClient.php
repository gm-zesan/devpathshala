<?php

declare(strict_types=1);

namespace App\Services\Data;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class CratesIoClient
{
    private int $requestsMade = 0;

    public function getRequestsMade(): int
    {
        return $this->requestsMade;
    }

    /**
     * @return array<string, mixed>
     */
    public function crate(string $name = 'laravel-rust'): array
    {
        return $this->getJson("https://crates.io/api/v1/crates/{$name}");
    }

    /**
     * @return list<array{date: string, downloads: int}>
     */
    public function downloads(string $name = 'laravel-rust'): array
    {
        $payload = $this->getJson("https://crates.io/api/v1/crates/{$name}/downloads");

        $byDate = [];
        foreach (($payload['version_downloads'] ?? []) as $row) {
            $date = is_string($row['date'] ?? null) ? $row['date'] : null;
            if ($date === null) {
                continue;
            }
            $byDate[$date] = ($byDate[$date] ?? 0) + (int) ($row['downloads'] ?? 0);
        }

        foreach (($payload['meta']['extra_downloads'] ?? []) as $row) {
            $date = is_string($row['date'] ?? null) ? $row['date'] : null;
            if ($date === null) {
                continue;
            }
            $byDate[$date] = ($byDate[$date] ?? 0) + (int) ($row['downloads'] ?? 0);
        }

        ksort($byDate);

        $daily = [];
        foreach ($byDate as $date => $downloads) {
            $daily[] = [
                'date' => $date,
                'downloads' => $downloads,
            ];
        }

        return $daily;
    }

    /**
     * @return array<string, mixed>
     */
    private function getJson(string $url): array
    {
        $this->requestsMade++;
        $cacheKey = 'crates:etag:'.sha1($url);
        $cached = Cache::get($cacheKey);
        $etag = is_array($cached) && is_string($cached['etag'] ?? null) ? $cached['etag'] : null;

        $request = Http::timeout(10)
            ->connectTimeout(5)
            ->retry(2, 500, fn ($e) => $e instanceof ConnectionException || ($e instanceof RequestException && $e->response->serverError()), throw: false)
            ->withHeaders([
                'Accept' => 'application/json',
                'User-Agent' => (string) config('data.user_agent', 'DevPathshala/1.0 (+https://devpathshala.com)'),
            ]);

        if ($etag !== null) {
            $request = $request->withHeaders(['If-None-Match' => $etag]);
        }

        $response = $request->get($url);

        if ($response->status() === 304 && is_array($cached) && is_array($cached['body'] ?? null)) {
            return $cached['body'];
        }

        if ($response->failed()) {
            throw new RuntimeException("crates.io API error {$response->status()} on {$url}");
        }

        $json = $response->json();
        $data = is_array($json) ? $json : [];

        $newEtag = $response->header('ETag');
        if ($newEtag !== '') {
            Cache::put($cacheKey, [
                'etag' => $newEtag,
                'body' => $data,
            ], now()->addHours(12));
        }

        return $data;
    }
}
