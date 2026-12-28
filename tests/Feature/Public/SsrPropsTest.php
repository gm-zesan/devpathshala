<?php

declare(strict_types=1);

it('includes inertia data-page payload and lang="bn" in initial html', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    $this->get(route('home'))
        ->assertOk()
        ->assertSee('<html lang="bn"', false)
        ->assertSee('data-page=', false);

    $this->get('/laravel-rust/routing-for-laravel-developers')
        ->assertOk()
        ->assertSee('routing-for-laravel-developers', false);
});
