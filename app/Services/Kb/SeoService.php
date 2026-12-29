<?php

declare(strict_types=1);

namespace App\Services\Kb;

use App\Data\SeoData;
use App\Models\Article;

class SeoService
{
    public function forHome(string $locale = 'bn'): SeoData
    {
        $isEn = $locale === 'en';
        $title = $isEn
            ? 'DevPathshala: Learn Laravel Rust and Laravel Go in Bangla & English'
            : 'DevPathshala: Laravel Rust ও Laravel Go শেখার বাংলা প্ল্যাটফর্ম';
        $description = $isEn
            ? 'Verified practical guides, side-by-side comparisons, and quick tips for Laravel PHP developers adopting Rust and Go.'
            : 'Laravel PHP ডেভেলপারদের জন্য Laravel Rust ও Laravel Go শেখার যাচাইকৃত বাংলা গাইড, তুলনামূলক কোড এবং Quick Tips।';
        $canonical = $this->localizedUrl('/', $locale);

        return new SeoData(
            title: $title,
            description: $description,
            canonical: $canonical,
            ogType: 'website',
            jsonLd: [
                '@context' => 'https://schema.org',
                '@type' => 'WebSite',
                'name' => 'DevPathshala',
                'url' => $canonical,
                'inLanguage' => $locale,
                'description' => $description,
            ],
            alternates: $this->alternates('/'),
        );
    }

    /**
     * @param  array<string, mixed>  $track
     */
    public function forTrack(array $track, string $locale = 'bn'): SeoData
    {
        $isEn = $locale === 'en';
        $title = $isEn ? "{$track['title_en']} Track" : "{$track['title_bn']} ট্র্যাক";
        $description = $isEn
            ? (string) ($track['description_en'] ?? $track['description_bn'] ?? 'DevPathshala Curriculum Track')
            : (string) ($track['description_bn'] ?? 'DevPathshala কারিকুলাম ট্র্যাক');
        $path = "/tracks/{$track['slug']}";
        $canonical = $this->localizedUrl($path, $locale);

        return new SeoData(
            title: $title,
            description: $description,
            canonical: $canonical,
            ogType: 'website',
            jsonLd: [
                '@context' => 'https://schema.org',
                '@type' => 'CollectionPage',
                'name' => $title,
                'description' => $description,
                'url' => $canonical,
                'inLanguage' => $locale,
            ],
            alternates: $this->alternates($path),
        );
    }

    /**
     * @param  list<array{label: string, url: string}>  $breadcrumbs
     */
    public function forArticle(Article $article, array $breadcrumbs, string $locale = 'bn'): SeoData
    {
        $isEn = $locale === 'en';
        $title = $article->seo_title ?: ($isEn ? ($article->title_en ?: $article->title_bn) : $article->title_bn);
        $summaryEn = is_string($article->frontmatter['summary_en'] ?? null)
            ? trim((string) $article->frontmatter['summary_en'])
            : '';
        $description = $article->seo_description ?: ($isEn && $summaryEn !== '' ? $summaryEn : $article->summary_bn);
        $basePath = $article->publicUrl('bn');
        $canonical = url($article->publicUrl($locale));

        $breadcrumbItems = [];
        foreach ($breadcrumbs as $index => $crumb) {
            $breadcrumbItems[] = [
                '@type' => 'ListItem',
                'position' => $index + 1,
                'name' => $crumb['label'],
                'item' => url($crumb['url']),
            ];
        }

        $techArticle = [
            '@context' => 'https://schema.org',
            '@type' => 'TechArticle',
            'headline' => $title,
            'description' => $description,
            'inLanguage' => $article->locale ?: $locale,
            'dateModified' => ($article->content_updated_at ?? $article->verified_at)?->toDateString(),
            'proficiencyLevel' => $article->difficulty->value,
            'url' => $canonical,
            'author' => [
                '@type' => 'Organization',
                'name' => 'DevPathshala',
            ],
            'publisher' => [
                '@type' => 'Organization',
                'name' => 'DevPathshala',
            ],
        ];

        $breadcrumbList = [
            '@context' => 'https://schema.org',
            '@type' => 'BreadcrumbList',
            'itemListElement' => $breadcrumbItems,
        ];

        return new SeoData(
            title: $title,
            description: $description,
            canonical: $canonical,
            ogType: 'article',
            jsonLd: [$techArticle, $breadcrumbList],
            alternates: $this->alternates($basePath),
        );
    }

    public function forTipsIndex(string $locale = 'bn'): SeoData
    {
        $isEn = $locale === 'en';
        $title = $isEn ? 'Quick Tips Hub' : 'Quick Tips হাব';
        $description = $isEn
            ? 'Practical quick fixes, checklists, and production tips for Laravel Rust and Laravel Go.'
            : 'Laravel Rust ও Laravel Go কাজের সময় দ্রুত সমাধান ও প্রোডাকশন টিপস।';
        $canonical = $this->localizedUrl('/tips', $locale);

        return new SeoData(
            title: $title,
            description: $description,
            canonical: $canonical,
            ogType: 'website',
            jsonLd: [
                '@context' => 'https://schema.org',
                '@type' => 'CollectionPage',
                'name' => $title,
                'description' => $description,
                'url' => $canonical,
                'inLanguage' => $locale,
            ],
            alternates: $this->alternates('/tips'),
        );
    }

    public function forSearch(string $query = '', string $locale = 'bn'): SeoData
    {
        $isEn = $locale === 'en';
        $title = $isEn
            ? ($query !== '' ? "Search: {$query}" : 'Search Guides')
            : ($query !== '' ? "খোঁজ: {$query}" : 'কনটেন্ট খুঁজুন');

        return new SeoData(
            title: $title,
            description: $isEn
                ? 'Search DevPathshala guides and quick tips in English and Bangla.'
                : 'DevPathshala বাংলা ও ইংরেজি কনটেন্ট অনুসন্ধান।',
            canonical: $this->localizedUrl('/search', $locale),
            ogType: 'website',
            robots: 'noindex, follow',
            alternates: $this->alternates('/search'),
        );
    }

    public function forNotFound(string $locale = 'bn'): SeoData
    {
        $isEn = $locale === 'en';

        return new SeoData(
            title: $isEn ? 'Page Not Found (404)' : 'পাতা পাওয়া যায়নি (৪০৪)',
            description: $isEn ? 'The requested page could not be found.' : 'অনুরোধকৃত পাতাটি পাওয়া যায়নি।',
            canonical: $this->localizedUrl('/', $locale),
            robots: 'noindex, follow',
            alternates: $this->alternates('/'),
        );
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
        $normalized = $basePath === '/' ? '' : '/'.ltrim($basePath, '/');
        $path = $locale === 'en' ? '/en'.$normalized : ($normalized !== '' ? $normalized : '/');

        return url($path);
    }
}
