<?php

declare(strict_types=1);

namespace App\Http\Controllers\Data;

use App\Enums\Data\ResourceCategory;
use App\Http\Controllers\Controller;
use App\Models\Resource;
use App\Services\Data\DataSeoService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class ResourceController extends Controller
{
    public function __invoke(Request $request, DataSeoService $seoService): InertiaResponse
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $trackParam = (string) $request->query('track', 'all');
        $track = in_array($trackParam, ['all', 'laravel-rust', 'laravel-go', 'shared'], true)
            ? $trackParam
            : 'all';

        $query = Resource::query()
            ->published()
            ->orderBy('sort_order')
            ->orderBy('id');

        if ($track !== 'all') {
            $query->whereJsonContains('tracks', $track);
        }

        $resources = $query->get();

        $grouped = [];
        $allItemsForSeo = [];
        foreach (ResourceCategory::cases() as $category) {
            $matching = $resources->where('category', $category)->values();
            if ($matching->isEmpty()) {
                continue;
            }

            $items = $matching->map(function (Resource $resource) use ($locale, &$allItemsForSeo): array {
                $title = $locale === 'en' ? $resource->title_en : $resource->title_bn;
                $host = parse_url($resource->url, PHP_URL_HOST);
                $domain = is_string($host) ? preg_replace('/^www\./', '', $host) : '';

                $mapped = [
                    'slug' => $resource->slug,
                    'category' => $resource->category->value,
                    'tracks' => array_values($resource->tracks ?? []),
                    'url' => $resource->url,
                    'domain' => (string) $domain,
                    'title' => $title,
                    'description' => $locale === 'en' ? $resource->description_en : $resource->description_bn,
                    'isOfficial' => $resource->is_official,
                    'isFeatured' => $resource->is_featured,
                ];

                $allItemsForSeo[] = ['title' => $title, 'url' => $resource->url];

                return $mapped;
            })->all();

            $grouped[] = [
                'category' => $category->value,
                'label' => $category->label($locale),
                'items' => $items,
            ];
        }

        return Inertia::render('data/resources', [
            'locale' => $locale,
            'seo' => $seoService->forResources($locale, $allItemsForSeo)->toArray(),
            'track' => $track,
            'groups' => $grouped,
        ]);
    }
}
