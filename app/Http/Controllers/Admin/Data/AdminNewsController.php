<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin\Data;

use App\Enums\Data\NewsStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreNewsItemRequest;
use App\Http\Requests\Admin\UpdateNewsItemRequest;
use App\Models\NewsItem;
use Carbon\CarbonImmutable;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class AdminNewsController extends Controller
{
    public function index(Request $request): InertiaResponse
    {
        $statusFilter = $request->query('status');
        $query = NewsItem::query()->orderByDesc('published_at')->orderByDesc('id');

        if (is_string($statusFilter) && NewsStatus::tryFrom($statusFilter) !== null) {
            $query->where('status', $statusFilter);
        } else {
            $statusFilter = null;
        }

        $items = $query->paginate(25)->withQueryString();

        return Inertia::render('admin/data/news', [
            'statusFilter' => $statusFilter,
            'items' => $items->through(fn (NewsItem $item) => [
                'id' => $item->id,
                'slug' => $item->slug,
                'kind' => $item->kind->value,
                'tracks' => $item->tracks ?? [],
                'published_at' => $item->published_at->format('Y-m-d\TH:i'),
                'source_name' => $item->source_name,
                'source_url' => $item->source_url,
                'title_bn' => $item->title_bn,
                'title_en' => $item->title_en,
                'summary_bn' => $item->summary_bn,
                'summary_en' => $item->summary_en,
                'tags' => $item->tags ?? [],
                'status' => $item->status->value,
                'http_status' => $item->http_status,
            ]),
        ]);
    }

    public function store(StoreNewsItemRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $slug = is_string($data['slug'] ?? null) && trim($data['slug']) !== ''
            ? Str::slug($data['slug'])
            : Str::slug($data['title_en']);

        if (NewsItem::query()->where('slug', $slug)->exists()) {
            $slug .= '-'.substr(sha1((string) $data['source_url']), 0, 5);
        }

        NewsItem::query()->create([
            ...$data,
            'slug' => $slug,
            'published_at' => CarbonImmutable::parse((string) $data['published_at'])->utc(),
            'tags' => array_values($data['tags'] ?? []),
            'is_official_source' => true,
        ]);

        return back()->with('success', 'News item created.');
    }

    public function update(UpdateNewsItemRequest $request, NewsItem $newsItem): RedirectResponse
    {
        $data = $request->validated();
        $newsItem->update([
            ...$data,
            'published_at' => CarbonImmutable::parse((string) $data['published_at'])->utc(),
            'tags' => array_values($data['tags'] ?? []),
        ]);

        return back()->with('success', 'News item updated.');
    }

    public function togglePublish(NewsItem $newsItem): RedirectResponse
    {
        $nextStatus = $newsItem->status === NewsStatus::Published
            ? NewsStatus::Draft
            : NewsStatus::Published;

        $newsItem->update(['status' => $nextStatus]);

        return back()->with('success', 'News status updated.');
    }

    public function destroy(NewsItem $newsItem): RedirectResponse
    {
        $newsItem->delete();

        return back()->with('success', 'News item deleted.');
    }
}
