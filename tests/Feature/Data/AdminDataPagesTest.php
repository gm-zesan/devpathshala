<?php

declare(strict_types=1);

use App\Enums\Data\Framework;
use App\Enums\Data\NewsKind;
use App\Enums\Data\NewsStatus;
use App\Enums\Data\ResourceCategory;
use App\Models\DataRefreshRun;
use App\Models\NewsItem;
use App\Models\Release;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

it('blocks guests from admin data pages and refresh endpoints', function (): void {
    $this->post('/admin/data/refresh/stats')->assertRedirect();
    $this->get('/admin/blog')->assertRedirect();
    $this->get('/admin/resources')->assertRedirect();
    $this->get('/admin/benchmarks')->assertRedirect();
    $this->get('/admin/releases')->assertRedirect();
});

it('allows admin to CRUD news and resources with validation and isolated delete', function (): void {
    $admin = User::factory()->create(['is_admin' => true]);

    $this->actingAs($admin)
        ->post('/admin/blog', ['title_en' => ''])
        ->assertSessionHasErrors(['title_en', 'title_bn', 'entry_type']);

    $this->actingAs($admin)->post('/admin/blog', [
        'entry_type' => 'news',
        'kind' => NewsKind::Announcement->value,
        'tracks' => ['laravel-rust'],
        'published_at' => '2026-12-29 12:00:00',
        'source_name' => 'Laravel Blog',
        'source_url' => 'https://laravel.com/blog/test-item-1',
        'title_bn' => 'টেস্ট খবর ১',
        'title_en' => 'Test News 1',
        'summary_bn' => 'সারাংশ ১',
        'summary_en' => 'Summary 1',
        'status' => NewsStatus::Published->value,
    ])->assertRedirect();

    $this->actingAs($admin)->post('/admin/blog', [
        'entry_type' => 'news',
        'kind' => NewsKind::Announcement->value,
        'tracks' => ['laravel-go'],
        'published_at' => '2026-12-29 12:05:00',
        'source_name' => 'Laravel Blog',
        'source_url' => 'https://laravel.com/blog/test-item-2',
        'title_bn' => 'টেস্ট খবর ২',
        'title_en' => 'Test News 2',
        'summary_bn' => 'সারাংশ ২',
        'summary_en' => 'Summary 2',
        'status' => NewsStatus::Draft->value,
    ])->assertRedirect();

    $first = NewsItem::query()->where('source_url', 'https://laravel.com/blog/test-item-1')->firstOrFail();
    $second = NewsItem::query()->where('source_url', 'https://laravel.com/blog/test-item-2')->firstOrFail();

    $this->actingAs($admin)->delete("/admin/blog/{$first->id}")->assertRedirect();
    expect(NewsItem::query()->find($first->id))->toBeNull()
        ->and(NewsItem::query()->find($second->id))->not->toBeNull();

    // Resource create + isolated delete
    $this->actingAs($admin)->post('/admin/resources', [
        'category' => ResourceCategory::Documentation->value,
        'tracks' => ['laravel-rust'],
        'url' => 'https://laravel.com/rust/docs',
        'title_bn' => 'Rust Docs',
        'title_en' => 'Rust Docs',
        'is_official' => true,
        'is_published' => true,
    ])->assertRedirect();

    $res = Resource::query()->firstOrFail();
    $this->actingAs($admin)->delete("/admin/resources/{$res->id}")->assertRedirect();
    expect(Resource::query()->count())->toBe(0);
});

it('creates a DataRefreshRun with admin trigger and respects Cache::lock', function (): void {
    $admin = User::factory()->create(['is_admin' => true]);

    Http::fake([
        'laravel.com/feed' => Http::response('<rss version="2.0"><channel></channel></rss>', 200),
    ]);

    $this->actingAs($admin)
        ->post('/admin/data/refresh/news')
        ->assertRedirect();

    $run = DataRefreshRun::query()->latest('id')->first();
    expect($run?->trigger->value)->toBe('admin')
        ->and($run?->triggered_by_user_id)->toBe($admin->id);

    $lock = Cache::lock('data-refresh-news', 120);
    expect($lock->get())->toBeTrue();

    try {
        $this->actingAs($admin)
            ->post('/admin/data/refresh/news')
            ->assertRedirect()
            ->assertSessionHas('error');
    } finally {
        $lock->release();
    }
});

it('sets summary_locked when admin edits release summaries', function (): void {
    $admin = User::factory()->create(['is_admin' => true]);
    $release = Release::query()->create([
        'framework' => Framework::LaravelGo,
        'version' => '0.7.0',
        'tag' => 'v0.7.0',
        'released_at' => now(),
        'released_at_source' => 'git tag',
        'highlights_bn' => [],
        'highlights_en' => [],
        'breaking_changes_bn' => [],
        'breaking_changes_en' => [],
        'source_url' => 'https://github.com/laravel/go-framework/tree/v0.7.0',
        'summary_locked' => false,
        'needs_summary' => true,
    ]);

    $this->actingAs($admin)
        ->put("/admin/releases/{$release->id}", [
            'highlights_en' => ['Added ASSET_URL'],
            'highlights_bn' => ['ASSET_URL যোগ হয়েছে'],
            'breaking_changes_en' => [],
            'breaking_changes_bn' => [],
        ])
        ->assertRedirect();

    $release->refresh();
    expect($release->summary_locked)->toBeTrue()
        ->and($release->needs_summary)->toBeFalse()
        ->and($release->highlights_en)->toBe(['Added ASSET_URL']);
});
