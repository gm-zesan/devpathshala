<?php

declare(strict_types=1);

use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;

it('renders laravel-rust, laravel-go, and shared track pages matching tracks.json counts', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    /** @var array{tracks: list<array{slug: string, module_count: int, lesson_count: int, verified_lesson_count: int}>} $tracksJson */
    $tracksJson = json_decode(File::get(base_path('kb/data/tracks.json')), true, 512, JSON_THROW_ON_ERROR);

    foreach ($tracksJson['tracks'] as $trackMeta) {
        $this->get(route('tracks.show', ['track' => $trackMeta['slug']]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/tracks/show')
                ->where('track.slug', $trackMeta['slug'])
                ->where('track.verified_count', $trackMeta['verified_lesson_count'])
                ->where('track.total_count', $trackMeta['lesson_count'])
                ->has('track.modules', $trackMeta['module_count'])
            );
    }
});

it('returns 404 for unknown track', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    $this->get('/tracks/laravel-python')
        ->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page->component('errors/not-found'));
});
