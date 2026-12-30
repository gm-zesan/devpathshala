<?php

declare(strict_types=1);

namespace App\Services\Data;

use Illuminate\Support\Facades\Http;
use InvalidArgumentException;
use RuntimeException;

class SafeUrlFetcher
{
    private const MAX_BYTES = 2097152; // 2 MB

    private const MAX_REDIRECTS = 3;

    public function assertSafeUrl(string $url): void
    {
        $parts = parse_url($url);
        if (! is_array($parts)) {
            throw new InvalidArgumentException('Invalid URL.');
        }

        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        if (! in_array($scheme, ['http', 'https'], true)) {
            throw new InvalidArgumentException('Only http and https URLs are allowed.');
        }

        $host = strtolower(trim((string) ($parts['host'] ?? ''), '[]'));
        if ($host === '' || $host === 'localhost' || str_ends_with($host, '.local') || str_ends_with($host, '.internal')) {
            throw new InvalidArgumentException('Local or internal hostnames are not allowed.');
        }

        if (filter_var($host, FILTER_VALIDATE_IP) !== false) {
            if (! $this->isPublicIp($host)) {
                throw new InvalidArgumentException('Private, loopback, or reserved IP addresses are not allowed.');
            }

            return;
        }

        $resolvedIps = [];
        $ips = @gethostbynamel($host);
        if (is_array($ips)) {
            $resolvedIps = $ips;
        }

        if (function_exists('dns_get_record')) {
            $records = @dns_get_record($host, DNS_A | DNS_AAAA);
            if (is_array($records)) {
                foreach ($records as $record) {
                    if (isset($record['ip']) && is_string($record['ip'])) {
                        $resolvedIps[] = $record['ip'];
                    }
                    if (isset($record['ipv6']) && is_string($record['ipv6'])) {
                        $resolvedIps[] = $record['ipv6'];
                    }
                }
            }
        }

        foreach (array_unique($resolvedIps) as $ip) {
            if (! $this->isPublicIp($ip)) {
                throw new InvalidArgumentException('Host resolves to a private or reserved IP address.');
            }
        }
    }

    public function fetch(string $url): string
    {
        $currentUrl = $url;

        for ($hop = 0; $hop <= self::MAX_REDIRECTS; $hop++) {
            $this->assertSafeUrl($currentUrl);

            $response = Http::timeout(5)
                ->connectTimeout(5)
                ->withOptions(['allow_redirects' => false])
                ->withHeaders([
                    'User-Agent' => (string) config('data.browser_user_agent', 'DevPathshala/1.0'),
                    'Accept' => 'text/html,application/xhtml+xml,application/xml,application/rss+xml,application/atom+xml;q=0.9,*/*;q=0.8',
                ])
                ->get($currentUrl);

            if ($response->status() >= 300 && $response->status() < 400) {
                $location = $response->header('Location');
                if ($location === '') {
                    throw new RuntimeException('Redirect response missing Location header.');
                }

                $currentUrl = $this->resolveRedirectUrl($currentUrl, $location);

                continue;
            }

            if ($response->failed()) {
                throw new RuntimeException("Failed to fetch URL: HTTP {$response->status()}");
            }

            $body = $response->body();
            if (strlen($body) > self::MAX_BYTES) {
                throw new RuntimeException('Response exceeds 2 MB size limit.');
            }

            return $body;
        }

        throw new RuntimeException('Too many redirects.');
    }

    private function isPublicIp(string $ip): bool
    {
        $normalized = strtolower(trim($ip, '[]'));
        if (str_starts_with($normalized, '::ffff:')) {
            $mappedIpv4 = substr($normalized, 7);
            if (filter_var($mappedIpv4, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false) {
                return filter_var(
                    $mappedIpv4,
                    FILTER_VALIDATE_IP,
                    FILTER_FLAG_IPV4 | FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
                ) !== false;
            }
        }

        return filter_var(
            $normalized,
            FILTER_VALIDATE_IP,
            FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
        ) !== false;
    }

    private function resolveRedirectUrl(string $baseUrl, string $location): string
    {
        if (preg_match('/^https?:\/\//i', $location) === 1) {
            return $location;
        }

        $base = parse_url($baseUrl);
        if (! is_array($base) || ! isset($base['scheme'], $base['host'])) {
            throw new InvalidArgumentException('Invalid base URL for redirect.');
        }

        $port = isset($base['port']) ? ":{$base['port']}" : '';
        $path = str_starts_with($location, '/') ? $location : '/'.ltrim($location, '/');

        return "{$base['scheme']}://{$base['host']}{$port}{$path}";
    }
}
