<?php

declare(strict_types=1);

namespace App\Services\Data;

use App\Data\SeoData;
use App\Models\NewsItem;

class DataSeoService
{
    public function forBenchmarks(string $locale, ?string $dateModified = null): SeoData
    {
        $isEn = $locale === 'en';
        $title = $isEn
            ? 'Benchmarks: Laravel PHP vs Go vs Rust'
            : 'বেঞ্চমার্ক: Laravel PHP বনাম Go বনাম Rust';
        $description = $isEn
            ? 'Compare public benchmark tests side by side with throughput, latency and setup.'
            : 'Public benchmark test গুলো throughput, latency আর setup সহ পাশাপাশি দেখো।';

        $canonical = $this->localizedUrl('/benchmarks', $locale);

        $datasetSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'Dataset',
            'name' => $title,
            'description' => $description,
            'url' => $canonical,
            'creator' => [
                '@type' => 'Organization',
                'name' => 'DevPathshala',
                'url' => url('/'),
            ],
            'license' => 'https://creativecommons.org/licenses/by/4.0/',
            'isBasedOn' => 'https://rustlaravel.com/benchmarks/',
            'variableMeasured' => ['throughput', 'latency_p50', 'latency_p95', 'latency_p99', 'memory_peak', 'cpu'],
            'distribution' => [
                [
                    '@type' => 'DataDownload',
                    'encodingFormat' => 'text/csv',
                    'contentUrl' => $this->localizedUrl('/benchmarks/export.csv', $locale),
                ],
                [
                    '@type' => 'DataDownload',
                    'encodingFormat' => 'application/json',
                    'contentUrl' => $this->localizedUrl('/benchmarks/export.json', $locale),
                ],
            ],
        ];

        if ($dateModified !== null) {
            $datasetSchema['dateModified'] = $dateModified;
        }

        return new SeoData(
            title: $title,
            description: $description,
            canonical: $canonical,
            ogType: 'website',
            jsonLd: [
                $datasetSchema,
                $this->breadcrumbSchema($locale, $title, $canonical),
            ],
            alternates: $this->alternates('/benchmarks'),
        );
    }

    public function forStats(string $locale, ?string $dateModified = null): SeoData
    {
        $isEn = $locale === 'en';
        $title = $isEn
            ? 'Stats: Laravel Rust and Go downloads and stars'
            : 'পরিসংখ্যান: Laravel Rust ও Go download, star';
        $description = $isEn
            ? 'Official crates.io downloads, GitHub stars and release counts.'
            : 'crates.io download, GitHub star আর release-এর official হিসাব।';

        $canonical = $this->localizedUrl('/stats', $locale);

        $datasetSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'Dataset',
            'name' => $title,
            'description' => $description,
            'url' => $canonical,
            'creator' => [
                '@type' => 'Organization',
                'name' => 'DevPathshala',
                'url' => url('/'),
            ],
            'isBasedOn' => [
                'https://crates.io/crates/laravel-rust',
                'https://github.com/laravel/rust-framework',
                'https://github.com/laravel/go-framework',
            ],
        ];

        if ($dateModified !== null) {
            $datasetSchema['dateModified'] = $dateModified;
        }

        return new SeoData(
            title: $title,
            description: $description,
            canonical: $canonical,
            ogType: 'website',
            jsonLd: [
                $datasetSchema,
                $this->breadcrumbSchema($locale, $title, $canonical),
            ],
            alternates: $this->alternates('/stats'),
        );
    }

    /**
     * @param  list<array{framework: string, version: string, releasedAt: string}>  $releases
     */
    public function forReleases(string $locale, array $releases): SeoData
    {
        $isEn = $locale === 'en';
        $title = $isEn
            ? 'Releases timeline: Laravel Rust and Laravel Go'
            : 'রিলিজ টাইমলাইন: Laravel Rust ও Laravel Go';
        $description = $isEn
            ? 'Dates, key changes and breaking changes for every version.'
            : 'প্রতিটি version-এর তারিখ, মূল পরিবর্তন আর breaking changes।';

        $canonical = $this->localizedUrl('/releases', $locale);

        $items = [];
        foreach (array_slice($releases, 0, 30) as $idx => $entry) {
            $items[] = [
                '@type' => 'ListItem',
                'position' => $idx + 1,
                'name' => "{$entry['framework']} {$entry['version']}",
                'datePublished' => $entry['releasedAt'],
            ];
        }

        return new SeoData(
            title: $title,
            description: $description,
            canonical: $canonical,
            ogType: 'website',
            jsonLd: [
                [
                    '@context' => 'https://schema.org',
                    '@type' => 'ItemList',
                    'name' => $title,
                    'itemListElement' => $items,
                ],
                $this->breadcrumbSchema($locale, $title, $canonical),
            ],
            alternates: $this->alternates('/releases'),
        );
    }

    /**
     * @param  list<array{title: string, url: string, publishedAt: string}>  $items
     */
    public function forBlog(string $locale, array $items): SeoData
    {
        $isEn = $locale === 'en';
        $title = $isEn
            ? 'Blog: Articles, Cross-Posts & Official News'
            : 'ব্লগ: নিবন্ধ, লেখা ও অফিশিয়াল খবর';
        $description = $isEn
            ? 'Original Laravel Rust & Laravel Go articles, cross-posted writing, and official ecosystem news.'
            : 'Laravel Rust ও Laravel Go নিয়ে নিজস্ব নিবন্ধ, অন্য প্ল্যাটফর্মের লেখা ও অফিশিয়াল খবর।';

        $canonical = $this->localizedUrl('/blog', $locale);

        $listElements = [];
        foreach (array_slice($items, 0, 20) as $idx => $item) {
            $listElements[] = [
                '@type' => 'ListItem',
                'position' => $idx + 1,
                'name' => $item['title'],
                'url' => $item['url'],
            ];
        }

        return new SeoData(
            title: $title,
            description: $description,
            canonical: $canonical,
            ogType: 'website',
            jsonLd: [
                [
                    '@context' => 'https://schema.org',
                    '@type' => 'CollectionPage',
                    'name' => $title,
                    'description' => $description,
                    'url' => $canonical,
                    'mainEntity' => [
                        '@type' => 'ItemList',
                        'itemListElement' => $listElements,
                    ],
                ],
                $this->breadcrumbSchema($locale, $title, $canonical),
            ],
            alternates: $this->alternates('/blog'),
        );
    }

    /**
     * @param  array<string, string>  $alternates
     */
    public function forBlogPost(
        NewsItem $post,
        string $locale,
        string $title,
        string $description,
        string $canonical,
        array $alternates,
    ): SeoData {
        $blogUrl = $this->localizedUrl('/blog', $locale);
        $blogLabel = $locale === 'en' ? 'Blog' : 'ব্লগ';

        $articleSchema = [
            '@context' => 'https://schema.org',
            '@type' => 'Article',
            'headline' => $title,
            'description' => $description,
            'datePublished' => $post->published_at->utc()->toIso8601String(),
            'dateModified' => $post->updated_at?->utc()->toIso8601String() ?? $post->published_at->utc()->toIso8601String(),
            'inLanguage' => $locale,
            'mainEntityOfPage' => $canonical,
            'publisher' => [
                '@type' => 'Organization',
                'name' => 'DevPathshala',
                'url' => url('/'),
            ],
        ];

        $cover = $post->resolvedCoverUrl();
        if ($cover !== null) {
            $articleSchema['image'] = str_starts_with($cover, 'http') ? $cover : url($cover);
        }

        $breadcrumb = [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                [
                    '@type' => 'ListItem',
                    'position' => 1,
                    'name' => $locale === 'en' ? 'Home' : 'হোম',
                    'item' => $this->localizedUrl('/', $locale),
                ],
                [
                    '@type' => 'ListItem',
                    'position' => 2,
                    'name' => $blogLabel,
                    'item' => $blogUrl,
                ],
                [
                    '@type' => 'ListItem',
                    'position' => 3,
                    'name' => $title,
                    'item' => $canonical,
                ],
            ],
        ];

        return new SeoData(
            title: $title,
            description: $description,
            canonical: $canonical,
            ogType: 'article',
            jsonLd: [$articleSchema, $breadcrumb],
            alternates: $alternates,
        );
    }

    /**
     * @param  list<array{title: string, sourceUrl: string, publishedAt: string}>  $items
     */
    public function forNews(string $locale, array $items): SeoData
    {
        $isEn = $locale === 'en';
        $title = $isEn
            ? 'News: Laravel Rust and Laravel Go'
            : 'খবর: Laravel Rust ও Laravel Go';
        $description = $isEn
            ? 'Official announcements and release news with summaries.'
            : 'official ঘোষণা আর release-এর খবর, সারাংশ সহ।';

        $canonical = $this->localizedUrl('/news', $locale);

        $listElements = [];
        foreach (array_slice($items, 0, 20) as $idx => $item) {
            $listElements[] = [
                '@type' => 'ListItem',
                'position' => $idx + 1,
                'name' => $item['title'],
                'url' => $item['sourceUrl'],
            ];
        }

        return new SeoData(
            title: $title,
            description: $description,
            canonical: $canonical,
            ogType: 'website',
            jsonLd: [
                [
                    '@context' => 'https://schema.org',
                    '@type' => 'CollectionPage',
                    'name' => $title,
                    'description' => $description,
                    'url' => $canonical,
                    'mainEntity' => [
                        '@type' => 'ItemList',
                        'itemListElement' => $listElements,
                    ],
                ],
                $this->breadcrumbSchema($locale, $title, $canonical),
            ],
            alternates: $this->alternates('/news'),
        );
    }

    /**
     * @param  list<array{title: string, url: string}>  $items
     */
    public function forResources(string $locale, array $items): SeoData
    {
        $isEn = $locale === 'en';
        $title = $isEn
            ? 'Resources: Laravel Rust and Laravel Go'
            : 'রিসোর্স: Laravel Rust ও Laravel Go';
        $description = $isEn
            ? 'Official docs, repos, packages and learning links.'
            : 'official docs, repo, package আর শেখার link।';

        $canonical = $this->localizedUrl('/resources', $locale);

        $listElements = [];
        foreach (array_slice($items, 0, 40) as $idx => $item) {
            $listElements[] = [
                '@type' => 'ListItem',
                'position' => $idx + 1,
                'name' => $item['title'],
                'url' => $item['url'],
            ];
        }

        return new SeoData(
            title: $title,
            description: $description,
            canonical: $canonical,
            ogType: 'website',
            jsonLd: [
                [
                    '@context' => 'https://schema.org',
                    '@type' => 'CollectionPage',
                    'name' => $title,
                    'description' => $description,
                    'url' => $canonical,
                    'mainEntity' => [
                        '@type' => 'ItemList',
                        'itemListElement' => $listElements,
                    ],
                ],
                $this->breadcrumbSchema($locale, $title, $canonical),
            ],
            alternates: $this->alternates('/resources'),
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function breadcrumbSchema(string $locale, string $title, string $canonical): array
    {
        return [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => [
                [
                    '@type' => 'ListItem',
                    'position' => 1,
                    'name' => $locale === 'en' ? 'Home' : 'হোম',
                    'item' => $this->localizedUrl('/', $locale),
                ],
                [
                    '@type' => 'ListItem',
                    'position' => 2,
                    'name' => $title,
                    'item' => $canonical,
                ],
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    private function alternates(string $basePath): array
    {
        $bnUrl = $this->localizedUrl($basePath, 'bn');
        $enUrl = $this->localizedUrl($basePath, 'en');

        return [
            'bn' => $bnUrl,
            'en' => $enUrl,
            'x-default' => $bnUrl,
        ];
    }

    private function localizedUrl(string $basePath, string $locale): string
    {
        $normalized = '/'.ltrim($basePath, '/');
        if ($normalized === '/') {
            return url($locale === 'en' ? '/en' : '/');
        }

        return url($locale === 'en' ? '/en'.$normalized : $normalized);
    }
}
