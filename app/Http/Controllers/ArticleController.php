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
        Article $article,
        NavigationService $navigation,
        SeoService $seo,
    ): Response {
        if (
            $article->track->value !== $track
            || $article->content_type->isQuickTip()
            || ! $article->isPublic()
        ) {
            abort(404);
        }

        $article->load(['sources', 'tags']);

        $lesson = Lesson::query()
            ->where('article_id', $article->id)
            ->with('module:id,title_bn,slug')
            ->first();

        $breadcrumbs = [
            ['label' => 'হোম', 'url' => '/'],
            ['label' => $article->track->labelBn(), 'url' => "/tracks/{$article->track->value}"],
        ];
        if ($lesson?->module !== null) {
            $breadcrumbs[] = [
                'label' => $lesson->module->title_bn,
                'url' => "/tracks/{$article->track->value}#{$lesson->module->slug}",
            ];
        }
        $breadcrumbs[] = [
            'label' => $article->title_bn,
            'url' => $article->publicUrl(),
        ];

        $relatedTips = Article::query()
            ->public()
            ->listed()
            ->quickTips()
            ->whereIn('track', [$article->track->value, Track::Shared->value])
            ->where('category', $article->category)
            ->orderBy('sort_order')
            ->limit(4)
            ->get(['id', 'slug', 'track', 'content_type', 'category', 'title_bn', 'summary_bn', 'difficulty', 'read_time_min'])
            ->map(fn (Article $tip): array => [
                'slug' => $tip->slug,
                'category' => $tip->category,
                'title_bn' => $tip->title_bn,
                'summary_bn' => $tip->summary_bn,
                'difficulty_bn' => $tip->difficulty->labelBn(),
                'read_time_min' => $tip->read_time_min,
                'url' => $tip->publicUrl(),
            ])
            ->values();

        return Inertia::render('public/articles/show', [
            'article' => [
                'slug' => $article->slug,
                'track' => $article->track->value,
                'track_bn' => $article->track->labelBn(),
                'content_type' => $article->content_type->value,
                'content_type_bn' => $article->content_type->labelBn(),
                'category' => $article->category,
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
            'breadcrumbs' => $breadcrumbs,
            'prerequisites' => $navigation->prerequisitesFor($article),
            'adjacent' => $navigation->adjacentLessons($article->track, $article),
            'relatedTips' => $relatedTips,
            'seo' => $seo->forArticle($article, $breadcrumbs)->toArray(),
        ]);
    }
}
