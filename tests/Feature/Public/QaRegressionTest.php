<?php

declare(strict_types=1);

use App\Actions\Kb\RewriteInternalLinks;
use App\Models\Article;
use App\Models\User;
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

    $files = collect($manifest['files'] ?? [])
        ->pluck('path')
        ->map(fn (string $p): string => file_exists(base_path($p)) ? base_path($p) : base_path("kb/{$p}"))
        ->filter(fn (string $p): bool => file_exists($p))
        ->values()
        ->all();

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

it('serves robots.txt dynamically with Disallow /admin and Sitemap', function (): void {
    $this->get('/robots.txt')
        ->assertOk()
        ->assertSee('User-agent: *', false)
        ->assertSee('Disallow: /admin', false)
        ->assertSee('Sitemap: ', false)
        ->assertSee('/sitemap.xml', false);
});

it('returns localized bangla auth error on failed login', function (): void {
    config()->set('app.admin_login_param', 'gate');
    config()->set('app.admin_login_secret', 'test-gate-secret');
    $this->get('/login?gate=test-gate-secret')->assertOk();

    $this->from('/login?gate=test-gate-secret')
        ->post('/login', [
            'email' => 'nobody@example.com',
            'password' => 'wrong-password',
        ])
        ->assertRedirect('/login?gate=test-gate-secret')
        ->assertSessionHasErrors('email');

    $errors = session('errors')->get('email');
    expect($errors[0] ?? '')->toContain('আমাদের রেকর্ডের সাথে মেলেনি');
});

it('shows title_en for english rows in admin articles index', function (): void {
    $admin = User::factory()->create(['is_admin' => true]);

    Article::query()->forceCreate([
        'locale' => 'en',
        'translation_key' => 'en-test-guide',
        'slug' => 'en-test-guide',
        'track' => 'laravel-go',
        'content_type' => 'guide',
        'category' => 'routing',
        'difficulty' => 'beginner',
        'status' => 'verified',
        'title_bn' => 'বাংলা শিরোনাম',
        'title_en' => 'English Guide Title',
        'summary_bn' => 'Summary',
        'markdown_body' => '# Hello',
        'html' => '<h1>Hello</h1>',
        'plain_text' => 'Hello',
        'headings_text' => '',
        'toc' => [],
        'prerequisites' => [],
        'frontmatter' => [],
        'source_path' => 'kb/en/guide/en-test-guide.md',
        'content_hash' => sha1('en-test-guide'),
        'read_time_min' => 3,
        'sort_order' => 1,
        'is_listed' => true,
    ]);

    $this->actingAs($admin)
        ->get('/admin/articles?locale=en')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/articles/index')
            ->where('articles.data.0.title', 'English Guide Title'));
});

it('sets security headers and CSP report-only on public pages', function (): void {
    $response = $this->get('/');

    $response->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
        ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
        ->assertHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
        ->assertHeader('Cross-Origin-Opener-Policy', 'same-origin')
        ->assertHeader('Content-Security-Policy-Report-Only');
});
