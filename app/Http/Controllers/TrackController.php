<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Services\Kb\NavigationService;
use App\Services\Kb\SeoService;
use Inertia\Inertia;
use Inertia\Response;

class TrackController extends Controller
{
    public function __invoke(string $track, NavigationService $navigation, SeoService $seo): Response
    {
        $trackNode = $navigation->findTrack($track);
        if ($trackNode === null) {
            abort(404);
        }

        return Inertia::render('public/tracks/show', [
            'track' => $trackNode,
            'seo' => $seo->forTrack($trackNode)->toArray(),
        ]);
    }
}
