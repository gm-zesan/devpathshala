<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Actions\Kb\UpdateArticleMetadata;
use App\Enums\ArticleStatus;
use App\Enums\ContentType;
use App\Enums\Difficulty;
use App\Enums\Track;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ArticleFilterRequest;
use App\Http\Requests\Admin\UpdateArticleRequest;
use App\Http\Requests\Admin\UpdateArticleStatusRequest;
use App\Models\Article;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ArticleController extends Controller
{
    public function index(ArticleFilterRequest $request): Response
    {
        Gate::authorize('viewAny', Article::class);

        $validated = $request->validated();
        $track = (string) ($validated['track'] ?? '');
        $contentType = (string) ($validated['content_type'] ?? '');
        $status = (string) ($validated['status'] ?? '');
        $difficulty = (string) ($validated['difficulty'] ?? '');
        $q = trim((string) ($validated['q'] ?? ''));

        $query = Article::query()
            ->orderBy('sort_order')
            ->orderBy('id');

        if ($track !== '') {
            $query->where('track', $track);
        }
        if ($contentType !== '') {
            $query->where('content_type', $contentType);
        }
        if ($status !== '') {
            $query->whereRaw('COALESCE(admin_status_override, status) = ?', [$status]);
        }
        if ($difficulty !== '') {
            $query->where('difficulty', $difficulty);
        }
        if ($q !== '') {
            $like = "%{$q}%";
            $query->where(function ($sub) use ($like): void {
                $sub->where('title_bn', 'like', $like)
                    ->orWhere('title_en', 'like', $like)
                    ->orWhere('slug', 'like', $like);
            });
        }

        $articles = $query->paginate(15, [
            'id',
            'slug',
            'track',
            'content_type',
            'category',
            'difficulty',
            'status',
            'admin_status_override',
            'title_bn',
            'framework_version',
            'verified_at',
            'content_updated_at',
            'is_listed',
        ])->withQueryString()->through(fn (Article $article): array => [
            'id' => $article->id,
            'slug' => $article->slug,
            'track' => $article->track->value,
            'track_bn' => $article->track->labelBn(),
            'content_type' => $article->content_type->value,
            'content_type_bn' => $article->content_type->labelBn(),
            'category' => $article->category,
            'difficulty' => $article->difficulty->value,
            'difficulty_bn' => $article->difficulty->labelBn(),
            'frontmatter_status' => $article->status->value,
            'admin_status_override' => $article->admin_status_override?->value,
            'effective_status' => $article->effectiveStatus()->value,
            'effective_status_bn' => $article->effectiveStatus()->labelBn(),
            'title_bn' => $article->title_bn,
            'framework_version' => $article->framework_version,
            'verified_at' => $article->verified_at?->toDateString(),
            'updated_at' => $article->content_updated_at?->toDateString(),
            'is_listed' => $article->is_listed,
            'public_url' => $article->publicUrl(),
        ]);

        return Inertia::render('admin/articles/index', [
            'articles' => $articles,
            'filters' => [
                'track' => $track,
                'content_type' => $contentType,
                'status' => $status,
                'difficulty' => $difficulty,
                'q' => $q,
            ],
            'options' => [
                'tracks' => collect(Track::cases())->map(fn (Track $t): array => ['value' => $t->value, 'label' => $t->labelBn()])->all(),
                'contentTypes' => collect(ContentType::cases())->map(fn (ContentType $c): array => ['value' => $c->value, 'label' => $c->labelBn()])->all(),
                'statuses' => collect(ArticleStatus::cases())->map(fn (ArticleStatus $s): array => ['value' => $s->value, 'label' => $s->labelBn()])->all(),
                'difficulties' => collect(Difficulty::cases())->map(fn (Difficulty $d): array => ['value' => $d->value, 'label' => $d->labelBn()])->all(),
            ],
        ]);
    }

    public function show(Article $article): Response
    {
        Gate::authorize('view', $article);

        $article->load(['sources', 'tags']);

        return Inertia::render('admin/articles/show', [
            'article' => [
                'id' => $article->id,
                'slug' => $article->slug,
                'source_path' => $article->source_path,
                'track' => $article->track->value,
                'track_bn' => $article->track->labelBn(),
                'content_type' => $article->content_type->value,
                'content_type_bn' => $article->content_type->labelBn(),
                'category' => $article->category,
                'difficulty' => $article->difficulty->value,
                'difficulty_bn' => $article->difficulty->labelBn(),
                'frontmatter_status' => $article->status->value,
                'frontmatter_status_bn' => $article->status->labelBn(),
                'admin_status_override' => $article->admin_status_override?->value,
                'effective_status' => $article->effectiveStatus()->value,
                'effective_status_bn' => $article->effectiveStatus()->labelBn(),
                'title_bn' => $article->title_bn,
                'title_en' => $article->title_en,
                'summary_bn' => $article->summary_bn,
                'framework_version' => $article->framework_version,
                'verified_at' => $article->verified_at?->toDateString(),
                'content_updated_at' => $article->content_updated_at?->toDateString(),
                'read_time_min' => $article->read_time_min,
                'computed_read_time_min' => $article->computed_read_time_min,
                'sort_order' => $article->sort_order,
                'is_listed' => $article->is_listed,
                'seo_title' => $article->seo_title,
                'seo_description' => $article->seo_description,
                'content_hash' => $article->content_hash,
                'synced_at' => $article->synced_at?->timezone('Asia/Dhaka')->format('Y-m-d H:i:s'),
                'frontmatter' => $article->frontmatter,
                'html' => $article->html,
                'public_url' => $article->publicUrl(),
                'is_public' => $article->isPublic(),
                'sources' => $article->sources->map(fn ($s): array => [
                    'label' => $s->label,
                    'url' => $s->url,
                    'kind' => $s->kind,
                ])->values()->all(),
                'tags' => $article->tags->pluck('name')->values()->all(),
            ],
        ]);
    }

    public function edit(Article $article): Response
    {
        Gate::authorize('update', $article);

        return Inertia::render('admin/articles/edit', [
            'article' => [
                'id' => $article->id,
                'slug' => $article->slug,
                'source_path' => $article->source_path,
                'title_bn' => $article->title_bn,
                'track_bn' => $article->track->labelBn(),
                'content_type_bn' => $article->content_type->labelBn(),
                'category' => $article->category,
                'difficulty_bn' => $article->difficulty->labelBn(),
                'framework_version' => $article->framework_version,
                'verified_at' => $article->verified_at?->toDateString(),
                'frontmatter_status' => $article->status->value,
                'frontmatter_status_bn' => $article->status->labelBn(),
                'admin_status_override' => ($article->admin_status_override !== null ? $article->admin_status_override->value : ''),
                'seo_title' => $article->seo_title ?? '',
                'seo_description' => $article->seo_description ?? '',
                'sort_order' => $article->sort_order,
                'is_listed' => $article->is_listed,
                'markdown_body' => $article->markdown_body,
                'html' => $article->html,
                'public_url' => $article->publicUrl(),
            ],
            'statuses' => collect(ArticleStatus::cases())->map(fn (ArticleStatus $s): array => [
                'value' => $s->value,
                'label' => $s->labelBn(),
            ])->all(),
        ]);
    }

    public function update(
        UpdateArticleRequest $request,
        Article $article,
        UpdateArticleMetadata $updater,
    ): RedirectResponse {
        Gate::authorize('update', $article);

        $validated = $request->validated();
        $updater->updateOverrides($article, [
            'seo_title' => $validated['seo_title'] ?? null,
            'seo_description' => $validated['seo_description'] ?? null,
            'sort_order' => (int) $validated['sort_order'],
            'is_listed' => (bool) $validated['is_listed'],
        ]);

        return redirect()
            ->route('admin.articles.show', $article)
            ->with('success', 'আর্টিকেলের ওভাররাইড সফলভাবে সংরক্ষণ করা হয়েছে।');
    }

    public function updateStatus(
        UpdateArticleStatusRequest $request,
        Article $article,
        UpdateArticleMetadata $updater,
    ): RedirectResponse {
        Gate::authorize('updateStatus', $article);

        $raw = $request->validated()['admin_status_override'] ?? null;
        $override = is_string($raw) && $raw !== '' ? ArticleStatus::from($raw) : null;

        $updater->updateStatus($article, $override);

        return redirect()
            ->back()
            ->with('success', 'স্ট্যাটাস ওভাররাইড আপডেট করা হয়েছে।');
    }
}
