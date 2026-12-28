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
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get([
                'id',
                'slug',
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
            ]);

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
                'category' => $tip->category,
                'category_label' => $this->categoryLabel($tip->category),
                'difficulty' => $tip->difficulty->value,
                'difficulty_bn' => $tip->difficulty->labelBn(),
                'title_bn' => $tip->title_bn,
                'title_en' => $tip->title_en,
                'summary_bn' => $tip->summary_bn,
                'framework_version' => $tip->framework_version,
                'read_time_min' => $tip->read_time_min,
                'tags' => $tip->tags->pluck('slug')->values()->all(),
                'url' => $tip->publicUrl(),
            ])
            ->values()
            ->all();

        $plannedGroups = Lesson::query()
            ->where('content_type', ContentType::QuickTip->value)
            ->where('curriculum_status', 'planned')
            ->get(['id', 'group_key', 'group_title_bn', 'title_bn'])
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
            ])->all(),
            'tags' => $tags,
            'plannedGroups' => $plannedGroups,
            'filters' => [
                'category' => $category ?? '',
                'difficulty' => $difficulty ?? '',
                'tag' => $tag ?? '',
                'q' => $q ?? '',
            ],
            'seo' => $seo->forTipsIndex()->toArray(),
        ]);
    }

    public function show(Article $article, SeoService $seo): Response
    {
        if (! $article->content_type->isQuickTip() || ! $article->isPublic()) {
            abort(404);
        }

        $article->load(['sources', 'tags']);

        $relatedGuide = Article::query()
            ->public()
            ->listed()
            ->articles()
            ->where('category', $article->category)
            ->first(['id', 'slug', 'track', 'content_type', 'title_bn']);

        $breadcrumbs = [
            ['label' => 'হোম', 'url' => '/'],
            ['label' => 'Quick Tips', 'url' => '/tips'],
            ['label' => $article->title_bn, 'url' => $article->publicUrl()],
        ];

        return Inertia::render('public/tips/show', [
            'article' => [
                'slug' => $article->slug,
                'track' => $article->track->value,
                'track_bn' => $article->track->labelBn(),
                'content_type' => $article->content_type->value,
                'content_type_bn' => $article->content_type->labelBn(),
                'category' => $article->category,
                'category_label' => $this->categoryLabel($article->category),
                'title_bn' => $article->title_bn,
                'title_en' => $article->title_en,
                'summary_bn' => $article->summary_bn,
                'html' => $article->html,
                'toc' => $article->toc,
                'sources' => $article->sources->map(fn ($source): array => [
                    'label' => $source->label,
                    'url' => $source->url,
                    'kind' => $source->kind,
                ])->values()->all(),
                'tags' => $article->tags->pluck('name')->values()->all(),
                'frameworkVersion' => $article->framework_version,
                'difficulty' => $article->difficulty->value,
                'difficulty_bn' => $article->difficulty->labelBn(),
                'status' => $article->effectiveStatus()->value,
                'verifiedAt' => $article->verified_at?->toDateString(),
                'updatedAt' => $article->content_updated_at?->toDateString(),
                'readTimeMin' => $article->read_time_min,
                'url' => $article->publicUrl(),
            ],
            'relatedGuide' => $relatedGuide ? [
                'title_bn' => $relatedGuide->title_bn,
                'url' => $relatedGuide->publicUrl(),
            ] : null,
            'breadcrumbs' => $breadcrumbs,
            'seo' => $seo->forArticle($article, $breadcrumbs)->toArray(),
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
