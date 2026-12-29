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
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $trackNode = $navigation->findTrack($track, $locale);
        if ($trackNode === null) {
            abort(404);
        }

        return Inertia::render('public/tracks/show', [
            'track' => $trackNode,
            'seo' => $seo->forTrack($trackNode, $locale)->toArray(),
        ]);
    }
}
