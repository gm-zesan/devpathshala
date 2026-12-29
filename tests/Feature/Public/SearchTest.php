<?php

declare(strict_types=1);

use Inertia\Testing\AssertableInertia as Assert;

it('searches bangla, english, prefix queries, and filters safely', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();

    // English query
    $this->get(route('search', ['q' => 'routing']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/search')
            ->where('query', 'routing')
            ->has('results.0')
        );

    // Bangla query
    $this->get(route('search', ['q' => 'মাইগ্রেশন']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/search')
            ->has('results.0')
        );

    // Prefix matching
    $this->get(route('search', ['q' => 'rout']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/search')
            ->has('results.0')
        );

    // Content type filter
    $this->get(route('search', ['q' => 'laravel', 'content_type' => 'quick-tip']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/search')
            ->where('results.0.content_type', 'quick-tip')
        );

    // Track filter for laravel-go
    $this->get(route('search', ['q' => 'handler', 'track' => 'laravel-go']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/search')
            ->where('results.0.track', 'laravel-go')
        );

    // Project tutorial filter
    $this->get(route('search', ['content_type' => 'project-tutorial']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/search')
            ->where('results.0.content_type', 'project-tutorial')
            ->where('results', function ($results): bool {
                $slugs = collect($results)->pluck('slug')->all();

                return in_array('building-a-json-api-with-laravel-go', $slugs, true)
                    && in_array('build-a-url-shortener-with-laravel-go', $slugs, true)
                    && collect($results)->every(fn (array $r): bool => $r['content_type'] === 'project-tutorial');
            })
        );

    // Empty query
    $this->get(route('search'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/search')
            ->has('results', 0)
        );

    // FTS injection-like input does not throw
    $this->get(route('search', ['q' => '" OR 1=1 -- *()^:NEAR']))
        ->assertOk();

    // Suggest endpoint
    $this->getJson(route('search.suggest', ['q' => 'DeshCourier']))
        ->assertOk()
        ->assertJsonStructure(['results' => [['slug', 'title_bn', 'url']]]);
});
