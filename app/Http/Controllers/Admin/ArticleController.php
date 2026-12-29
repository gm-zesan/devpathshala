<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Actions\Kb\InvalidateKbCache;
use App\Actions\Kb\TriggerSyncFromAdmin;
use App\Actions\Kb\UpdateArticleMetadata;
use App\Actions\Kb\UpdateSearchIndex;
use App\Enums\ArticleStatus;
use App\Enums\ContentType;
use App\Enums\Difficulty;
use App\Enums\Track;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ArticleBulkActionRequest;
use App\Http\Requests\Admin\ArticleFilterRequest;
use App\Http\Requests\Admin\StoreGuideRequest;
use App\Http\Requests\Admin\UpdateArticleRequest;
use App\Http\Requests\Admin\UpdateArticleStatusRequest;
use App\Models\Article;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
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
        $locale = (string) ($validated['locale'] ?? '');
        $q = trim((string) ($validated['q'] ?? ''));
        $sort = (string) ($validated['sort'] ?? 'sort_order');
        $dir = (string) ($validated['dir'] ?? 'asc');

        $query = Article::query();

        match ($sort) {
            'title' => $query->orderByRaw("CASE WHEN locale = 'en' AND title_en <> '' THEN title_en ELSE title_bn END {$dir}")->orderBy('id'),
            'status' => $query->orderByRaw("COALESCE(admin_status_override, status) {$dir}")->orderBy('id'),
            'verified_at' => $query->orderBy('verified_at', $dir)->orderBy('id'),
            default => $query->orderBy('sort_order', $dir)->orderBy('id'),
        };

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
        if ($locale !== '') {
            $query->where('locale', $locale);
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
            'locale',
            'slug',
            'track',
            'content_type',
            'category',
            'difficulty',
            'status',
            'admin_status_override',
            'title_bn',
            'title_en',
            'framework_version',
            'verified_at',
            'content_updated_at',
            'is_listed',
        ])->onEachSide(1)->withQueryString()->through(fn (Article $article): array => [
            'id' => $article->id,
            'locale' => $article->locale,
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
            'title' => $article->locale === 'en' ? ($article->title_en ?: $article->title_bn) : $article->title_bn,
            'title_bn' => $article->title_bn,
            'title_en' => $article->title_en,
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
                'locale' => $locale,
                'q' => $q,
                'sort' => $sort,
                'dir' => $dir,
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
            ->with('success', 'Status override updated.');
    }

    public function bulk(
        ArticleBulkActionRequest $request,
        UpdateSearchIndex $searchIndex,
        InvalidateKbCache $cacheInvalidator,
    ): RedirectResponse {
        $validated = $request->validated();
        $ids = array_map('intval', $validated['ids']);
        $action = (string) $validated['action'];

        DB::transaction(function () use ($ids, $action, $searchIndex): void {
            $articles = Article::query()->whereIn('id', $ids)->get();

            foreach ($articles as $article) {
                match ($action) {
                    'verify' => $article->update(['admin_status_override' => ArticleStatus::Verified->value]),
                    'draft' => $article->update(['admin_status_override' => ArticleStatus::Draft->value]),
                    'clear_override' => $article->update(['admin_status_override' => null]),
                    'list' => $article->update(['is_listed' => true]),
                    'unlist' => $article->update(['is_listed' => false]),
                };

                $fresh = $article->fresh();
                if ($fresh !== null) {
                    $searchIndex->upsertArticle($fresh);
                }
            }
        });

        $cacheInvalidator->execute();

        return redirect()
            ->back()
            ->with('success', count($ids).' items updated.');
    }

    public function saveMarkdown(
        Request $request,
        Article $article,
        TriggerSyncFromAdmin $triggerSync,
    ): RedirectResponse {
        Gate::authorize('update', $article);

        $validated = $request->validate([
            'markdown' => ['required', 'string'],
        ]);

        $relativePath = ltrim($article->source_path, '/');
        if (! str_starts_with($relativePath, 'kb/') || str_contains($relativePath, '..')) {
            return redirect()
                ->back()
                ->with('error', 'Invalid source path for this article.');
        }

        $absolutePath = base_path($relativePath);
        if (! File::exists($absolutePath)) {
            return redirect()
                ->back()
                ->with('error', 'Source Markdown file does not exist on disk.');
        }

        $rawFile = File::get($absolutePath);
        $newBody = rtrim((string) $validated['markdown'])."\n";

        if (preg_match('/\A---\r?\n.*?\r?\n---\r?\n/s', $rawFile, $matches) === 1) {
            $updatedFile = $matches[0]."\n".ltrim($newBody);
        } else {
            $updatedFile = $newBody;
        }

        File::put($absolutePath, $updatedFile);

        $admin = $request->user();
        if ($admin !== null) {
            $triggerSync->execute($admin, force: false, strict: true);
        }

        return redirect()
            ->back()
            ->with('success', 'Markdown saved and synced.');
    }

    public function create(): Response
    {
        Gate::authorize('create', Article::class);

        $categories = Article::query()
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->filter(fn (?string $c): bool => $c !== null && $c !== '')
            ->values()
            ->all();

        return Inertia::render('admin/articles/create', [
            'options' => [
                'tracks' => collect(Track::cases())->map(fn (Track $t): array => ['value' => $t->value, 'label' => $t->labelEn()])->all(),
                'contentTypes' => collect(ContentType::cases())->map(fn (ContentType $c): array => ['value' => $c->value, 'label' => $c->labelEn()])->all(),
                'difficulties' => collect(Difficulty::cases())->map(fn (Difficulty $d): array => ['value' => $d->value, 'label' => $d->labelEn()])->all(),
                'categories' => $categories,
            ],
        ]);
    }

    public function store(
        StoreGuideRequest $request,
        TriggerSyncFromAdmin $triggerSync,
    ): RedirectResponse {
        $validated = $request->validated();
        $locale = (string) $validated['locale'];
        $contentType = (string) $validated['content_type'];
        $slug = (string) $validated['slug'];

        $relativePath = "kb/{$locale}/{$contentType}/{$slug}.md";
        $absolutePath = base_path($relativePath);

        if (File::exists($absolutePath)) {
            return redirect()
                ->back()
                ->withErrors(['slug' => "File already exists at {$relativePath}."]);
        }

        File::ensureDirectoryExists(dirname($absolutePath));

        $today = now('Asia/Dhaka')->toDateString();
        $version = trim((string) ($validated['framework_version'] ?? '')) ?: '1.0';
        $titleBn = str_replace('"', '\\"', (string) $validated['title_bn']);
        $titleEn = str_replace('"', '\\"', (string) $validated['title_en']);
        $summaryBn = str_replace('"', '\\"', (string) $validated['summary_bn']);

        $frontmatter = implode("\n", [
            '---',
            "slug: \"{$slug}\"",
            "locale: \"{$locale}\"",
            "translation_key: \"{$slug}\"",
            "track: \"{$validated['track']}\"",
            "content_type: \"{$contentType}\"",
            "category: \"{$validated['category']}\"",
            "difficulty: \"{$validated['difficulty']}\"",
            'status: "draft"',
            "title_bn: \"{$titleBn}\"",
            "title_en: \"{$titleEn}\"",
            "summary_bn: \"{$summaryBn}\"",
            "framework_version: \"{$version}\"",
            "verified_at: \"{$today}\"",
            "updated_at: \"{$today}\"",
            'read_time_min: 5',
            'sort_order: 99',
            'is_listed: true',
            'sources:',
            '  - label: "Official Documentation"',
            '    url: "https://laravel.com/docs"',
            '    kind: "official"',
            '---',
            '',
        ]);

        File::put($absolutePath, $frontmatter.rtrim((string) $validated['markdown_body'])."\n");

        $admin = $request->user();
        if ($admin !== null) {
            $triggerSync->execute($admin, force: false, strict: true);
        }

        $article = Article::query()
            ->where('locale', $locale)
            ->where('slug', $slug)
            ->first();

        if ($article !== null) {
            return redirect()
                ->route('admin.articles.edit', $article)
                ->with('success', "Created {$relativePath} and synced to database.");
        }

        return redirect()
            ->route('admin.articles.index')
            ->with('success', "Created {$relativePath}.");
    }
}
