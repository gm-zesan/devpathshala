<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\ContentType;
use App\Enums\Difficulty;
use App\Http\Requests\QuickTipFilterRequest;
use App\Models\Article;
use App\Models\Lesson;
use App\Services\Kb\SeoService;
use Inertia\Inertia;
use Inertia\Response;

class QuickTipController extends Controller
{
    public function index(QuickTipFilterRequest $request, SeoService $seo): Response
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $validated = $request->validated();
        $category = isset($validated['category']) && $validated['category'] !== '' ? (string) $validated['category'] : null;
        $difficulty = isset($validated['difficulty']) && $validated['difficulty'] !== '' ? (string) $validated['difficulty'] : null;
        $tag = isset($validated['tag']) && $validated['tag'] !== '' ? (string) $validated['tag'] : null;
        $q = isset($validated['q']) && $validated['q'] !== '' ? trim((string) $validated['q']) : null;

        $allTips = Article::query()
            ->public()
            ->listed()
            ->quickTips()
            ->with('tags:id,slug,name')
            ->orderByRaw('CASE WHEN locale = ? THEN 0 ELSE 1 END', [$locale])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get([
                'id',
                'slug',
                'locale',
                'translation_key',
                'track',
                'content_type',
                'category',
                'difficulty',
                'title_bn',
                'title_en',
                'summary_bn',
                'framework_version',
                'verified_at',
                'read_time_min',
            ])
            ->unique(fn (Article $tip): string => $tip->translation_key ?: $tip->slug)
            ->values();

        $categories = $allTips->groupBy('category')
            ->map(fn ($items, $cat): array => [
                'key' => (string) $cat,
                'label' => $this->categoryLabel((string) $cat),
                'count' => $items->count(),
            ])
            ->values()
            ->all();

        $tags = $allTips->flatMap->tags
            ->unique('slug')
            ->sortBy('slug')
            ->values()
            ->map(fn ($t): array => ['slug' => $t->slug, 'name' => $t->name])
            ->all();

        $filteredTips = $allTips
            ->when($category !== null, fn ($c) => $c->where('category', $category))
            ->when($difficulty !== null, fn ($c) => $c->filter(fn (Article $a): bool => $a->difficulty->value === $difficulty))
            ->when($tag !== null, fn ($c) => $c->filter(fn (Article $a): bool => $a->tags->contains('slug', $tag)))
            ->when($q !== null, function ($c) use ($q) {
                $needle = mb_strtolower($q, 'UTF-8');

                return $c->filter(fn (Article $a): bool => str_contains(mb_strtolower($a->title_bn, 'UTF-8'), $needle)
                    || str_contains(mb_strtolower($a->title_en, 'UTF-8'), $needle)
                    || str_contains(mb_strtolower($a->summary_bn, 'UTF-8'), $needle));
            })
            ->map(fn (Article $tip): array => [
                'slug' => $tip->slug,
                'locale' => $tip->locale ?: 'bn',
                'is_fallback' => $locale === 'en' && ($tip->locale ?: 'bn') !== 'en',
                'category' => $tip->category,
                'category_label' => $this->categoryLabel($tip->category),
                'difficulty' => $tip->difficulty->value,
                'difficulty_bn' => $tip->difficulty->labelBn(),
                'difficulty_label' => $tip->difficulty->labelFor($locale),
                'title' => $locale === 'en' ? ($tip->title_en ?: $tip->title_bn) : $tip->title_bn,
                'title_bn' => $tip->title_bn,
                'title_en' => $tip->title_en,
                'summary_bn' => $tip->summary_bn,
                'framework_version' => $tip->framework_version,
                'read_time_min' => $tip->read_time_min,
                'tags' => $tip->tags->pluck('slug')->values()->all(),
                'url' => $tip->publicUrl($locale),
            ])
            ->values()
            ->all();

        $plannedGroups = Lesson::query()
            ->where('content_type', ContentType::QuickTip->value)
            ->where('curriculum_status', 'planned')
            ->get(['id', 'group_key', 'group_title_bn', 'title_bn', 'title_en'])
            ->groupBy('group_key')
            ->map(function ($items, $groupKey): array {
                $first = $items->first();

                return [
                    'group_key' => (string) $groupKey,
                    'title_bn' => (string) (($first !== null ? $first->group_title_bn : null) ?? $groupKey),
                    'planned_count' => $items->count(),
                ];
            })
            ->values()
            ->all();

        return Inertia::render('public/tips/index', [
            'tips' => $filteredTips,
            'totalVerifiedCount' => $allTips->count(),
            'categories' => $categories,
            'difficulties' => collect(Difficulty::cases())->map(fn (Difficulty $d): array => [
                'value' => $d->value,
                'label_bn' => $d->labelBn(),
                'label' => $d->labelFor($locale),
            ])->all(),
            'tags' => $tags,
            'plannedGroups' => $plannedGroups,
            'filters' => [
                'category' => $category ?? '',
                'difficulty' => $difficulty ?? '',
                'tag' => $tag ?? '',
                'q' => $q ?? '',
            ],
            'seo' => $seo->forTipsIndex($locale)->toArray(),
        ]);
    }

    public function show(string $article, SeoService $seo): Response
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $prefix = $locale === 'en' ? '/en' : '';

        $candidates = Article::query()
            ->where('slug', $article)
            ->get();

        $exact = $candidates->first(fn (Article $a): bool => ($a->locale ?: 'bn') === $locale);
        $fallbackBn = $locale === 'en'
            ? $candidates->first(fn (Article $a): bool => ($a->locale ?: 'bn') === 'bn')
            : null;

        $resolved = null;
        if ($exact !== null && $exact->content_type->isQuickTip() && $exact->isPublic()) {
            $resolved = $exact;
        } elseif ($exact === null && $fallbackBn !== null && $fallbackBn->content_type->isQuickTip() && $fallbackBn->isPublic()) {
            $resolved = $fallbackBn;
        }

        if ($resolved === null) {
            abort(404);
        }

        $isFallbackLocale = $locale === 'en' && ($resolved->locale ?: 'bn') !== 'en';

        $resolved->load(['sources', 'tags']);

        $relatedGuide = Article::query()
            ->public()
            ->listed()
            ->articles()
            ->where('category', $resolved->category)
            ->orderByRaw('CASE WHEN locale = ? THEN 0 ELSE 1 END', [$locale])
            ->first(['id', 'slug', 'locale', 'track', 'content_type', 'title_bn', 'title_en']);

        $displayTitle = $locale === 'en'
            ? ($resolved->title_en ?: $resolved->title_bn)
            : $resolved->title_bn;

        $breadcrumbs = [
            ['label' => $locale === 'en' ? 'Home' : 'হোম', 'url' => $prefix !== '' ? $prefix : '/'],
            ['label' => 'Quick Tips', 'url' => "{$prefix}/tips"],
            ['label' => $displayTitle, 'url' => $resolved->publicUrl($locale)],
        ];

        return Inertia::render('public/tips/show', [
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
                'category_label' => $this->categoryLabel($resolved->category),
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
            'relatedGuide' => $relatedGuide ? [
                'title' => $locale === 'en' ? ($relatedGuide->title_en ?: $relatedGuide->title_bn) : $relatedGuide->title_bn,
                'title_bn' => $relatedGuide->title_bn,
                'title_en' => $relatedGuide->title_en,
                'url' => $relatedGuide->publicUrl($locale),
            ] : null,
            'breadcrumbs' => $breadcrumbs,
            'seo' => $seo->forArticle($resolved, $breadcrumbs, $locale)->toArray(),
        ]);
    }

    private function categoryLabel(string $category): string
    {
        return match ($category) {
            'cli' => 'CLI',
            'database' => 'Database',
            'routing' => 'Routing',
            'models' => 'Models',
            'workflows' => 'Workflows',
            'deployment' => 'Deploy',
            'validation' => 'Validation',
            'queues' => 'Queues',
            'testing' => 'Testing',
            'authentication' => 'Auth',
            'frontend' => 'Frontend',
            'mail' => 'Mail',
            'cache' => 'Cache',
            default => ucfirst($category),
        };
    }
}
