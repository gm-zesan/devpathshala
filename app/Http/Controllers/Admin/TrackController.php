<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\Track;
use Inertia\Inertia;
use Inertia\Response;

class TrackController extends Controller
{
    public function __invoke(): Response
    {
        $tracks = Track::query()
            ->orderBy('sort_order')
            ->with([
                'modules' => fn ($q) => $q->orderBy('sort_order'),
                'modules.lessons' => fn ($q) => $q->orderBy('sort_order'),
            ])
            ->get()
            ->map(fn (Track $track): array => [
                'id' => $track->id,
                'slug' => $track->slug,
                'title_bn' => $track->title_bn,
                'title_en' => $track->title_en,
                'is_visible' => $track->is_visible,
                'modules' => $track->modules->map(fn (Module $module): array => [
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
            ])
            ->values();

        return Inertia::render('admin/tracks/index', [
            'tracks' => $tracks,
        ]);
    }
}
