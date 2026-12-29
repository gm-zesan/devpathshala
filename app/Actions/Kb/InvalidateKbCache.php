<?php

declare(strict_types=1);

namespace App\Actions\Kb;

use App\Models\Article;
use Illuminate\Support\Facades\Cache;

class InvalidateKbCache
{
    public function execute(): void
    {
        Cache::forget('kb:navigation');
        Cache::forget('kb:navigation:bn');
        Cache::forget('kb:navigation:en');
        Cache::forget('kb:home');
        Cache::forget('kb:sitemap');
        Cache::forget('kb:tracks');
        Cache::forget('kb:tracks:bn');
        Cache::forget('kb:tracks:en');
        Cache::forget('kb:tips:all');

        $slugs = Article::query()->pluck('slug')->unique();
        foreach ($slugs as $slug) {
            Cache::forget("kb:article:{$slug}");
            Cache::forget("kb:article:bn:{$slug}");
            Cache::forget("kb:article:en:{$slug}");
        }
    }
}
