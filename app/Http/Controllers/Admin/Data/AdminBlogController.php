<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin\Data;

use App\Actions\Kb\RenderArticleHtml;
use App\Enums\Data\BlogEntryType;
use App\Enums\Data\NewsKind;
use App\Enums\Data\NewsStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\FetchExternalMetadataRequest;
use App\Http\Requests\Admin\StoreBlogPostRequest;
use App\Http\Requests\Admin\UpdateBlogPostRequest;
use App\Models\NewsItem;
use App\Services\Data\ExternalPostMetadataService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use InvalidArgumentException;
use RuntimeException;
use Symfony\Component\HtmlSanitizer\HtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;

class AdminBlogController extends Controller
{
    public function index(Request $request): InertiaResponse
    {
        $typeFilter = $request->query('type');
        $statusFilter = $request->query('status');
        $platformFilter = $request->query('platform');
        $search = is_string($request->query('q')) ? trim((string) $request->query('q')) : '';

        $query = NewsItem::query()->orderByDesc('published_at')->orderByDesc('id');

        if (is_string($typeFilter) && BlogEntryType::tryFrom($typeFilter) !== null) {
            $query->where('entry_type', $typeFilter);
        } else {
            $typeFilter = null;
        }

        if (is_string($statusFilter) && NewsStatus::tryFrom($statusFilter) !== null) {
            $query->where('status', $statusFilter);
        } else {
            $statusFilter = null;
        }

        if (is_string($platformFilter) && $platformFilter !== '') {
            $query->where('platform', $platformFilter);
        } else {
            $platformFilter = null;
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search): void {
                $q->where('title_en', 'like', "%{$search}%")
                    ->orWhere('title_bn', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%");
            });
        }

        $items = $query->paginate(25)->withQueryString();

        return Inertia::render('admin/data/blog', [
            'filters' => [
                'type' => $typeFilter,
                'status' => $statusFilter,
                'platform' => $platformFilter,
                'q' => $search,
            ],
            'items' => $items->through(fn (NewsItem $item) => [
                'id' => $item->id,
                'slug' => $item->slug,
                'entry_type' => $item->entry_type->value,
                'is_own' => $item->is_own,
                'platform' => $item->platform,
                'kind' => $item->kind->value,
                'tracks' => $item->tracks ?? [],
                'published_at' => $item->published_at->format('Y-m-d\TH:i'),
                'source_name' => $item->source_name,
                'source_url' => $item->source_url,
                'title_bn' => $item->title_bn,
                'title_en' => $item->title_en,
                'summary_bn' => $item->summary_bn,
                'summary_en' => $item->summary_en,
                'body_markdown_bn' => $item->body_markdown_bn ?? '',
                'body_markdown_en' => $item->body_markdown_en ?? '',
                'body_html_bn' => $item->body_html_bn ?? '',
                'body_html_en' => $item->body_html_en ?? '',
                'cover_url' => $item->resolvedCoverUrl(),
                'canonical_url' => $item->canonical_url,
                'seo_title_bn' => $item->seo_title_bn ?? '',
                'seo_title_en' => $item->seo_title_en ?? '',
                'seo_description_bn' => $item->seo_description_bn ?? '',
                'seo_description_en' => $item->seo_description_en ?? '',
                'reading_time_min' => $item->reading_time_min,
                'tags' => $item->tags ?? [],
                'status' => $item->status->value,
            ]),
        ]);
    }

    public function create(Request $request): InertiaResponse
    {
        $typeParam = (string) $request->query('type', 'post');
        $entryType = in_array($typeParam, ['post', 'external', 'news'], true) ? $typeParam : 'post';

        return Inertia::render('admin/data/blog-form', [
            'mode' => 'create',
            'initialEntryType' => $entryType,
            'item' => null,
        ]);
    }

    public function edit(NewsItem $newsItem): InertiaResponse
    {
        return Inertia::render('admin/data/blog-form', [
            'mode' => 'edit',
            'initialEntryType' => $newsItem->entry_type->value,
            'item' => [
                'id' => $newsItem->id,
                'slug' => $newsItem->slug,
                'entry_type' => $newsItem->entry_type->value,
                'platform' => $newsItem->platform ?? 'medium',
                'kind' => $newsItem->kind->value,
                'tracks' => $newsItem->tracks ?? ['laravel-rust'],
                'published_at' => $newsItem->published_at->format('Y-m-d\TH:i'),
                'source_name' => $newsItem->source_name,
                'source_url' => $newsItem->source_url ?? '',
                'title_bn' => $newsItem->title_bn,
                'title_en' => $newsItem->title_en,
                'summary_bn' => $newsItem->summary_bn,
                'summary_en' => $newsItem->summary_en,
                'body_markdown_bn' => $newsItem->body_markdown_bn ?? '',
                'body_markdown_en' => $newsItem->body_markdown_en ?? '',
                'body_html_bn' => $newsItem->body_html_bn ?? '',
                'body_html_en' => $newsItem->body_html_en ?? '',
                'cover_url' => $newsItem->resolvedCoverUrl(),
                'canonical_url' => $newsItem->canonical_url ?? '',
                'seo_title_bn' => $newsItem->seo_title_bn ?? '',
                'seo_title_en' => $newsItem->seo_title_en ?? '',
                'seo_description_bn' => $newsItem->seo_description_bn ?? '',
                'seo_description_en' => $newsItem->seo_description_en ?? '',
                'tags' => $newsItem->tags ?? [],
                'status' => $newsItem->status->value,
            ],
        ]);
    }

    public function uploadImage(Request $request): JsonResponse
    {
        $request->validate([
            'upload' => ['required', 'image', 'mimes:jpg,jpeg,png,webp,gif', 'max:2048'],
        ]);

        $path = $request->file('upload')->store('blog-inline', 'public');

        return response()->json([
            'url' => '/storage/'.ltrim($path, '/'),
        ]);
    }

    public function store(StoreBlogPostRequest $request, RenderArticleHtml $renderer): RedirectResponse
    {
        $data = $request->validated();
        $entryType = BlogEntryType::from((string) $data['entry_type']);

        $slug = is_string($data['slug'] ?? null) && trim($data['slug']) !== ''
            ? Str::slug($data['slug'])
            : Str::slug((string) $data['title_en']);
        if ($slug === '') {
            $slug = 'post-'.Str::lower(Str::random(8));
        }

        $coverPath = null;
        if ($request->hasFile('cover_image')) {
            $coverPath = $request->file('cover_image')->store('blog-covers', 'public');
        }

        $rendered = $this->renderBodies(
            $renderer,
            $data['body_markdown_bn'] ?? null,
            $data['body_markdown_en'] ?? null,
            $data['body_html_bn'] ?? null,
            $data['body_html_en'] ?? null,
            $entryType === BlogEntryType::Post,
        );

        NewsItem::query()->create([
            'slug' => $slug,
            'entry_type' => $entryType,
            'is_own' => $entryType !== BlogEntryType::News,
            'platform' => $entryType === BlogEntryType::External ? ($data['platform'] ?? 'other') : null,
            'kind' => NewsKind::tryFrom((string) ($data['kind'] ?? 'article')) ?? NewsKind::Article,
            'tracks' => array_values($data['tracks']),
            'published_at' => CarbonImmutable::parse((string) $data['published_at'])->utc(),
            'source_name' => (string) (($data['source_name'] ?? null) ?: ($entryType === BlogEntryType::Post ? 'DevPathshala' : ($data['platform'] ?? 'External'))),
            'source_url' => $data['source_url'] ?? null,
            'title_bn' => (string) $data['title_bn'],
            'title_en' => (string) $data['title_en'],
            'summary_bn' => (string) $data['summary_bn'],
            'summary_en' => (string) $data['summary_en'],
            'body_markdown_bn' => $data['body_markdown_bn'] ?? null,
            'body_markdown_en' => $data['body_markdown_en'] ?? null,
            'body_html_bn' => $rendered['html_bn'],
            'body_html_en' => $rendered['html_en'],
            'toc_bn' => $rendered['toc_bn'],
            'toc_en' => $rendered['toc_en'],
            'cover_image_path' => $coverPath,
            'cover_image_url' => $data['cover_image_url'] ?? null,
            'reading_time_min' => $rendered['reading_time_min'],
            'author_user_id' => $request->user()?->id,
            'seo_title_bn' => $data['seo_title_bn'] ?? null,
            'seo_title_en' => $data['seo_title_en'] ?? null,
            'seo_description_bn' => $data['seo_description_bn'] ?? null,
            'seo_description_en' => $data['seo_description_en'] ?? null,
            'canonical_url' => $data['canonical_url'] ?? null,
            'tags' => array_values($data['tags'] ?? []),
            'status' => NewsStatus::from((string) $data['status']),
            'is_official_source' => $entryType === BlogEntryType::News,
        ]);

        return redirect()->route('admin.data.blog.index')->with('success', 'Blog entry created.');
    }

    public function update(UpdateBlogPostRequest $request, NewsItem $newsItem, RenderArticleHtml $renderer): RedirectResponse
    {
        $data = $request->validated();
        $entryType = BlogEntryType::from((string) $data['entry_type']);

        $coverPath = $newsItem->cover_image_path;
        if ($request->hasFile('cover_image')) {
            if (is_string($coverPath) && $coverPath !== '') {
                Storage::disk('public')->delete($coverPath);
            }
            $coverPath = $request->file('cover_image')->store('blog-covers', 'public');
        }

        $rendered = $this->renderBodies(
            $renderer,
            $data['body_markdown_bn'] ?? null,
            $data['body_markdown_en'] ?? null,
            $data['body_html_bn'] ?? null,
            $data['body_html_en'] ?? null,
            $entryType === BlogEntryType::Post,
        );

        $newsItem->update([
            'slug' => (string) $data['slug'],
            'entry_type' => $entryType,
            'is_own' => $entryType !== BlogEntryType::News,
            'platform' => $entryType === BlogEntryType::External ? ($data['platform'] ?? 'other') : null,
            'kind' => NewsKind::tryFrom((string) ($data['kind'] ?? $newsItem->kind->value)) ?? $newsItem->kind,
            'tracks' => array_values($data['tracks']),
            'published_at' => CarbonImmutable::parse((string) $data['published_at'])->utc(),
            'source_name' => (string) (($data['source_name'] ?? null) ?: $newsItem->source_name),
            'source_url' => $data['source_url'] ?? null,
            'title_bn' => (string) $data['title_bn'],
            'title_en' => (string) $data['title_en'],
            'summary_bn' => (string) $data['summary_bn'],
            'summary_en' => (string) $data['summary_en'],
            'body_markdown_bn' => $data['body_markdown_bn'] ?? null,
            'body_markdown_en' => $data['body_markdown_en'] ?? null,
            'body_html_bn' => $rendered['html_bn'],
            'body_html_en' => $rendered['html_en'],
            'toc_bn' => $rendered['toc_bn'],
            'toc_en' => $rendered['toc_en'],
            'cover_image_path' => $coverPath,
            'cover_image_url' => $data['cover_image_url'] ?? $newsItem->cover_image_url,
            'reading_time_min' => $rendered['reading_time_min'],
            'author_user_id' => $newsItem->author_user_id ?? $request->user()?->id,
            'seo_title_bn' => $data['seo_title_bn'] ?? null,
            'seo_title_en' => $data['seo_title_en'] ?? null,
            'seo_description_bn' => $data['seo_description_bn'] ?? null,
            'seo_description_en' => $data['seo_description_en'] ?? null,
            'canonical_url' => $data['canonical_url'] ?? null,
            'tags' => array_values($data['tags'] ?? []),
            'status' => NewsStatus::from((string) $data['status']),
        ]);

        return redirect()->route('admin.data.blog.index')->with('success', 'Blog entry updated.');
    }

    public function convertToPost(Request $request, NewsItem $newsItem, RenderArticleHtml $renderer): RedirectResponse
    {
        $validated = $request->validate([
            'body_markdown_bn' => ['nullable', 'string', 'max:100000'],
            'body_markdown_en' => ['nullable', 'string', 'max:100000'],
        ]);

        $bn = trim((string) ($validated['body_markdown_bn'] ?? ''));
        $en = trim((string) ($validated['body_markdown_en'] ?? ''));
        if ($bn === '' && $en === '') {
            return back()->withErrors(['body_markdown_en' => 'Paste at least one language body to convert to a native post.']);
        }

        $rendered = $this->renderBodies($renderer, $bn ?: null, $en ?: null, null, null, true);

        $newsItem->update([
            'entry_type' => BlogEntryType::Post,
            'is_own' => true,
            'canonical_url' => $newsItem->canonical_url ?: $newsItem->source_url,
            'body_markdown_bn' => $bn ?: null,
            'body_markdown_en' => $en ?: null,
            'body_html_bn' => $rendered['html_bn'],
            'body_html_en' => $rendered['html_en'],
            'toc_bn' => $rendered['toc_bn'],
            'toc_en' => $rendered['toc_en'],
            'reading_time_min' => $rendered['reading_time_min'],
            'author_user_id' => $newsItem->author_user_id ?? $request->user()?->id,
        ]);

        return back()->with('success', 'Converted to native post with canonical_url preserved.');
    }

    public function togglePublish(NewsItem $newsItem): RedirectResponse
    {
        $nextStatus = $newsItem->status === NewsStatus::Published
            ? NewsStatus::Draft
            : NewsStatus::Published;

        $newsItem->update(['status' => $nextStatus]);

        return back()->with('success', 'Entry status updated.');
    }

    public function bulk(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer', 'exists:news_items,id'],
            'action' => ['required', 'in:publish,unpublish'],
        ]);

        $status = $validated['action'] === 'publish' ? NewsStatus::Published : NewsStatus::Draft;
        NewsItem::query()->whereIn('id', $validated['ids'])->update(['status' => $status->value]);

        return back()->with('success', 'Bulk action applied.');
    }

    public function fetchMetadata(
        FetchExternalMetadataRequest $request,
        ExternalPostMetadataService $metadataService,
    ): JsonResponse {
        try {
            $meta = $metadataService->extract((string) $request->validated('url'));

            return response()->json($meta);
        } catch (InvalidArgumentException|RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function destroy(NewsItem $newsItem): RedirectResponse
    {
        if (is_string($newsItem->cover_image_path) && $newsItem->cover_image_path !== '') {
            Storage::disk('public')->delete($newsItem->cover_image_path);
        }

        $newsItem->delete();

        return back()->with('success', 'Entry deleted.');
    }

    /**
     * @return array{html_bn: ?string, html_en: ?string, toc_bn: ?array<int, mixed>, toc_en: ?array<int, mixed>, reading_time_min: ?int}
     */
    private function renderBodies(
        RenderArticleHtml $renderer,
        ?string $markdownBn,
        ?string $markdownEn,
        ?string $rawHtmlBn,
        ?string $rawHtmlEn,
        bool $isPost,
    ): array {
        $htmlBn = null;
        $htmlEn = null;
        $tocBn = null;
        $tocEn = null;
        $readMin = null;

        if (is_string($rawHtmlBn) && trim(strip_tags($rawHtmlBn)) !== '') {
            $parsedBn = $this->sanitizeAndExtractHtml($rawHtmlBn);
            $htmlBn = $parsedBn['html'];
            $tocBn = $parsedBn['toc'];
            $readMin = max($readMin ?? 0, $parsedBn['read_min']);
        } elseif (is_string($markdownBn) && trim($markdownBn) !== '') {
            $resBn = $renderer->execute($markdownBn, [], '', false, 'bn');
            $htmlBn = $resBn->html;
            $tocBn = $resBn->toc;
            $readMin = max($readMin ?? 0, $resBn->computedReadTimeMin);
        }

        if (is_string($rawHtmlEn) && trim(strip_tags($rawHtmlEn)) !== '') {
            $parsedEn = $this->sanitizeAndExtractHtml($rawHtmlEn);
            $htmlEn = $parsedEn['html'];
            $tocEn = $parsedEn['toc'];
            $readMin = max($readMin ?? 0, $parsedEn['read_min']);
        } elseif (is_string($markdownEn) && trim($markdownEn) !== '') {
            $resEn = $renderer->execute($markdownEn, [], '', false, 'en');
            $htmlEn = $resEn->html;
            $tocEn = $resEn->toc;
            $readMin = max($readMin ?? 0, $resEn->computedReadTimeMin);
        }

        return [
            'html_bn' => $htmlBn,
            'html_en' => $htmlEn,
            'toc_bn' => $tocBn,
            'toc_en' => $tocEn,
            'reading_time_min' => $isPost ? max(1, $readMin ?? 1) : null,
        ];
    }

    /**
     * @return array{html: string, toc: list<array{id: string, text: string, level: int, children: list<array{id: string, text: string, level: int}>}>, read_min: int}
     */
    private function sanitizeAndExtractHtml(string $rawHtml): array
    {
        $config = (new HtmlSanitizerConfig)
            ->allowSafeElements()
            ->allowRelativeLinks(true)
            ->allowLinkSchemes(['http', 'https', 'mailto'])
            ->allowMediaSchemes(['http', 'https', 'data'])
            ->allowElement('img', ['src', 'alt', 'width', 'height', 'class'])
            ->allowElement('figure', ['class'])
            ->allowElement('figcaption', ['class'])
            ->allowElement('table', ['class'])
            ->allowElement('thead', ['class'])
            ->allowElement('tbody', ['class'])
            ->allowElement('tr', ['class'])
            ->allowElement('th', ['class', 'colspan', 'rowspan'])
            ->allowElement('td', ['class', 'colspan', 'rowspan'])
            ->allowElement('oembed', ['url'])
            ->allowAttribute('class', '*')
            ->allowAttribute('id', '*')
            ->allowAttribute('style', ['td', 'th', 'figure', 'img', 'p'])
            ->withMaxInputLength(-1);

        $sanitizer = new HtmlSanitizer($config);
        $cleanHtml = $sanitizer->sanitize($rawHtml);

        $toc = [];
        $dom = new \DOMDocument('1.0', 'UTF-8');
        $prev = libxml_use_internal_errors(true);
        $dom->loadHTML('<?xml encoding="utf-8" ?><div id="__root__">'.$cleanHtml.'</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
        libxml_clear_errors();
        libxml_use_internal_errors($prev);

        $xpath = new \DOMXPath($dom);
        foreach ($xpath->query('//h2|//h3') ?: [] as $node) {
            if (! $node instanceof \DOMElement) {
                continue;
            }
            $text = trim($node->textContent);
            if ($text === '') {
                continue;
            }
            $id = $node->getAttribute('id') ?: Str::slug($text) ?: 'section-'.(count($toc) + 1);
            $node->setAttribute('id', $id);
            $toc[] = [
                'id' => $id,
                'text' => $text,
                'level' => $node->tagName === 'h3' ? 3 : 2,
                'children' => [],
            ];
        }

        $root = $dom->getElementById('__root__');
        $finalHtml = '';
        if ($root !== null) {
            foreach ($root->childNodes as $child) {
                $finalHtml .= $dom->saveHTML($child);
            }
        } else {
            $finalHtml = $cleanHtml;
        }

        $words = str_word_count(strip_tags($finalHtml));
        $readMin = max(1, (int) ceil($words / 200));

        return [
            'html' => $finalHtml,
            'toc' => $toc,
            'read_min' => $readMin,
        ];
    }
}
