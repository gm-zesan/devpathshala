<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin\Data;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateReleaseRequest;
use App\Models\Release;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class AdminReleaseController extends Controller
{
    public function index(): InertiaResponse
    {
        $releases = Release::query()
            ->orderByDesc('released_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Release $r) => [
                'id' => $r->id,
                'framework' => $r->framework->value,
                'version' => $r->version,
                'tag' => $r->tag,
                'released_at' => $r->released_at->utc()->toIso8601String(),
                'highlights_bn' => $r->highlights_bn ?? [],
                'highlights_en' => $r->highlights_en ?? [],
                'breaking_changes_bn' => $r->breaking_changes_bn ?? [],
                'breaking_changes_en' => $r->breaking_changes_en ?? [],
                'summary_locked' => $r->summary_locked,
                'needs_summary' => $r->needs_summary,
                'is_published' => $r->is_published,
            ])->all();

        return Inertia::render('admin/data/releases', [
            'releases' => $releases,
        ]);
    }

    public function update(UpdateReleaseRequest $request, Release $release): RedirectResponse
    {
        $data = $request->validated();

        $release->update([
            'highlights_bn' => array_values(array_filter($data['highlights_bn'], fn (string $v) => trim($v) !== '')),
            'highlights_en' => array_values(array_filter($data['highlights_en'], fn (string $v) => trim($v) !== '')),
            'breaking_changes_bn' => array_values(array_filter($data['breaking_changes_bn'] ?? [], fn (string $v) => trim($v) !== '')),
            'breaking_changes_en' => array_values(array_filter($data['breaking_changes_en'] ?? [], fn (string $v) => trim($v) !== '')),
            'summary_locked' => true,
            'needs_summary' => false,
        ]);

        return back()->with('success', 'Release summary updated and locked.');
    }

    public function togglePublish(Release $release): RedirectResponse
    {
        $release->update(['is_published' => ! $release->is_published]);

        return back()->with('success', 'Release visibility updated.');
    }
}
