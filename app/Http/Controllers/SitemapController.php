<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Models\Article;
use App\Models\Track;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;

class SitemapController extends Controller
{
    public function __invoke(): Response
    {
        $xml = Cache::rememberForever('kb:sitemap', function (): string {
            $urls = [
                [
                    'loc' => url('/'),
                    'lastmod' => now()->toDateString(),
                    'priority' => '1.0',
                ],
                [
                    'loc' => url('/en'),
                    'lastmod' => now()->toDateString(),
                    'priority' => '0.95',
                ],
                [
                    'loc' => url('/tips'),
                    'lastmod' => now()->toDateString(),
                    'priority' => '0.9',
                ],
                [
                    'loc' => url('/en/tips'),
                    'lastmod' => now()->toDateString(),
                    'priority' => '0.85',
                ],
            ];

            $tracks = Track::query()->where('is_visible', true)->orderBy('sort_order')->get(['slug', 'updated_at']);
            foreach ($tracks as $track) {
                $lastmod = $track->updated_at?->toDateString() ?? now()->toDateString();
                $urls[] = [
                    'loc' => url("/tracks/{$track->slug}"),
                    'lastmod' => $lastmod,
                    'priority' => '0.8',
                ];
                $urls[] = [
                    'loc' => url("/en/tracks/{$track->slug}"),
                    'lastmod' => $lastmod,
                    'priority' => '0.75',
                ];
            }

            $articles = Article::query()
                ->public()
                ->listed()
                ->orderBy('id')
                ->get(['slug', 'locale', 'track', 'content_type', 'content_updated_at', 'verified_at', 'updated_at']);

            $seenLocs = [];
            foreach ($articles as $article) {
                $lastmod = ($article->content_updated_at ?? $article->verified_at ?? $article->updated_at)?->toDateString()
                    ?? now()->toDateString();
                $priority = $article->content_type->isQuickTip() ? '0.7' : '0.85';
                $loc = url($article->publicUrl($article->locale ?: 'bn'));

                if (! isset($seenLocs[$loc])) {
                    $seenLocs[$loc] = true;
                    $urls[] = [
                        'loc' => $loc,
                        'lastmod' => $lastmod,
                        'priority' => $priority,
                    ];
                }
            }

            $lines = [
                '<?xml version="1.0" encoding="UTF-8"?>',
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            ];

            foreach ($urls as $entry) {
                $loc = htmlspecialchars($entry['loc'], ENT_XML1 | ENT_COMPAT, 'UTF-8');
                $lines[] = '  <url>';
                $lines[] = "    <loc>{$loc}</loc>";
                $lines[] = "    <lastmod>{$entry['lastmod']}</lastmod>";
                $lines[] = "    <priority>{$entry['priority']}</priority>";
                $lines[] = '  </url>';
            }

            $lines[] = '</urlset>';

            return implode("\n", $lines);
        });

        return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }
}
