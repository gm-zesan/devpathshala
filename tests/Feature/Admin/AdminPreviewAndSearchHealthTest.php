<?php

declare(strict_types=1);

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;

it('renders sanitized callouts in markdown preview and reports search health', function (): void {
    /** @var array{file_count: int} $manifest */
    $manifest = json_decode(File::get(base_path('kb/data/content-manifest.json')), true, 512, JSON_THROW_ON_ERROR);
    $expectedCount = (int) $manifest['file_count'];

    $this->artisan('kb:sync')->assertSuccessful();
    $admin = User::factory()->admin()->create();

    $this->actingAs($admin)
        ->postJson(route('admin.preview'), [
            'markdown' => "## প্রিভিউ হেডিং\n\n> [!TIP]\n> এটি একটি টিপস।\n\n<script>alert('xss')</script>",
        ])
        ->assertOk()
        ->assertJson(fn ($json) => $json
            ->where('html', fn (string $html): bool => str_contains($html, 'callout-tip') && ! str_contains($html, '<script>'))
            ->has('toc')
            ->has('readTimeMin')
            ->has('messages')
        );

    // Simulate index mismatch then rebuild
    DB::delete('DELETE FROM article_search WHERE rowid = (SELECT MIN(rowid) FROM article_search)');

    $this->actingAs($admin)
        ->get(route('admin.search-health'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/search-health')
            ->where('ftsCount', $expectedCount - 1)
            ->where('publicCount', $expectedCount)
            ->has('missingFromIndex', 1)
            ->has('samples')
        );

    $this->actingAs($admin)
        ->post(route('admin.search-health.rebuild'))
        ->assertRedirect(route('admin.search-health'));

    $ftsCount = (int) DB::selectOne('SELECT COUNT(*) AS total FROM article_search')->total;
    expect($ftsCount)->toBe($expectedCount);
});
