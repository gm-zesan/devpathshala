<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\Track;
use App\Models\Article;
use App\Models\Lesson;
use App\Services\Kb\NavigationService;
use App\Services\Kb\SeoService;
use Inertia\Inertia;
use Inertia\Response;

class ArticleController extends Controller
{
    public function __invoke(
        string $track,
        string $article,
        NavigationService $navigation,
        SeoService $seo,
    ): Response {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';

        $candidates = Article::query()
            ->where('slug', $article)
            ->where('track', $track)
            ->get();

        $exact = $candidates->first(fn (Article $a): bool => ($a->locale ?: 'bn') === $locale);
        $fallbackBn = $locale === 'en'
            ? $candidates->first(fn (Article $a): bool => ($a->locale ?: 'bn') === 'bn')
            : null;

        $resolved = null;
        if ($exact !== null && $exact->isPublic() && ! $exact->content_type->isQuickTip()) {
            $resolved = $exact;
        } elseif ($exact === null && $fallbackBn !== null && $fallbackBn->isPublic() && ! $fallbackBn->content_type->isQuickTip()) {
            $resolved = $fallbackBn;
        }

        if ($resolved === null) {
            abort(404);
        }

        $isFallbackLocale = $locale === 'en' && ($resolved->locale ?: 'bn') !== 'en';
        $prefix = $locale === 'en' ? '/en' : '';

        $resolved->load(['sources', 'tags']);

        $lesson = Lesson::query()
            ->where('lesson_key', $resolved->slug)
            ->with('module:id,title_bn,title_en,slug')
            ->first();

        $breadcrumbs = [
            ['label' => $locale === 'en' ? 'Home' : 'হোম', 'url' => $prefix !== '' ? $prefix : '/'],
            ['label' => $resolved->track->labelFor($locale), 'url' => "{$prefix}/tracks/{$resolved->track->value}"],
        ];
        if ($lesson?->module !== null) {
            $breadcrumbs[] = [
                'label' => $locale === 'en' ? $lesson->module->title_en : $lesson->module->title_bn,
                'url' => "{$prefix}/tracks/{$resolved->track->value}#{$lesson->module->slug}",
            ];
        }

        $displayTitle = $locale === 'en'
            ? ($resolved->title_en ?: $resolved->title_bn)
            : $resolved->title_bn;

        $breadcrumbs[] = [
            'label' => $displayTitle,
            'url' => $resolved->publicUrl($locale),
        ];

        $relatedTips = Article::query()
            ->public()
            ->listed()
            ->quickTips()
            ->whereIn('track', [$resolved->track->value, Track::Shared->value])
            ->where('category', $resolved->category)
            ->orderByRaw('CASE WHEN locale = ? THEN 0 ELSE 1 END', [$locale])
            ->orderBy('sort_order')
            ->limit(8)
            ->get(['id', 'slug', 'locale', 'translation_key', 'track', 'content_type', 'category', 'title_bn', 'title_en', 'summary_bn', 'difficulty', 'read_time_min'])
            ->unique(fn (Article $tip): string => $tip->translation_key ?: $tip->slug)
            ->take(4)
            ->map(fn (Article $tip): array => [
                'slug' => $tip->slug,
                'category' => $tip->category,
                'title' => $locale === 'en' ? ($tip->title_en ?: $tip->title_bn) : $tip->title_bn,
                'title_bn' => $tip->title_bn,
                'title_en' => $tip->title_en,
                'summary_bn' => $tip->summary_bn,
                'difficulty_bn' => $tip->difficulty->labelBn(),
                'difficulty_label' => $tip->difficulty->labelFor($locale),
                'read_time_min' => $tip->read_time_min,
                'is_fallback' => $locale === 'en' && ($tip->locale ?: 'bn') !== 'en',
                'url' => $tip->publicUrl($locale),
            ])
            ->values();

        return Inertia::render('public/articles/show', [
            'article' => [
                'slug' => $resolved->slug,
                'locale' => $resolved->locale ?: 'bn',
                'isFallbackLocale' => $isFallbackLocale,
                'track' => $resolved->track->value,
                'track_bn' => $resolved->track->labelBn(),
                'track_label' => $resolved->track->labelFor($locale),
                'content_type' => $resolved->content_type->value,
                'content_type_bn' => $resolved->content_type->labelBn(),
                'content_type_label' => $resolved->content_type->labelFor($locale),
                'category' => $resolved->category,
                'title' => $displayTitle,
                'title_bn' => $resolved->title_bn,
                'title_en' => $resolved->title_en,
                'summary_bn' => $resolved->summary_bn,
                'html' => $resolved->html,
                'toc' => $resolved->toc,
                'sources' => $resolved->sources->map(fn ($source): array => [
                    'label' => $source->label,
                    'url' => $source->url,
                    'kind' => $source->kind,
                ])->values()->all(),
                'tags' => $resolved->tags->pluck('name')->values()->all(),
                'frameworkVersion' => $resolved->framework_version,
                'difficulty' => $resolved->difficulty->value,
                'difficulty_bn' => $resolved->difficulty->labelBn(),
                'difficulty_label' => $resolved->difficulty->labelFor($locale),
                'status' => $resolved->effectiveStatus()->value,
                'verifiedAt' => $resolved->verified_at?->toDateString(),
                'updatedAt' => $resolved->content_updated_at?->toDateString(),
                'readTimeMin' => $resolved->read_time_min,
                'url' => $resolved->publicUrl($locale),
            ],
            'breadcrumbs' => $breadcrumbs,
            'prerequisites' => $navigation->prerequisitesFor($resolved, $locale),
            'adjacent' => $navigation->adjacentLessons($resolved->track, $resolved, $locale),
            'relatedTips' => $relatedTips,
            'seo' => $seo->forArticle($resolved, $breadcrumbs, $locale)->toArray(),
        ]);
    }
}
