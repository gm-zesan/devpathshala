<?php

declare(strict_types=1);

namespace App\Services\Data;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class GoModuleProxyClient
{
    private int $requestsMade = 0;

    public function getRequestsMade(): int
    {
        return $this->requestsMade;
    }

    /**
     * @return array{Version?: string, Time?: string}
     */
    public function latest(string $module = 'go.laravel.com'): array
    {
        $this->requestsMade++;
        $url = "https://proxy.golang.org/{$module}/@latest";

        $response = Http::timeout(10)
            ->connectTimeout(5)
            ->retry(2, 500, fn ($e) => $e instanceof ConnectionException || ($e instanceof RequestException && $e->response->serverError()), throw: false)
            ->withHeaders(['User-Agent' => (string) config('data.user_agent', 'DevPathshala/1.0')])
            ->get($url);

        if ($response->failed()) {
            throw new RuntimeException("Go module proxy error {$response->status()} on {$url}");
        }

        $json = $response->json();

        return is_array($json) ? $json : [];
    }

    /**
     * @return list<string>
     */
    public function versions(string $module = 'go.laravel.com'): array
    {
        $this->requestsMade++;
        $url = "https://proxy.golang.org/{$module}/@v/list";

        $response = Http::timeout(10)
            ->connectTimeout(5)
            ->retry(2, 500, fn ($e) => $e instanceof ConnectionException || ($e instanceof RequestException && $e->response->serverError()), throw: false)
            ->withHeaders(['User-Agent' => (string) config('data.user_agent', 'DevPathshala/1.0')])
            ->get($url);

        if ($response->failed()) {
            throw new RuntimeException("Go module proxy list error {$response->status()} on {$url}");
        }

        $lines = preg_split('/\r?\n/', trim($response->body()));

        return is_array($lines)
            ? array_values(array_filter(array_map('trim', $lines), fn (string $v) => $v !== ''))
            : [];
    }

    /**
     * @return array{Version?: string, Time?: string}
     */
    public function versionInfo(string $module, string $version): array
    {
        $this->requestsMade++;
        $url = "https://proxy.golang.org/{$module}/@v/{$version}.info";

        $response = Http::timeout(10)
            ->connectTimeout(5)
            ->retry(2, 500, fn ($e) => $e instanceof ConnectionException || ($e instanceof RequestException && $e->response->serverError()), throw: false)
            ->withHeaders(['User-Agent' => (string) config('data.user_agent', 'DevPathshala/1.0')])
            ->get($url);

        if ($response->failed()) {
            throw new RuntimeException("Go module proxy info error {$response->status()} on {$url}");
        }

        $json = $response->json();

        return is_array($json) ? $json : [];
    }
}
