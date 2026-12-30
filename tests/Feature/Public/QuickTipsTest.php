<?php

declare(strict_types=1);

use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;

it('renders quick tips hub with all 39 verified tips and filters', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    /** @var array{verified_count: int, tips: list<array{category?: string, status?: string}>} $tipsJson */
    $tipsJson = json_decode(File::get(base_path('kb/data/quick-tips.json')), true, 512, JSON_THROW_ON_ERROR);
    $expectedTotal = (int) $tipsJson['verified_count'];
    $expectedRoutingCount = collect($tipsJson['tips'])
        ->where('category', 'routing')
        ->whereIn('status', ['verified', 'published'])
        ->count();

    $this->get(route('tips.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/tips/index')
            ->where('totalVerifiedCount', $expectedTotal)
            ->has('tips', $expectedTotal)
            ->has('plannedGroups')
        );

    $this->get(route('tips.index', ['category' => 'routing']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/tips/index')
            ->has('tips', $expectedRoutingCount)
            ->where('filters.category', 'routing')
        );

    $this->get(route('tips.index', ['category' => 'workflows']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/tips/index')
            ->has('tips', 2)
            ->where('filters.category', 'workflows')
        );

    $this->get(route('tips.index', ['difficulty' => 'intermediate']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/tips/index')
            ->where('filters.difficulty', 'intermediate')
        );

    $this->get(route('tips.index', ['tag' => 'n+1']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/tips/index')
            ->has('tips', 1)
            ->where('tips.0.slug', 'tip-no-lazy-loading')
        );
});

it('renders quick tip detail with related guide', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    $this->get(route('tips.show', ['article' => 'tip-bind-by-slug']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/tips/show')
            ->where('article.slug', 'tip-bind-by-slug')
            ->has('relatedGuide')
        );
});
