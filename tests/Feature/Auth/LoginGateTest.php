<?php

declare(strict_types=1);

use App\Models\User;

it('returns 404 on /login without the secret query parameter when configured', function (): void {
    config()->set('app.admin_login_param', 'gate');
    config()->set('app.admin_login_secret', 'super-secret-value');

    $this->get('/login')->assertNotFound();
    $this->get('/login?gate=wrong-value')->assertNotFound();
    $this->post('/login', [
        'email' => 'admin@example.com',
        'password' => 'password',
    ])->assertNotFound();
});

it('unlocks login page and allows authentication when valid query parameter is provided', function (): void {
    config()->set('app.admin_login_param', 'portal');
    config()->set('app.admin_login_secret', 'zesan-secret-99');

    $user = User::factory()->create([
        'email' => 'gate-admin@example.com',
        'is_admin' => true,
    ]);

    $this->get('/login?portal=zesan-secret-99')->assertOk();

    $this->post('/login', [
        'email' => $user->email,
        'password' => 'password',
    ])->assertRedirect('/dashboard');

    $this->assertAuthenticatedAs($user);
});

it('allows /login normally when admin_login_secret is empty', function (): void {
    config()->set('app.admin_login_secret', '');

    $this->get('/login')->assertOk();
});
