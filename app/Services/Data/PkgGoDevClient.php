<?php

declare(strict_types=1);

namespace App\Services\Data;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;

class PkgGoDevClient
{
    private int $requestsMade = 0;

    public function getRequestsMade(): int
    {
        return $this->requestsMade;
    }

    public function importedByModules(string $module = 'go.laravel.com'): ?int
    {
        if (! config('data.pkg_go_dev_importers', true)) {
            return null;
        }

        $this->requestsMade++;
        $url = "https://pkg.go.dev/{$module}";

        $response = Http::timeout(10)
            ->connectTimeout(5)
            ->retry(2, 500, fn ($e) => $e instanceof ConnectionException || ($e instanceof RequestException && $e->response->serverError()), throw: false)
            ->withHeaders(['User-Agent' => (string) config('data.browser_user_agent', 'DevPathshala/1.0')])
            ->get($url);

        if ($response->failed()) {
            return null;
        }

        $html = $response->body();
        if (preg_match('/Imported by:\s*([0-9,]+)\s*modules?/i', strip_tags($html), $matches) === 1) {
            return (int) str_replace(',', '', $matches[1]);
        }

        return null;
    }
}
