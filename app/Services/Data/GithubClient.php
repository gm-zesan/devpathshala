<?php

declare(strict_types=1);

namespace App\Services\Data;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class GithubClient
{
    private int $requestsMade = 0;

    private ?int $rateLimitRemaining = null;

    public function getRequestsMade(): int
    {
        return $this->requestsMade;
    }

    public function getRateLimitRemaining(): ?int
    {
        return $this->rateLimitRemaining;
    }

    /**
     * @return array<string, mixed>
     */
    public function repository(string $fullName): array
    {
        $data = $this->getJson("https://api.github.com/repos/{$fullName}");

        return is_array($data) ? $data : [];
    }

    /**
     * @return array{open_issues: int, open_pull_requests: int}
     */
    public function openIssuesAndPullRequests(string $fullName): array
    {
        $issues = $this->getJson('https://api.github.com/search/issues', [
            'q' => "repo:{$fullName} is:issue is:open",
            'per_page' => 1,
        ]);

        $prs = $this->getJson('https://api.github.com/search/issues', [
            'q' => "repo:{$fullName} is:pr is:open",
            'per_page' => 1,
        ]);

        return [
            'open_issues' => (int) ($issues['total_count'] ?? 0),
            'open_pull_requests' => (int) ($prs['total_count'] ?? 0),
        ];
    }

    public function contributorCount(string $fullName): ?int
    {
        $url = "https://api.github.com/repos/{$fullName}/contributors?per_page=1&anon=0";
        $response = $this->request()->get($url);
        $this->trackResponse($response->header('x-ratelimit-remaining'), $response->header('x-ratelimit-reset'), $response->status());

        if ($response->failed()) {
            throw new RuntimeException("GitHub contributors request failed with status {$response->status()} for {$fullName}");
        }

        $link = $response->header('Link');
        if ($link !== '' && preg_match('/[?&]page=(\d+)[^>]*>;\s*rel="last"/', $link, $matches) === 1) {
            return (int) $matches[1];
        }

        $json = $response->json();

        return is_array($json) ? count($json) : null;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function tags(string $fullName): array
    {
        $all = [];
        $page = 1;

        while ($page <= 10) {
            $batch = $this->getJson("https://api.github.com/repos/{$fullName}/tags", [
                'per_page' => 100,
                'page' => $page,
            ]);

            if (! is_array($batch) || $batch === []) {
                break;
            }

            foreach ($batch as $item) {
                if (is_array($item)) {
                    $all[] = $item;
                }
            }

            if (count($batch) < 100) {
                break;
            }

            $page++;
        }

        return $all;
    }

    /**
     * @return array{date: ?string, kind: ?string, sha: ?string}
     */
    public function tagDate(string $fullName, string $tag): array
    {
        $ref = $this->getJson("https://api.github.com/repos/{$fullName}/git/ref/tags/".rawurlencode($tag));
        $object = is_array($ref['object'] ?? null) ? $ref['object'] : [];
        $type = is_string($object['type'] ?? null) ? $object['type'] : null;
        $sha = is_string($object['sha'] ?? null) ? $object['sha'] : null;

        if ($sha === null || $type === null) {
            return ['date' => null, 'kind' => null, 'sha' => null];
        }

        if ($type === 'tag') {
            $tagObj = $this->getJson("https://api.github.com/repos/{$fullName}/git/tags/{$sha}");
            $date = $tagObj['tagger']['date'] ?? null;
            $targetSha = is_string($tagObj['object']['sha'] ?? null) ? $tagObj['object']['sha'] : $sha;

            return [
                'date' => is_string($date) ? $date : null,
                'kind' => 'annotated',
                'sha' => $targetSha,
            ];
        }

        $commitObj = $this->getJson("https://api.github.com/repos/{$fullName}/commits/{$sha}");
        $date = $commitObj['commit']['committer']['date'] ?? $commitObj['commit']['author']['date'] ?? null;

        return [
            'date' => is_string($date) ? $date : null,
            'kind' => 'lightweight',
            'sha' => $sha,
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function releases(string $fullName): array
    {
        $data = $this->getJson("https://api.github.com/repos/{$fullName}/releases", ['per_page' => 100]);

        return is_array($data) ? array_values(array_filter($data, 'is_array')) : [];
    }

    /**
     * @return array<string, array{date: ?string, body: string}>
     */
    public function changelog(string $fullName, string $branch = '0.x'): array
    {
        $url = "https://raw.githubusercontent.com/{$fullName}/{$branch}/CHANGELOG.md";
        $this->requestsMade++;
        $response = Http::timeout(10)
            ->connectTimeout(5)
            ->retry(2, 500, fn ($e) => $e instanceof ConnectionException || ($e instanceof RequestException && $e->response->serverError()), throw: false)
            ->withHeaders(['User-Agent' => (string) config('data.user_agent', 'DevPathshala/1.0')])
            ->get($url);

        if ($response->status() === 404) {
            return [];
        }

        if ($response->failed()) {
            throw new RuntimeException("Failed to fetch CHANGELOG.md for {$fullName}: HTTP {$response->status()}");
        }

        $markdown = $response->body();
        $sections = [];

        if (preg_match_all('/^##\s+\[?v?([0-9]+\.[0-9]+\.[0-9]+[^\s\]]*)\]?(?:\s*[-–—]\s*([0-9]{4}-[0-9]{2}-[0-9]{2}))?.*$/m', $markdown, $matches, PREG_OFFSET_CAPTURE) === false) {
            return [];
        }

        $count = count($matches[0]);
        for ($i = 0; $i < $count; $i++) {
            $version = trim($matches[1][$i][0]);
            $rawDate = isset($matches[2][$i]) ? trim((string) $matches[2][$i][0]) : '';
            $date = preg_match('/^\d{4}-\d{2}-\d{2}$/', $rawDate) === 1 ? $rawDate : null;

            $startPos = $matches[0][$i][1] + strlen($matches[0][$i][0]);
            $endPos = ($i + 1 < $count) ? $matches[0][$i + 1][1] : strlen($markdown);
            $body = trim(substr($markdown, $startPos, $endPos - $startPos));

            $sections[$version] = [
                'date' => $date,
                'body' => $body,
            ];
        }

        return $sections;
    }

    /**
     * @param  array<string, scalar>  $query
     * @return array<string, mixed>
     */
    private function getJson(string $url, array $query = []): array
    {
        $fullUrl = $query === [] ? $url : $url.'?'.http_build_query($query);
        $cacheKey = 'github:etag:'.sha1($fullUrl);
        $cached = Cache::get($cacheKey);
        $etag = is_array($cached) && is_string($cached['etag'] ?? null) ? $cached['etag'] : null;

        $request = $this->request();
        if ($etag !== null) {
            $request = $request->withHeaders(['If-None-Match' => $etag]);
        }

        $response = $request->get($url, $query);
        $this->trackResponse($response->header('x-ratelimit-remaining'), $response->header('x-ratelimit-reset'), $response->status());

        if ($response->status() === 304 && is_array($cached) && is_array($cached['body'] ?? null)) {
            return $cached['body'];
        }

        if ($response->failed()) {
            throw new RuntimeException("GitHub API error {$response->status()} on {$fullUrl}");
        }

        $json = $response->json();
        $data = is_array($json) ? $json : [];

        $newEtag = $response->header('ETag');
        if ($newEtag !== '') {
            Cache::put($cacheKey, [
                'etag' => $newEtag,
                'body' => $data,
            ], now()->addHours(24));
        }

        return $data;
    }

    private function request(): PendingRequest
    {
        $this->requestsMade++;

        $request = Http::timeout(10)
            ->connectTimeout(5)
            ->retry(2, 500, fn ($e) => $e instanceof ConnectionException || ($e instanceof RequestException && $e->response->serverError()), throw: false)
            ->withHeaders([
                'Accept' => 'application/vnd.github+json',
                'User-Agent' => (string) config('data.user_agent', 'DevPathshala/1.0'),
                'X-GitHub-Api-Version' => '2022-11-28',
            ]);

        $token = config('services.github.token');
        if (is_string($token) && trim($token) !== '') {
            $request = $request->withToken(trim($token));
        }

        return $request;
    }

    private function trackResponse(string $remainingHeader, string $resetHeader, int $status): void
    {
        if ($remainingHeader !== '' && is_numeric($remainingHeader)) {
            $this->rateLimitRemaining = (int) $remainingHeader;
        }

        $resetAt = $resetHeader !== '' && is_numeric($resetHeader) ? (int) $resetHeader : null;

        if (($status === 403 || $status === 429) && ($this->rateLimitRemaining === 0 || $resetAt !== null)) {
            $resetIso = $resetAt !== null ? gmdate('Y-m-d H:i:s\Z', $resetAt) : 'unknown';
            throw new GithubRateLimitException(
                "GitHub rate limit reached (HTTP {$status}, resets at {$resetIso}).",
                $this->rateLimitRemaining ?? 0,
                $resetAt
            );
        }

        if ($this->rateLimitRemaining === 0) {
            $resetIso = $resetAt !== null ? gmdate('Y-m-d H:i:s\Z', $resetAt) : 'unknown';
            throw new GithubRateLimitException(
                "GitHub rate limit exhausted (resets at {$resetIso}).",
                0,
                $resetAt
            );
        }
    }
}
