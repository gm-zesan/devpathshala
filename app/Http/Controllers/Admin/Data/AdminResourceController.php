<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin\Data;

use App\Enums\Data\ResourceCategory;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreResourceRequest;
use App\Http\Requests\Admin\UpdateResourceRequest;
use App\Models\Resource;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class AdminResourceController extends Controller
{
    public function index(Request $request): InertiaResponse
    {
        $categoryFilter = $request->query('category');
        $query = Resource::query()->orderBy('sort_order')->orderBy('id');

        if (is_string($categoryFilter) && ResourceCategory::tryFrom($categoryFilter) !== null) {
            $query->where('category', $categoryFilter);
        } else {
            $categoryFilter = null;
        }

        $resources = $query->get()->map(fn (Resource $r) => [
            'id' => $r->id,
            'slug' => $r->slug,
            'category' => $r->category->value,
            'tracks' => $r->tracks ?? [],
            'url' => $r->url,
            'title_bn' => $r->title_bn,
            'title_en' => $r->title_en,
            'description_bn' => $r->description_bn,
            'description_en' => $r->description_en,
            'is_official' => $r->is_official,
            'is_featured' => $r->is_featured,
            'sort_order' => $r->sort_order,
            'is_published' => $r->is_published,
            'http_status' => $r->http_status,
            'link_checked_at' => $r->link_checked_at?->utc()->toIso8601String(),
        ])->all();

        return Inertia::render('admin/data/resources', [
            'categoryFilter' => $categoryFilter,
            'categories' => [
                ResourceCategory::Documentation->value,
                ResourceCategory::Packages->value,
                ResourceCategory::Video->value,
            ],
            'resources' => $resources,
        ]);
    }

    public function store(StoreResourceRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $slug = is_string($data['slug'] ?? null) && trim($data['slug']) !== ''
            ? Str::slug($data['slug'])
            : Str::slug($data['title_en']);

        if (Resource::query()->where('slug', $slug)->exists()) {
            $slug .= '-'.substr(sha1((string) $data['url']), 0, 5);
        }

        Resource::query()->create([
            ...$data,
            'slug' => $slug,
            'sort_order' => (int) ($data['sort_order'] ?? (Resource::query()->max('sort_order') + 1)),
            'is_official' => (bool) ($data['is_official'] ?? true),
            'is_featured' => (bool) ($data['is_featured'] ?? false),
            'is_published' => (bool) ($data['is_published'] ?? true),
            'source_url' => $data['url'],
        ]);

        return back()->with('success', 'Resource created.');
    }

    public function update(UpdateResourceRequest $request, Resource $resource): RedirectResponse
    {
        $data = $request->validated();
        $resource->update([
            ...$data,
            'sort_order' => (int) ($data['sort_order'] ?? $resource->sort_order),
            'is_official' => (bool) ($data['is_official'] ?? false),
            'is_featured' => (bool) ($data['is_featured'] ?? false),
            'is_published' => (bool) ($data['is_published'] ?? false),
        ]);

        return back()->with('success', 'Resource updated.');
    }

    public function togglePublish(Resource $resource): RedirectResponse
    {
        $resource->update(['is_published' => ! $resource->is_published]);

        return back()->with('success', 'Resource visibility updated.');
    }

    public function destroy(Resource $resource): RedirectResponse
    {
        $resource->delete();

        return back()->with('success', 'Resource deleted.');
    }
}
