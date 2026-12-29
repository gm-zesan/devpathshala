<?php

declare(strict_types=1);

use App\Actions\Kb\RewriteInternalLinks;
use App\Models\Article;
use DOMDocument;
use DOMXPath;
use Inertia\Testing\AssertableInertia as Assert;

it('shares full translations and navigation props on 404 pages in bn and en', function (): void {
    $this->get('/non-existent-page-xyz')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page
            ->component('errors/not-found')
            ->where('locale', 'bn')
            ->where('translations', fn ($t): bool => isset($t['not_found.title'], $t['nav.tips'], $t['footer.tagline'])
                && $t['not_found.title'] !== 'not_found.title')
            ->has('navigation')
            ->has('tracks'));

    $this->get('/en/non-existent-page-xyz')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page
            ->component('errors/not-found')
            ->where('locale', 'en')
            ->where('translations', fn ($t): bool => isset($t['not_found.title'], $t['nav.tips'], $t['footer.tagline'])
                && $t['not_found.title'] !== 'not_found.title')
            ->has('navigation')
            ->has('tracks'));
});

it('rewrites legacy /tracks, /learn, and /guides internal links cleanly', function (): void {
    $dom = new DOMDocument('1.0', 'UTF-8');
    $html = '<div id="__root__">'
        .'<a href="/tracks/laravel-go/events-and-listeners-in-laravel-go">Events</a>'
        .'<a href="/learn/laravel-go/laravel-go-vs-laravel-php">Compare</a>'
        .'<a href="/guides/testing-in-laravel-rust">Testing</a>'
        .'<a href="/tracks/laravel-go">Track Hub</a>'
        .'<code>model.FromRoute[T](r)</code>'
        .'</div>';
    @$dom->loadHTML('<?xml encoding="utf-8" ?>'.$html, LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
    $xpath = new DOMXPath($dom);

    $lookup = [
        'events-and-listeners-in-laravel-go' => ['track' => 'laravel-go', 'content_type' => 'guide', 'is_public' => true],
        'laravel-go-vs-laravel-php' => ['track' => 'laravel-go', 'content_type' => 'comparison', 'is_public' => true],
        'testing-in-laravel-rust' => ['track' => 'laravel-rust', 'content_type' => 'guide', 'is_public' => true],
    ];

    $warnings = (new RewriteInternalLinks)->execute($dom, $xpath, $lookup, 'test.md', 'en');
    expect($warnings)->toBeEmpty();

    $hrefs = [];
    foreach ($xpath->query('//a[@href]') ?: [] as $node) {
        $hrefs[] = $node->getAttribute('href');
    }

    expect($hrefs)->toBe([
        '/en/laravel-go/events-and-listeners-in-laravel-go',
        '/en/laravel-go/laravel-go-vs-laravel-php',
        '/en/laravel-rust/testing-in-laravel-rust',
        '/tracks/laravel-go',
    ]);
});

it('has zero broken internal links in synced kb markdown files', function (): void {
    $manifestPath = base_path('kb/data/content-manifest.json');
    $manifest = json_decode((string) file_get_contents($manifestPath), true);
    $validSlugs = collect($manifest['files'] ?? [])->pluck('slug')->flip()->all();

    $files = array_merge(
        glob(base_path('kb/bn/*/*.md')) ?: [],
        glob(base_path('kb/en/*/*.md')) ?: [],
    );

    expect($files)->not->toBeEmpty();

    $broken = [];
    foreach ($files as $file) {
        $content = (string) file_get_contents($file);
        if (preg_match_all('/\]\((\/[^)\s]+)\)/', $content, $matches)) {
            foreach ($matches[1] as $href) {
                if (preg_match('~^/(?:tracks|learn)/(?:laravel-rust|laravel-go|shared)/([a-z0-9-]+)~', $href, $m)) {
                    if (! isset($validSlugs[$m[1]])) {
                        $broken[] = "{$file}: {$href} (slug {$m[1]} missing)";
                    }
                } elseif (preg_match('~^/guides/([a-z0-9-]+)~', $href, $m)) {
                    if (! isset($validSlugs[$m[1]])) {
                        $broken[] = "{$file}: {$href} (slug {$m[1]} missing)";
                    }
                } elseif (preg_match('~^/(?:en/)?(?:laravel-rust|laravel-go|shared|tips)/([a-z0-9-]+)~', $href, $m)) {
                    if (! isset($validSlugs[$m[1]])) {
                        $broken[] = "{$file}: {$href} (slug {$m[1]} missing)";
                    }
                }
            }
        }
    }

    expect($broken)->toBeEmpty();

    // Also verify no stale /tracks/{track}/{slug} or /guides/ links in any rendered DB articles if present
    $dbBroken = [];
    foreach (Article::query()->public()->get(['slug', 'html']) as $article) {
        if (preg_match('~href="/(?:tracks/(?:laravel-rust|laravel-go|shared)/|learn/|guides/)~', (string) $article->html)) {
            $dbBroken[] = $article->slug;
        }
    }
    expect($dbBroken)->toBeEmpty();
});
