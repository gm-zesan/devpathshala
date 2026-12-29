<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Enums\ArticleStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ArticleFilterRequest;
use App\Models\Article;
use Inertia\Inertia;
use Inertia\Response;

class QuickTipController extends Controller
{
    public function __invoke(ArticleFilterRequest $request): Response
    {
        $validated = $request->validated();
        $status = (string) ($validated['status'] ?? '');
        $category = (string) ($validated['category'] ?? '');
        $locale = (string) ($validated['locale'] ?? '');
        $q = trim((string) ($validated['q'] ?? ''));

        $query = Article::query()
            ->quickTips()
            ->orderBy('sort_order')
            ->orderBy('id');

        if ($status !== '') {
            $query->whereRaw('COALESCE(admin_status_override, status) = ?', [$status]);
        }
        if ($category !== '') {
            $query->where('category', $category);
        }
        if ($locale !== '') {
            $query->where('locale', $locale);
        }
        if ($q !== '') {
            $like = "%{$q}%";
            $query->where(function ($sub) use ($like): void {
                $sub->where('title_bn', 'like', $like)
                    ->orWhere('slug', 'like', $like)
                    ->orWhere('category', 'like', $like);
            });
        }

        $tips = $query->paginate(15, [
            'id',
            'locale',
            'slug',
            'category',
            'difficulty',
            'status',
            'admin_status_override',
            'title_bn',
            'title_en',
            'framework_version',
            'verified_at',
            'sort_order',
            'is_listed',
        ])->onEachSide(1)->withQueryString()->through(fn (Article $tip): array => [
            'id' => $tip->id,
            'locale' => $tip->locale,
            'slug' => $tip->slug,
            'category' => $tip->category,
            'difficulty_bn' => $tip->difficulty->labelBn(),
            'effective_status' => $tip->effectiveStatus()->value,
            'effective_status_bn' => $tip->effectiveStatus()->labelBn(),
            'title' => $tip->locale === 'en' ? ($tip->title_en ?: $tip->title_bn) : $tip->title_bn,
            'title_bn' => $tip->title_bn,
            'title_en' => $tip->title_en,
            'framework_version' => $tip->framework_version,
            'verified_at' => $tip->verified_at?->toDateString(),
            'sort_order' => $tip->sort_order,
            'is_listed' => $tip->is_listed,
        ]);

        $categories = Article::query()
            ->quickTips()
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->filter(fn (?string $cat): bool => $cat !== null && $cat !== '')
            ->values()
            ->all();

        return Inertia::render('admin/quick-tips/index', [
            'tips' => $tips,
            'categories' => $categories,
            'filters' => [
                'status' => $status,
                'category' => $category,
                'locale' => $locale,
                'q' => $q,
            ],
            'statuses' => collect(ArticleStatus::cases())->map(fn (ArticleStatus $s): array => [
                'value' => $s->value,
                'label' => $s->labelBn(),
            ])->all(),
        ]);
    }
}
