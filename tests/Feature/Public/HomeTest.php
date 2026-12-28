<?php

declare(strict_types=1);

use Inertia\Testing\AssertableInertia as Assert;

it('renders home page with track summaries', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    $this->get(route('home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/home')
            ->has('tracks', 3)
            ->where('tracks.0.slug', 'laravel-rust')
            ->where('tracks.1.slug', 'laravel-go')
            ->where('tracks.2.slug', 'shared')
        );
});
