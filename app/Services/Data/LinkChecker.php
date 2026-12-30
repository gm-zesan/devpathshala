<?php

declare(strict_types=1);

namespace App\Services\Data;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Throwable;

class LinkChecker
{
    /**
     * @return array{status: ?int, unknown: bool, error: ?string}
     */
    public function check(string $url): array
    {
        $headers = [
            'User-Agent' => (string) config('data.browser_user_agent', 'Mozilla/5.0'),
            'Accept' => 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        ];

        try {
            $head = Http::timeout(10)
                ->connectTimeout(5)
                ->withOptions(['allow_redirects' => true])
                ->withHeaders($headers)
                ->head($url);

            $status = $head->status();
            if ($status === 405 || $status === 403 || $status === 404 || $status === 429) {
                $get = Http::timeout(10)
                    ->connectTimeout(5)
                    ->withOptions(['allow_redirects' => true])
                    ->withHeaders($headers)
                    ->get($url);
                $status = $get->status();
            }

            if ($status === 403 || $status === 429) {
                return [
                    'status' => $status,
                    'unknown' => true,
                    'error' => null,
                ];
            }

            return [
                'status' => $status,
                'unknown' => false,
                'error' => null,
            ];
        } catch (ConnectionException|RequestException|Throwable $e) {
            return [
                'status' => null,
                'unknown' => true,
                'error' => $e->getMessage(),
            ];
        }
    }
}
