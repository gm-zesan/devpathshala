<?php

declare(strict_types=1);

use App\Enums\SyncStatus;
use App\Models\SyncRun;
use App\Models\User;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;

it('allows admin to trigger sync and inspect sync run logs while blocking non-admins', function (): void {
    $diskFileCount = collect(['bn', 'en'])
        ->flatMap(fn (string $loc): array => File::isDirectory(base_path("kb/{$loc}")) ? File::allFiles(base_path("kb/{$loc}")) : [])
        ->filter(fn ($file): bool => $file->getExtension() === 'md')
        ->count();

    $regular = User::factory()->create();
    $this->actingAs($regular)
        ->post(route('admin.sync.store'))
        ->assertForbidden();

    $admin = User::factory()->admin()->create();
    $this->actingAs($admin)
        ->post(route('admin.sync.store'), ['force' => false, 'strict' => true])
        ->assertRedirect(route('admin.sync.index'));

    $run = SyncRun::query()->latest('id')->firstOrFail();
    expect($run->trigger)->toBe('admin')
        ->and($run->triggered_by)->toBe($admin->id)
        ->and($run->status)->toBe(SyncStatus::Success)
        ->and($run->files_seen)->toBe($diskFileCount);

    $this->actingAs($admin)
        ->get(route('admin.sync.show', $run))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/sync/show')
            ->where('run.id', $run->id)
            ->where('run.trigger', 'admin')
        );
});
