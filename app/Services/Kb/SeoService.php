<?php

declare(strict_types=1);

namespace App\Services\Kb;

use App\Data\SeoData;
use App\Models\Article;

class SeoService
{
    public function forHome(): SeoData
    {
        $title = 'DevPathshala: Laravel Rust ও Laravel Go শেখার বাংলা প্ল্যাটফর্ম';
        $description = 'Laravel PHP ডেভেলপারদের জন্য Laravel Rust ও Laravel Go শেখার যাচাইকৃত বাংলা গাইড, তুলনামূলক কোড এবং Quick Tips।';
        $canonical = url('/');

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
                'inLanguage' => 'bn',
                'description' => $description,
            ],
        );
    }

    /**
     * @param  array<string, mixed>  $track
     */
    public function forTrack(array $track): SeoData
    {
        $title = "{$track['title_bn']} ট্র্যাক";
        $description = (string) ($track['description_bn'] ?? 'DevPathshala কারিকুলাম ট্র্যাক');
        $canonical = url("/tracks/{$track['slug']}");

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
                'inLanguage' => 'bn',
            ],
        );
    }

    /**
     * @param  list<array{label: string, url: string}>  $breadcrumbs
     */
    public function forArticle(Article $article, array $breadcrumbs): SeoData
    {
        $title = $article->seo_title ?: $article->title_bn;
        $description = $article->seo_description ?: $article->summary_bn;
        $canonical = url($article->publicUrl());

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
            'inLanguage' => 'bn',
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
        );
    }

    public function forTipsIndex(): SeoData
    {
        $title = 'Quick Tips হাব';
        $description = 'Laravel Rust ও Laravel Go কাজের সময় দ্রুত সমাধান ও প্রোডাকশন টিপস।';
        $canonical = url('/tips');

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
                'inLanguage' => 'bn',
            ],
        );
    }

    public function forSearch(string $query = ''): SeoData
    {
        $title = $query !== '' ? "খোঁজ: {$query}" : 'কনটেন্ট খুঁজুন';

        return new SeoData(
            title: $title,
            description: 'DevPathshala বাংলা ও ইংরেজি কনটেন্ট অনুসন্ধান।',
            canonical: url('/search'),
            ogType: 'website',
            robots: 'noindex, follow',
        );
    }

    public function forNotFound(): SeoData
    {
        return new SeoData(
            title: 'পাতা পাওয়া যায়নি (৪০৪)',
            description: 'অনুরোধকৃত পাতাটি পাওয়া যায়নি।',
            canonical: url('/'),
            robots: 'noindex, follow',
        );
    }
}
