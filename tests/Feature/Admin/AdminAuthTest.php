<?php

declare(strict_types=1);

use App\Models\Article;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('protects admin routes for guests, non-admins, and allows admins', function (): void {
    $this->get('/admin')
        ->assertRedirect(route('login'));

    $regularUser = User::factory()->create();
    $this->actingAs($regularUser)
        ->get('/admin')
        ->assertForbidden();

    $this->artisan('kb:sync')->assertSuccessful();

    $expectedArticlesCount = Article::query()->articles()->count();
    $expectedQuickTipsCount = Article::query()->quickTips()->count();
    $expectedPublicListedCount = Article::query()->public()->listed()->count();

    $admin = User::factory()->admin()->create();
    $this->actingAs($admin)
        ->get('/admin')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/dashboard')
            ->where('stats.articlesCount', $expectedArticlesCount)
            ->where('stats.quickTipsCount', $expectedQuickTipsCount)
            ->where('stats.publicListedCount', $expectedPublicListedCount)
            ->where('stats.ftsCount', $expectedPublicListedCount)
            ->where('stats.searchHealthy', true)
        );

    $this->actingAs($admin)
        ->get(route('admin.quick-tips.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/quick-tips/index')
            ->has('tips.data', 15)
            ->where('tips.total', $expectedQuickTipsCount)
        );

    $this->actingAs($admin)
        ->get(route('profile.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('settings/profile')
            ->where('auth.user.is_admin', true)
        );
});

it('promotes an existing user via devpathshala:make-admin command', function (): void {
    $user = User::factory()->create(['email' => 'zesan@example.com']);
    expect($user->isAdmin())->toBeFalse();

    $this->artisan('devpathshala:make-admin', ['email' => 'zesan@example.com'])
        ->assertSuccessful();

    expect($user->fresh()->isAdmin())->toBeTrue();
});
