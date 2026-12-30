<?php

declare(strict_types=1);

namespace App\Http\Controllers\Data;

use App\Enums\Data\BlogEntryType;
use App\Enums\Data\NewsKind;
use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\NewsItem;
use App\Services\Data\DataSeoService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class BlogController extends Controller
{
    public function index(Request $request, DataSeoService $seoService): InertiaResponse
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $typeParam = (string) $request->query('type', 'all');
        $type = in_array($typeParam, ['all', 'own', 'news'], true) ? $typeParam : 'all';

        $trackParam = $request->query('track');
        $track = is_string($trackParam) && in_array($trackParam, ['laravel-rust', 'laravel-go', 'shared'], true)
            ? $trackParam
            : null;

        $kindParam = $request->query('kind');
        $kind = is_string($kindParam) && NewsKind::tryFrom($kindParam) !== null ? $kindParam : null;

        $tagParam = $request->query('tag');
        $tag = is_string($tagParam) && trim($tagParam) !== '' ? trim($tagParam) : null;

        $query = NewsItem::query()->published()->orderByDesc('published_at')->orderByDesc('id');

        if ($type === 'own') {
            $query->where('is_own', true);
        } elseif ($type === 'news') {
            $query->where('entry_type', BlogEntryType::News->value);
        }

        if ($kind !== null) {
            $query->where('kind', $kind);
        }

        if ($track !== null) {
            $query->whereJsonContains('tracks', $track);
        }

        if ($tag !== null) {
            $query->whereJsonContains('tags', $tag);
        }

        $paginator = $query->paginate(9)->withQueryString();

        $prefix = $locale === 'en' ? '/en' : '';
        $items = collect($paginator->items())->map(function (NewsItem $item) use ($locale, $prefix): array {
            $isPost = $item->entry_type === BlogEntryType::Post;
            $itemUrl = $isPost ? "{$prefix}/blog/{$item->slug}" : (string) $item->source_url;

            return [
                'slug' => $item->slug,
                'entryType' => $item->entry_type->value,
                'isOwn' => $item->is_own,
                'platform' => $item->platform,
                'kind' => $item->kind->value,
                'tracks' => array_values($item->tracks ?? []),
                'publishedAt' => $item->published_at->utc()->toIso8601String(),
                'sourceName' => $item->source_name,
                'sourceUrl' => $item->source_url,
                'url' => $itemUrl,
                'title' => $locale === 'en' ? $item->title_en : $item->title_bn,
                'summary' => $locale === 'en' ? $item->summary_en : $item->summary_bn,
                'coverUrl' => $item->resolvedCoverUrl(),
                'readingTimeMin' => $item->reading_time_min,
                'tags' => array_values($item->tags ?? []),
            ];
        })->values()->all();

        $seoItems = array_map(fn (array $it) => [
            'title' => $it['title'],
            'url' => str_starts_with($it['url'], 'http') ? $it['url'] : url($it['url']),
            'publishedAt' => $it['publishedAt'],
        ], $items);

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

        return Inertia::render('data/blog', [
            'locale' => $locale,
            'seo' => $seoService->forBlog($locale, $seoItems)->toArray(),
            'items' => $items,
            'filters' => [
                'type' => $type,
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

    public function show(string $slug, DataSeoService $seoService): InertiaResponse
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $otherLocale = $locale === 'en' ? 'bn' : 'en';

        $post = NewsItem::query()
            ->published()
            ->where('entry_type', BlogEntryType::Post->value)
            ->where('slug', $slug)
            ->with('author:id,name')
            ->firstOrFail();

        $hasCurrent = $post->hasLocale($locale);
        $hasOther = $post->hasLocale($otherLocale);
        $contentLocale = $hasCurrent ? $locale : ($hasOther ? $otherLocale : $locale);
        $fallbackLocale = (! $hasCurrent && $hasOther) ? $otherLocale : null;

        $title = $contentLocale === 'en' ? $post->title_en : $post->title_bn;
        $summary = $contentLocale === 'en' ? $post->summary_en : $post->summary_bn;
        $bodyHtml = $contentLocale === 'en' ? (string) $post->body_html_en : (string) $post->body_html_bn;
        $toc = $contentLocale === 'en' ? ($post->toc_en ?? []) : ($post->toc_bn ?? []);

        $seoTitle = ($contentLocale === 'en' ? $post->seo_title_en : $post->seo_title_bn) ?: $title;
        $seoDesc = ($contentLocale === 'en' ? $post->seo_description_en : $post->seo_description_bn) ?: $summary;

        $selfUrl = url($locale === 'en' ? "/en/blog/{$post->slug}" : "/blog/{$post->slug}");
        $canonical = is_string($post->canonical_url) && $post->canonical_url !== ''
            ? $post->canonical_url
            : $selfUrl;

        $alternates = [];
        if ($post->hasLocale('bn')) {
            $alternates['bn'] = url("/blog/{$post->slug}");
        }
        if ($post->hasLocale('en')) {
            $alternates['en'] = url("/en/blog/{$post->slug}");
        }
        if ($alternates !== []) {
            $alternates['x-default'] = $alternates['bn'] ?? $alternates['en'];
        }

        $prevPost = NewsItem::query()
            ->published()
            ->where('entry_type', BlogEntryType::Post->value)
            ->where('published_at', '<', $post->published_at)
            ->orderByDesc('published_at')
            ->first(['slug', 'title_bn', 'title_en']);

        $nextPost = NewsItem::query()
            ->published()
            ->where('entry_type', BlogEntryType::Post->value)
            ->where('published_at', '>', $post->published_at)
            ->orderBy('published_at')
            ->first(['slug', 'title_bn', 'title_en']);

        $relatedArticles = [];
        $tags = array_values($post->tags ?? []);
        if ($tags !== []) {
            $relatedArticles = Article::query()
                ->public()
                ->where('locale', $locale)
                ->limit(15)
                ->get(['slug', 'track', 'content_type', 'title_bn', 'title_en', 'locale', 'frontmatter'])
                ->filter(function (Article $article) use ($tags): bool {
                    $artTags = is_array($article->frontmatter['tags'] ?? null) ? $article->frontmatter['tags'] : [];

                    return array_intersect($tags, $artTags) !== [];
                })
                ->take(3)
                ->map(fn (Article $article) => [
                    'title' => $locale === 'en' ? ($article->title_en ?: $article->title_bn) : $article->title_bn,
                    'url' => $article->publicUrl($locale),
                ])
                ->values()
                ->all();
        }

        $prefix = $locale === 'en' ? '/en' : '';

        return Inertia::render('data/blog-post', [
            'locale' => $locale,
            'fallbackLocale' => $fallbackLocale,
            'seo' => $seoService->forBlogPost($post, $locale, $seoTitle, $seoDesc, $canonical, $alternates)->toArray(),
            'post' => [
                'slug' => $post->slug,
                'title' => $title,
                'summary' => $summary,
                'bodyHtml' => $bodyHtml,
                'toc' => $toc,
                'publishedAt' => $post->published_at->utc()->toIso8601String(),
                'readingTimeMin' => $post->reading_time_min,
                'coverUrl' => $post->resolvedCoverUrl(),
                'canonicalUrl' => $post->canonical_url,
                'authorName' => $post->author?->name ?? 'G.M Zesan',
                'tracks' => array_values($post->tracks ?? []),
                'tags' => $tags,
            ],
            'prevPost' => $prevPost !== null ? [
                'title' => $locale === 'en' ? $prevPost->title_en : $prevPost->title_bn,
                'url' => "{$prefix}/blog/{$prevPost->slug}",
            ] : null,
            'nextPost' => $nextPost !== null ? [
                'title' => $locale === 'en' ? $nextPost->title_en : $nextPost->title_bn,
                'url' => "{$prefix}/blog/{$nextPost->slug}",
            ] : null,
            'relatedArticles' => $relatedArticles,
        ]);
    }

    public function rss(): Response
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $prefix = $locale === 'en' ? '/en' : '';

        $items = NewsItem::query()
            ->published()
            ->orderByDesc('published_at')
            ->limit(50)
            ->get();

        $channelTitle = $locale === 'en'
            ? 'DevPathshala Blog'
            : 'DevPathshala ব্লগ';
        $channelLink = url("{$prefix}/blog");
        $channelDesc = $locale === 'en'
            ? 'Articles, cross-posts and official Laravel Rust & Laravel Go news.'
            : 'Laravel Rust ও Laravel Go নিবন্ধ, লেখা এবং অফিশিয়াল খবর।';

        $iconUrl = url('/apple-touch-icon.png');
        $lines = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<?xml-stylesheet type="text/xsl" href="/rss.xsl"?>',
            '<rss version="2.0">',
            '  <channel>',
            '    <title>'.htmlspecialchars($channelTitle, ENT_XML1 | ENT_COMPAT, 'UTF-8').'</title>',
            '    <link>'.htmlspecialchars($channelLink, ENT_XML1 | ENT_COMPAT, 'UTF-8').'</link>',
            '    <description>'.htmlspecialchars($channelDesc, ENT_XML1 | ENT_COMPAT, 'UTF-8').'</description>',
            "    <language>{$locale}</language>",
            '    <image>',
            '      <url>'.htmlspecialchars($iconUrl, ENT_XML1 | ENT_COMPAT, 'UTF-8').'</url>',
            '      <title>'.htmlspecialchars($channelTitle, ENT_XML1 | ENT_COMPAT, 'UTF-8').'</title>',
            '      <link>'.htmlspecialchars($channelLink, ENT_XML1 | ENT_COMPAT, 'UTF-8').'</link>',
            '    </image>',
        ];

        foreach ($items as $item) {
            $title = $locale === 'en' ? $item->title_en : $item->title_bn;
            $summary = $locale === 'en' ? $item->summary_en : $item->summary_bn;
            $link = $item->entry_type === BlogEntryType::Post
                ? url("{$prefix}/blog/{$item->slug}")
                : (string) $item->source_url;

            $lines[] = '    <item>';
            $lines[] = '      <title>'.htmlspecialchars($title, ENT_XML1 | ENT_COMPAT, 'UTF-8').'</title>';
            $lines[] = '      <link>'.htmlspecialchars($link, ENT_XML1 | ENT_COMPAT, 'UTF-8').'</link>';
            $lines[] = '      <guid isPermaLink="true">'.htmlspecialchars($link, ENT_XML1 | ENT_COMPAT, 'UTF-8').'</guid>';
            $lines[] = '      <pubDate>'.$item->published_at->utc()->toRfc2822String().'</pubDate>';
            $lines[] = '      <description>'.htmlspecialchars($summary, ENT_XML1 | ENT_COMPAT, 'UTF-8').'</description>';
            $lines[] = '    </item>';
        }

        $lines[] = '  </channel>';
        $lines[] = '</rss>';

        return response(implode("\n", $lines), 200, [
            'Content-Type' => 'application/rss+xml; charset=UTF-8',
        ]);
    }
}
