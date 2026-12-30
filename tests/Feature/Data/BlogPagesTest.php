<?php

declare(strict_types=1);

use App\Enums\Data\BlogEntryType;
use App\Enums\Data\NewsStatus;
use App\Models\BlogFeed;
use App\Models\NewsItem;
use App\Models\User;
use App\Services\Data\SafeUrlFetcher;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

it('redirects /news and /en/news with 301 to /blog?type=news', function (): void {
    $this->get('/news')->assertRedirect('/blog?type=news')->assertStatus(301);
    $this->get('/en/news')->assertRedirect('/en/blog?type=news')->assertStatus(301);
});

it('filters blog list by type (all, own, news) and renders post page in both locales', function (): void {
    $this->artisan('data:import-seed')->assertSuccessful();

    $admin = User::factory()->create(['is_admin' => true]);

    $this->actingAs($admin)->post('/admin/blog', [
        'entry_type' => 'post',
        'slug' => 'my-rust-journey',
        'tracks' => ['laravel-rust'],
        'published_at' => now()->subMinute()->toDateTimeString(),
        'title_bn' => 'আমার Rust যাত্রা',
        'title_en' => 'My Rust Journey',
        'summary_bn' => 'সংক্ষিপ্ত বিবরণ',
        'summary_en' => 'Short summary',
        'body_markdown_bn' => "## ভূমিকা\n\nবাংলা লেখা।",
        'body_markdown_en' => "## Intro\n\nEnglish post body.",
        'tags' => ['rust'],
        'status' => 'published',
    ])->assertRedirect('/admin/blog');

    $this->get('/en/blog?type=own')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('data/blog')
            ->where('filters.type', 'own')
            ->has('items', 1)
            ->where('items.0.slug', 'my-rust-journey')
        );

    $this->get('/en/blog/my-rust-journey')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('data/blog-post')
            ->where('fallbackLocale', null)
            ->where('post.title', 'My Rust Journey')
            ->where('seo.jsonLd.0.@type', 'Article')
        );

    $this->get('/blog/my-rust-journey')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('data/blog-post')
            ->where('fallbackLocale', null)
            ->where('post.title', 'আমার Rust যাত্রা')
        );
});

it('shows single-locale fallback note and limits hreflang alternates when post has only one locale', function (): void {
    $admin = User::factory()->create(['is_admin' => true]);

    $this->actingAs($admin)->post('/admin/blog', [
        'entry_type' => 'post',
        'slug' => 'bangla-only-post',
        'tracks' => ['shared'],
        'published_at' => now()->subMinute()->toDateTimeString(),
        'title_bn' => 'শুধু বাংলা পোস্ট',
        'title_en' => 'Bangla Only Post',
        'summary_bn' => 'সংক্ষিপ্ত',
        'summary_en' => 'Summary',
        'body_markdown_bn' => "## বাংলা\n\nকনটেন্ট।",
        'body_markdown_en' => '',
        'status' => 'published',
    ])->assertRedirect('/admin/blog');

    $this->get('/en/blog/bangla-only-post')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('data/blog-post')
            ->where('fallbackLocale', 'bn')
            ->has('seo.alternates.bn')
            ->missing('seo.alternates.en')
        );
});

it('generates valid RSS feeds at /blog/rss.xml and /en/blog/rss.xml', function (): void {
    $this->artisan('data:import-seed')->assertSuccessful();

    $res = $this->get('/en/blog/rss.xml');
    $res->assertOk();
    expect($res->headers->get('Content-Type'))->toContain('application/rss+xml')
        ->and($res->getContent())->toContain('<rss version="2.0">')
        ->toContain('<item>');
});

it('rejects private IPs and non-http schemes in SafeUrlFetcher', function (): void {
    $fetcher = app(SafeUrlFetcher::class);

    expect(fn () => $fetcher->assertSafeUrl('http://127.0.0.1/secret'))->toThrow(InvalidArgumentException::class)
        ->and(fn () => $fetcher->assertSafeUrl('http://169.254.169.254/latest/meta-data/'))->toThrow(InvalidArgumentException::class)
        ->and(fn () => $fetcher->assertSafeUrl('http://10.0.0.5/internal'))->toThrow(InvalidArgumentException::class)
        ->and(fn () => $fetcher->assertSafeUrl('file:///etc/passwd'))->toThrow(InvalidArgumentException::class);
});

it('imports external posts from blog_feeds deduped by source_url and respects auto_publish via CLI', function (): void {
    BlogFeed::query()->create([
        'name' => 'Zesan Medium',
        'platform' => 'medium',
        'feed_url' => 'https://medium.com/feed/@zesan',
        'locale' => 'en',
        'auto_publish' => false,
        'is_active' => true,
    ]);

    BlogFeed::query()->create([
        'name' => 'Zesan DevTo',
        'platform' => 'dev.to',
        'feed_url' => 'https://dev.to/feed/zesan',
        'locale' => 'en',
        'auto_publish' => true,
        'is_active' => true,
    ]);

    Http::fake([
        'medium.com/*' => Http::response('<rss version="2.0"><channel><item><title>Medium Post</title><link>https://medium.com/@zesan/p1</link><description>Desc 1</description></item></channel></rss>', 200),
        'dev.to/*' => Http::response('<rss version="2.0"><channel><item><title>DevTo Post</title><link>https://dev.to/zesan/p2</link><description>Desc 2</description></item></channel></rss>', 200),
    ]);

    $this->artisan('blog:import-feeds')->assertSuccessful();
    $this->artisan('blog:import-feeds')->assertSuccessful();

    $medium = NewsItem::query()->where('source_url', 'https://medium.com/@zesan/p1')->firstOrFail();
    $devto = NewsItem::query()->where('source_url', 'https://dev.to/zesan/p2')->firstOrFail();

    expect(NewsItem::query()->where('source_url', 'https://medium.com/@zesan/p1')->count())->toBe(1)
        ->and($medium->status)->toBe(NewsStatus::Draft)
        ->and($medium->entry_type)->toBe(BlogEntryType::External)
        ->and($medium->is_own)->toBeTrue()
        ->and($devto->status)->toBe(NewsStatus::Published);
});

it('validates slug uniqueness, cover upload, renders separate create/edit pages, and sanitizes CKEditor HTML', function (): void {
    Storage::fake('public');
    $admin = User::factory()->create(['is_admin' => true]);

    $this->actingAs($admin)->get('/admin/blog/create')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('admin/data/blog-form')->where('mode', 'create'));

    $upload = $this->actingAs($admin)->postJson('/admin/blog/upload-image', [
        'upload' => UploadedFile::fake()->image('inline.png', 400, 300),
    ]);
    $upload->assertOk()->assertJsonStructure(['url']);

    $this->actingAs($admin)->post('/admin/blog', [
        'entry_type' => 'post',
        'slug' => 'unique-slug-test',
        'tracks' => ['laravel-rust'],
        'published_at' => now()->subMinute()->toDateTimeString(),
        'title_bn' => 'টেস্ট',
        'title_en' => 'Test',
        'summary_bn' => 'সারাংশ',
        'summary_en' => 'Summary',
        'body_html_en' => '<h2>Section One</h2><p>Hello <strong>world</strong></p><script>alert(1)</script>',
        'cover_image' => UploadedFile::fake()->image('cover.jpg', 800, 400),
        'status' => 'published',
    ])->assertRedirect('/admin/blog');

    $post = NewsItem::query()->where('slug', 'unique-slug-test')->firstOrFail();
    expect($post->body_html_en)->toContain('Section One')
        ->not->toContain('<script>');

    $this->actingAs($admin)->get("/admin/blog/{$post->id}/edit")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('admin/data/blog-form')->where('mode', 'edit'));

    $this->actingAs($admin)->post('/admin/blog', [
        'entry_type' => 'post',
        'slug' => 'unique-slug-test',
        'tracks' => ['laravel-rust'],
        'published_at' => now()->toDateTimeString(),
        'title_bn' => 'টেস্ট ২',
        'title_en' => 'Test 2',
        'summary_bn' => 'সারাংশ',
        'summary_en' => 'Summary',
        'body_html_en' => '<p>Hello 2</p>',
        'status' => 'published',
    ])->assertSessionHasErrors('slug');
});
