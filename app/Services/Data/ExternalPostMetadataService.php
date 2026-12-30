<?php

declare(strict_types=1);

namespace App\Services\Data;

use Carbon\CarbonImmutable;
use DOMDocument;
use DOMXPath;
use Throwable;

class ExternalPostMetadataService
{
    public function __construct(
        private readonly SafeUrlFetcher $fetcher,
    ) {}

    /**
     * @return array{
     *     url: string,
     *     platform: string,
     *     title: string,
     *     description: string,
     *     cover_image_url: ?string,
     *     published_at: ?string,
     * }
     */
    public function extract(string $url): array
    {
        $html = $this->fetcher->fetch($url);
        $platform = $this->detectPlatform($url);

        $dom = new DOMDocument('1.0', 'UTF-8');
        $previous = libxml_use_internal_errors(true);
        $dom->loadHTML('<?xml encoding="utf-8" ?>'.$html, LIBXML_NOWARNING | LIBXML_NOERROR);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $xpath = new DOMXPath($dom);

        $meta = [];
        foreach ($xpath->query('//meta') ?: [] as $node) {
            if (! $node instanceof \DOMElement) {
                continue;
            }
            $key = strtolower(trim($node->getAttribute('property') ?: $node->getAttribute('name')));
            $content = trim($node->getAttribute('content'));
            if ($key !== '' && $content !== '' && ! isset($meta[$key])) {
                $meta[$key] = $content;
            }
        }

        $docTitle = '';
        $titleNodes = $xpath->query('//title');
        if ($titleNodes !== false && $titleNodes->length > 0) {
            $docTitle = trim((string) $titleNodes->item(0)?->textContent);
        }

        $ld = $this->extractJsonLd($xpath);

        $title = $meta['og:title'] ?? $meta['twitter:title'] ?? $ld['headline'] ?? $docTitle;
        $description = $meta['og:description'] ?? $meta['twitter:description'] ?? $meta['description'] ?? $ld['description'] ?? '';
        $cover = $meta['og:image'] ?? $meta['twitter:image'] ?? $ld['image'] ?? null;
        $publishedRaw = $meta['article:published_time'] ?? $ld['datePublished'] ?? null;

        $publishedAt = null;
        if (is_string($publishedRaw) && $publishedRaw !== '') {
            try {
                $publishedAt = CarbonImmutable::parse($publishedRaw)->utc()->format('Y-m-d\TH:i');
            } catch (Throwable) {
                $publishedAt = null;
            }
        }

        return [
            'url' => $url,
            'platform' => $platform,
            'title' => $title,
            'description' => $description,
            'cover_image_url' => is_string($cover) && filter_var($cover, FILTER_VALIDATE_URL) !== false ? $cover : null,
            'published_at' => $publishedAt,
        ];
    }

    public function detectPlatform(string $url): string
    {
        $host = strtolower((string) parse_url($url, PHP_URL_HOST));

        return match (true) {
            str_contains($host, 'medium.com') => 'medium',
            str_contains($host, 'dev.to') => 'dev.to',
            str_contains($host, 'hashnode.') => 'hashnode',
            str_contains($host, 'substack.com') => 'substack',
            str_contains($host, 'linkedin.com') => 'linkedin',
            str_contains($host, 'facebook.com') || str_contains($host, 'fb.com') => 'facebook',
            str_contains($host, 'youtube.com') || str_contains($host, 'youtu.be') => 'youtube',
            str_contains($host, 'github.com') => 'github',
            default => 'other',
        };
    }

    /**
     * @return array{headline?: string, description?: string, datePublished?: string, image?: string}
     */
    private function extractJsonLd(DOMXPath $xpath): array
    {
        $out = [];
        foreach ($xpath->query('//script[@type="application/ld+json"]') ?: [] as $node) {
            $decoded = json_decode(trim((string) $node->textContent), true);
            if (! is_array($decoded)) {
                continue;
            }

            if (isset($decoded['headline']) && is_string($decoded['headline'])) {
                $out['headline'] ??= $decoded['headline'];
            }
            if (isset($decoded['description']) && is_string($decoded['description'])) {
                $out['description'] ??= $decoded['description'];
            }
            if (isset($decoded['datePublished']) && is_string($decoded['datePublished'])) {
                $out['datePublished'] ??= $decoded['datePublished'];
            }
            if (isset($decoded['image']) && is_string($decoded['image'])) {
                $out['image'] ??= $decoded['image'];
            }
        }

        return $out;
    }
}
