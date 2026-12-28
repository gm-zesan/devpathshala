<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\ArticleStatus;
use App\Models\Article;
use App\Services\Kb\NavigationService;
use App\Services\Kb\SeoService;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __invoke(NavigationService $navigation, SeoService $seo): Response
    {
        $latestArticles = Article::query()
            ->public()
            ->listed()
            ->articles()
            ->orderByDesc('verified_at')
            ->orderBy('id')
            ->limit(6)
            ->get([
                'id',
                'slug',
                'track',
                'content_type',
                'category',
                'title_bn',
                'title_en',
                'summary_bn',
                'difficulty',
                'framework_version',
                'read_time_min',
                'verified_at',
            ])
            ->map(fn (Article $article): array => [
                'slug' => $article->slug,
                'track' => $article->track->value,
                'track_bn' => $article->track->labelBn(),
                'content_type' => $article->content_type->value,
                'content_type_bn' => $article->content_type->labelBn(),
                'category' => $article->category,
                'title_bn' => $article->title_bn,
                'summary_bn' => $article->summary_bn,
                'difficulty' => $article->difficulty->value,
                'difficulty_bn' => $article->difficulty->labelBn(),
                'framework_version' => $article->framework_version,
                'read_time_min' => $article->read_time_min,
                'url' => $article->publicUrl(),
            ])
            ->values();

        $featuredTips = Article::query()
            ->public()
            ->listed()
            ->quickTips()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->limit(6)
            ->get([
                'id',
                'slug',
                'track',
                'content_type',
                'category',
                'title_bn',
                'summary_bn',
                'difficulty',
                'framework_version',
                'read_time_min',
            ])
            ->map(fn (Article $tip): array => [
                'slug' => $tip->slug,
                'category' => $tip->category,
                'title_bn' => $tip->title_bn,
                'summary_bn' => $tip->summary_bn,
                'difficulty' => $tip->difficulty->value,
                'difficulty_bn' => $tip->difficulty->labelBn(),
                'framework_version' => $tip->framework_version,
                'read_time_min' => $tip->read_time_min,
                'url' => $tip->publicUrl(),
            ])
            ->values();

        $publicCount = Article::query()->whereRaw(
            'COALESCE(admin_status_override, status) IN (?, ?)',
            ArticleStatus::publicValues(),
        )->count();

        return Inertia::render('public/home', [
            'tracks' => $navigation->trackSummaries(),
            'latestArticles' => $latestArticles,
            'featuredTips' => $featuredTips,
            'publicCount' => $publicCount,
            'seo' => $seo->forHome()->toArray(),
        ]);
    }
}
