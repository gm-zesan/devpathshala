<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Actions\Kb\InvalidateKbCache;
use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\Track;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TrackController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $trackTabs = Track::query()
            ->orderBy('sort_order')
            ->withCount('modules')
            ->get(['id', 'slug', 'title_bn', 'title_en', 'is_visible'])
            ->map(fn (Track $track): array => [
                'id' => $track->id,
                'slug' => $track->slug,
                'title_bn' => $track->title_bn,
                'title_en' => $track->title_en,
                'is_visible' => $track->is_visible,
                'modules_count' => $track->modules_count,
            ])
            ->values();

        $requestedSlug = (string) $request->query('track', '');
        $selectedTab = $trackTabs->firstWhere('slug', $requestedSlug) ?? $trackTabs->first();

        $activeTrack = null;

        if ($selectedTab !== null) {
            $trackModel = Track::query()
                ->where('id', $selectedTab['id'])
                ->with([
                    'modules' => fn ($q) => $q->orderBy('sort_order'),
                    'modules.lessons' => fn ($q) => $q->orderBy('sort_order'),
                ])
                ->first();

            if ($trackModel !== null) {
                $activeTrack = [
                    'id' => $trackModel->id,
                    'slug' => $trackModel->slug,
                    'title_bn' => $trackModel->title_bn,
                    'title_en' => $trackModel->title_en,
                    'is_visible' => $trackModel->is_visible,
                    'modules' => $trackModel->modules->map(fn (Module $module): array => [
                        'id' => $module->id,
                        'module_key' => $module->module_key,
                        'title_bn' => $module->title_bn,
                        'sort_order' => $module->sort_order,
                        'lessons' => $module->lessons->map(fn (Lesson $lesson): array => [
                            'id' => $lesson->id,
                            'lesson_key' => $lesson->lesson_key,
                            'title_bn' => $lesson->title_bn,
                            'curriculum_status' => $lesson->curriculum_status,
                            'sort_order' => $lesson->sort_order,
                            'article_id' => $lesson->article_id,
                        ])->values()->all(),
                    ])->values()->all(),
                ];
            }
        }

        return Inertia::render('admin/tracks/index', [
            'trackTabs' => $trackTabs,
            'activeTrack' => $activeTrack,
        ]);
    }

    public function toggleVisibility(Track $track, InvalidateKbCache $cacheInvalidator): RedirectResponse
    {
        $track->update([
            'is_visible' => ! $track->is_visible,
        ]);

        $cacheInvalidator->execute();

        return redirect()
            ->back()
            ->with('success', $track->is_visible ? 'Track is now visible.' : 'Track is now hidden.');
    }
}
