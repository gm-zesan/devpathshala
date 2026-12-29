<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\ContentType;
use App\Enums\Difficulty;
use App\Enums\Track;
use App\Http\Requests\SearchRequest;
use App\Services\Kb\SearchService;
use App\Services\Kb\SeoService;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Inertia\Response;

class SearchController extends Controller
{
    public function index(SearchRequest $request, SearchService $search, SeoService $seo): Response
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $validated = $request->validated();
        $query = trim((string) ($validated['q'] ?? ''));

        $results = $search->search([
            'q' => $query,
            'track' => $validated['track'] ?? null,
            'content_type' => $validated['content_type'] ?? null,
            'difficulty' => $validated['difficulty'] ?? null,
            'locale' => $locale,
        ]);

        return Inertia::render('public/search', [
            'query' => $query,
            'filters' => [
                'track' => (string) ($validated['track'] ?? ''),
                'content_type' => (string) ($validated['content_type'] ?? ''),
                'difficulty' => (string) ($validated['difficulty'] ?? ''),
            ],
            'results' => $results,
            'filterOptions' => [
                'tracks' => collect(Track::cases())->map(fn (Track $t): array => [
                    'value' => $t->value,
                    'label' => $t->labelFor($locale),
                ])->all(),
                'contentTypes' => collect([
                    ContentType::StartHere,
                    ContentType::Guide,
                    ContentType::ProjectTutorial,
                    ContentType::Comparison,
                    ContentType::CheatSheet,
                    ContentType::CliReference,
                    ContentType::QuickTip,
                ])->map(fn (ContentType $c): array => [
                    'value' => $c->value,
                    'label' => $c->labelFor($locale),
                ])->all(),
                'difficulties' => collect(Difficulty::cases())->map(fn (Difficulty $d): array => [
                    'value' => $d->value,
                    'label' => $d->labelFor($locale),
                ])->all(),
            ],
            'seo' => $seo->forSearch($query, $locale)->toArray(),
        ]);
    }

    public function suggest(SearchRequest $request, SearchService $search): JsonResponse
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $validated = $request->validated();
        $query = trim((string) ($validated['q'] ?? ''));

        if ($query === '') {
            return response()->json(['results' => []]);
        }

        return response()->json([
            'results' => $search->suggestions($query, $locale, 8),
        ]);
    }
}
