<?php

declare(strict_types=1);

use App\Models\Lesson;
use App\Models\Module;
use App\Models\Track;
use App\Models\User;

it('reorders modules and lessons and preserves custom order across kb:sync', function (): void {
    $this->artisan('kb:sync')->assertSuccessful();
    $admin = User::factory()->admin()->create();

    $track = Track::query()->where('slug', 'laravel-rust')->firstOrFail();
    $moduleIds = $track->modules()->orderBy('sort_order')->pluck('id')->all();
    $reversedModuleIds = array_reverse($moduleIds);

    $this->actingAs($admin)
        ->patch(route('admin.modules.reorder'), ['ids' => $reversedModuleIds])
        ->assertRedirect();

    $firstModule = Module::query()->findOrFail($reversedModuleIds[0]);
    expect($firstModule->sort_order)->toBe(1);

    $lessonIds = $firstModule->lessons()->orderBy('sort_order')->pluck('id')->all();
    $reversedLessonIds = array_reverse($lessonIds);

    $this->actingAs($admin)
        ->patch(route('admin.lessons.reorder'), ['ids' => $reversedLessonIds])
        ->assertRedirect();

    expect(Lesson::query()->findOrFail($reversedLessonIds[0])->sort_order)->toBe(1);

    // Re-syncing must preserve admin module & lesson ordering
    $this->artisan('kb:sync', ['--force' => true])->assertSuccessful();

    expect(Module::query()->findOrFail($reversedModuleIds[0])->sort_order)->toBe(1)
        ->and(Lesson::query()->findOrFail($reversedLessonIds[0])->sort_order)->toBe(1);
});
