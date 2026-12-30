<?php

declare(strict_types=1);

namespace App\Http\Controllers\Data;

use App\Enums\Data\NewsKind;
use App\Http\Controllers\Controller;
use App\Models\NewsItem;
use App\Services\Data\DataSeoService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class NewsController extends Controller
{
    public function __invoke(Request $request, DataSeoService $seoService): InertiaResponse
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $trackParam = $request->query('track');
        $track = is_string($trackParam) && in_array($trackParam, ['laravel-rust', 'laravel-go', 'shared'], true)
            ? $trackParam
            : null;

        $kindParam = $request->query('kind');
        $kind = is_string($kindParam) && NewsKind::tryFrom($kindParam) !== null ? $kindParam : null;

        $tagParam = $request->query('tag');
        $tag = is_string($tagParam) && trim($tagParam) !== '' ? trim($tagParam) : null;

        $query = NewsItem::query()->published()->orderByDesc('published_at')->orderByDesc('id');

        if ($kind !== null) {
            $query->where('kind', $kind);
        }

        if ($track !== null) {
            $query->whereJsonContains('tracks', $track);
        }

        if ($tag !== null) {
            $query->whereJsonContains('tags', $tag);
        }

        $paginator = $query->paginate(20)->withQueryString();

        $items = collect($paginator->items())->map(fn (NewsItem $item) => [
            'slug' => $item->slug,
            'kind' => $item->kind->value,
            'tracks' => array_values($item->tracks ?? []),
            'publishedAt' => $item->published_at->utc()->toIso8601String(),
            'sourceName' => $item->source_name,
            'sourceUrl' => $item->source_url,
            'title' => $locale === 'en' ? $item->title_en : $item->title_bn,
            'summary' => $locale === 'en' ? $item->summary_en : $item->summary_bn,
            'tags' => array_values($item->tags ?? []),
        ])->values()->all();

        $tagCounts = [];
        foreach (NewsItem::query()->published()->get(['tags']) as $row) {
            foreach (($row->tags ?? []) as $t) {
                $tagCounts[(string) $t] = ($tagCounts[(string) $t] ?? 0) + 1;
            }
        }
        arsort($tagCounts);
        $availableTags = [];
        foreach ($tagCounts as $tagName => $count) {
            $availableTags[] = ['tag' => (string) $tagName, 'count' => $count];
        }

        return Inertia::render('data/news', [
            'locale' => $locale,
            'seo' => $seoService->forNews($locale, $items)->toArray(),
            'items' => $items,
            'filters' => [
                'track' => $track,
                'kind' => $kind,
                'tag' => $tag,
            ],
            'pagination' => [
                'currentPage' => $paginator->currentPage(),
                'lastPage' => $paginator->lastPage(),
                'total' => $paginator->total(),
                'nextUrl' => $paginator->nextPageUrl(),
                'prevUrl' => $paginator->previousPageUrl(),
            ],
            'availableTags' => $availableTags,
        ]);
    }
}
