<?php

declare(strict_types=1);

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

    $admin = User::factory()->admin()->create();
    $this->actingAs($admin)
        ->get('/admin')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/dashboard')
            ->where('stats.articlesCount', 64)
            ->where('stats.quickTipsCount', 78)
            ->where('stats.publicListedCount', 142)
            ->where('stats.ftsCount', 142)
            ->where('stats.searchHealthy', true)
        );

    $this->actingAs($admin)
        ->get(route('admin.quick-tips.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/quick-tips/index')
            ->has('tips.data', 15)
            ->where('tips.total', 78)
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
