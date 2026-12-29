<?php

declare(strict_types=1);

namespace App\Services\Kb;

use App\Enums\Track as TrackEnum;
use App\Models\Article;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\Track;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class NavigationService
{
    /**
     * @return list<array<string, mixed>>
     */
    public function tree(string $locale = 'bn'): array
    {
        $resolvedLocale = $locale === 'en' ? 'en' : 'bn';

        /** @var list<array<string, mixed>> */
        return Cache::rememberForever("kb:navigation:{$resolvedLocale}", function () use ($resolvedLocale): array {
            $prefix = $resolvedLocale === 'en' ? '/en' : '';

            $tracks = Track::query()
                ->where('is_visible', true)
                ->orderBy('sort_order')
                ->with([
                    'modules' => fn ($q) => $q->orderBy('sort_order'),
                    'modules.lessons' => fn ($q) => $q->orderBy('sort_order'),
                ])
                ->get();

            $publicArticles = Article::query()
                ->public()
                ->listed()
                ->get([
                    'id',
                    'slug',
                    'locale',
                    'translation_key',
                    'track',
                    'content_type',
                    'category',
                    'difficulty',
                    'status',
                    'admin_status_override',
                    'title_bn',
                    'title_en',
                    'framework_version',
                    'read_time_min',
                    'is_listed',
                ]);

            $articlesByLocaleSlug = [];
            foreach ($publicArticles as $article) {
                $artLocale = $article->locale ?: 'bn';
                $articlesByLocaleSlug[$artLocale][$article->slug] = $article;
            }

            /** @return list<array<string, mixed>> */
            return $tracks->map(function (Track $track) use ($resolvedLocale, $prefix, $articlesByLocaleSlug): array {
                /** @var list<array<string, mixed>> $modules */
                $modules = $track->modules->map(function (Module $module) use ($resolvedLocale, $prefix, $articlesByLocaleSlug): array {
                    $lessons = $module->lessons
                        ->map(fn (Lesson $lesson): array => $this->formatLesson($lesson, $resolvedLocale, $prefix, $articlesByLocaleSlug))
                        ->values()
                        ->all();

                    $verifiedCount = collect($lessons)->where('status', 'verified')->count();

                    return [
                        'id' => $module->id,
                        'module_key' => $module->module_key,
                        'slug' => $module->slug,
                        'title_en' => $module->title_en,
                        'title_bn' => $module->title_bn,
                        'title' => $resolvedLocale === 'en' ? $module->title_en : $module->title_bn,
                        'verified_count' => $verifiedCount,
                        'total_count' => count($lessons),
                        'lessons' => $lessons,
                    ];
                })->values()->all();

                $totalLessons = collect($modules)->sum('total_count');
                $verifiedLessons = collect($modules)->sum('verified_count');

                $description = $resolvedLocale === 'en'
                    ? ($track->description_en ?? $track->description_bn)
                    : $track->description_bn;

                return [
                    'slug' => $track->slug,
                    'title_en' => $track->title_en,
                    'title_bn' => $track->title_bn,
                    'title' => $resolvedLocale === 'en' ? $track->title_en : $track->title_bn,
                    'description_bn' => $track->description_bn,
                    'description_en' => $track->description_en,
                    'description' => $description,
                    'url' => "{$prefix}/tracks/{$track->slug}",
                    'verified_count' => $verifiedLessons,
                    'total_count' => $totalLessons,
                    'modules' => $modules,
                ];
            })->values()->all();
        });
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function trackSummaries(string $locale = 'bn'): array
    {
        $resolvedLocale = $locale === 'en' ? 'en' : 'bn';

        /** @var list<array<string, mixed>> */
        return Cache::rememberForever("kb:tracks:{$resolvedLocale}", function () use ($resolvedLocale): array {
            return collect($this->tree($resolvedLocale))
                ->map(fn (array $track): array => [
                    'slug' => $track['slug'],
                    'title_en' => $track['title_en'],
                    'title_bn' => $track['title_bn'],
                    'title' => $track['title'],
                    'description_bn' => $track['description_bn'],
                    'description_en' => $track['description_en'],
                    'description' => $track['description'],
                    'url' => $track['url'],
                    'module_count' => count($track['modules']),
                    'verified_count' => $track['verified_count'],
                    'total_count' => $track['total_count'],
                ])
                ->values()
                ->all();
        });
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findTrack(string $slug, string $locale = 'bn'): ?array
    {
        foreach ($this->tree($locale) as $track) {
            if ($track['slug'] === $slug) {
                return $track;
            }
        }

        return null;
    }

    /**
     * @return array{prev: ?array{title: string, title_bn: string, title_en: string, url: string}, next: ?array{title: string, title_bn: string, title_en: string, url: string}}
     */
    public function adjacentLessons(TrackEnum $track, Article $article, string $locale = 'bn'): array
    {
        $trackNode = $this->findTrack($track->value, $locale);
        if ($trackNode === null) {
            return ['prev' => null, 'next' => null];
        }

        /** @var list<array{slug: string, title: string, title_bn: string, title_en: string, url: string}> $verified */
        $verified = [];
        foreach ($trackNode['modules'] as $module) {
            foreach ($module['lessons'] as $lesson) {
                if ($lesson['status'] === 'verified' && is_string($lesson['url'])) {
                    $verified[] = [
                        'slug' => $lesson['slug'],
                        'title' => $lesson['title'],
                        'title_bn' => $lesson['title_bn'],
                        'title_en' => $lesson['title_en'],
                        'url' => $lesson['url'],
                    ];
                }
            }
        }

        $currentIndex = null;
        foreach ($verified as $index => $item) {
            if ($item['slug'] === $article->slug) {
                $currentIndex = $index;

                break;
            }
        }

        if ($currentIndex === null) {
            return ['prev' => null, 'next' => null];
        }

        $prev = $currentIndex > 0 ? [
            'title' => $verified[$currentIndex - 1]['title'],
            'title_bn' => $verified[$currentIndex - 1]['title_bn'],
            'title_en' => $verified[$currentIndex - 1]['title_en'],
            'url' => $verified[$currentIndex - 1]['url'],
        ] : null;

        $next = isset($verified[$currentIndex + 1]) ? [
            'title' => $verified[$currentIndex + 1]['title'],
            'title_bn' => $verified[$currentIndex + 1]['title_bn'],
            'title_en' => $verified[$currentIndex + 1]['title_en'],
            'url' => $verified[$currentIndex + 1]['url'],
        ] : null;

        return ['prev' => $prev, 'next' => $next];
    }

    /**
     * @return list<array{slug: string, title: string, title_bn: string, title_en: string, status: string, url: ?string, is_fallback: bool}>
     */
    public function prerequisitesFor(Article $article, string $locale = 'bn'): array
    {
        $slugs = $article->prerequisites;
        if ($slugs === []) {
            return [];
        }

        $resolvedLocale = $locale === 'en' ? 'en' : 'bn';

        $matchingArticles = Article::query()
            ->whereIn('slug', $slugs)
            ->get(['id', 'slug', 'locale', 'track', 'content_type', 'title_bn', 'title_en', 'status', 'admin_status_override', 'is_listed']);

        $byLocaleSlug = [];
        foreach ($matchingArticles as $item) {
            $byLocaleSlug[$item->locale ?: 'bn'][$item->slug] = $item;
        }

        /** @var Collection<string, Lesson> $lessonsByKey */
        $lessonsByKey = Lesson::query()
            ->whereIn('lesson_key', $slugs)
            ->get(['id', 'lesson_key', 'title_bn', 'title_en'])
            ->keyBy('lesson_key');

        $result = [];
        foreach ($slugs as $slug) {
            $localized = $byLocaleSlug[$resolvedLocale][$slug] ?? null;
            $fallbackBn = $resolvedLocale === 'en' ? ($byLocaleSlug['bn'][$slug] ?? null) : null;
            $prereqArticle = ($localized !== null && $localized->isPublic() && $localized->is_listed)
                ? $localized
                : (($fallbackBn !== null && $fallbackBn->isPublic() && $fallbackBn->is_listed) ? $fallbackBn : null);

            if ($prereqArticle !== null) {
                $isFallback = $resolvedLocale === 'en' && $prereqArticle->locale !== 'en';

                $result[] = [
                    'slug' => $slug,
                    'title' => $resolvedLocale === 'en' ? ($prereqArticle->title_en ?: $prereqArticle->title_bn) : $prereqArticle->title_bn,
                    'title_bn' => $prereqArticle->title_bn,
                    'title_en' => $prereqArticle->title_en,
                    'status' => 'verified',
                    'url' => $prereqArticle->publicUrl($resolvedLocale),
                    'is_fallback' => $isFallback,
                ];

                continue;
            }

            $lesson = $lessonsByKey->get($slug);
            $fallbackTitleBn = $localized !== null
                ? $localized->title_bn
                : ($fallbackBn !== null ? $fallbackBn->title_bn : ($lesson !== null ? $lesson->title_bn : $slug));
            $fallbackTitleEn = $localized !== null
                ? $localized->title_en
                : ($fallbackBn !== null ? $fallbackBn->title_en : ($lesson !== null ? $lesson->title_en : $slug));

            $result[] = [
                'slug' => $slug,
                'title' => $resolvedLocale === 'en' ? $fallbackTitleEn : $fallbackTitleBn,
                'title_bn' => $fallbackTitleBn,
                'title_en' => $fallbackTitleEn,
                'status' => 'planned',
                'url' => null,
                'is_fallback' => false,
            ];
        }

        return $result;
    }

    /**
     * @param  array<string, array<string, Article>>  $articlesByLocaleSlug
     * @return array<string, mixed>
     */
    private function formatLesson(Lesson $lesson, string $locale, string $prefix, array $articlesByLocaleSlug): array
    {
        $slug = $lesson->lesson_key;
        $exactArticle = $articlesByLocaleSlug[$locale][$slug] ?? null;
        $fallbackArticle = $locale === 'en' ? ($articlesByLocaleSlug['bn'][$slug] ?? null) : null;
        $article = $exactArticle ?? $fallbackArticle;

        $isAvailable = $article !== null && $article->isPublic() && $article->is_listed;
        $isFallback = $isAvailable && $locale === 'en' && $exactArticle === null;

        $titleBn = $article !== null ? $article->title_bn : $lesson->title_bn;
        $titleEn = $article !== null ? $article->title_en : $lesson->title_en;

        $url = null;
        if ($article !== null && $article->isPublic() && $article->is_listed) {
            $url = $article->content_type->isQuickTip()
                ? "{$prefix}/tips/{$article->slug}"
                : "{$prefix}/{$article->track->value}/{$article->slug}";
        }

        return [
            'id' => $lesson->id,
            'lesson_key' => $lesson->lesson_key,
            'slug' => $article !== null ? $article->slug : $lesson->lesson_key,
            'group_key' => $lesson->group_key,
            'group_title_bn' => $lesson->group_title_bn,
            'title_en' => $titleEn,
            'title_bn' => $titleBn,
            'title' => $locale === 'en' ? $titleEn : $titleBn,
            'content_type' => $lesson->content_type->value,
            'kind' => $lesson->kind,
            'status' => $isAvailable ? 'verified' : 'planned',
            'is_fallback' => $isFallback,
            'url' => $url,
            'difficulty' => $isAvailable ? $article->difficulty->value : null,
            'difficulty_bn' => $isAvailable ? $article->difficulty->labelBn() : null,
            'difficulty_label' => $isAvailable ? $article->difficulty->labelFor($locale) : null,
            'framework_version' => $isAvailable ? $article->framework_version : null,
            'read_time_min' => $isAvailable ? $article->read_time_min : null,
        ];
    }
}
