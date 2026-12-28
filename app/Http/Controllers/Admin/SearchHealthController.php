<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Actions\Kb\InvalidateKbCache;
use App\Actions\Kb\UpdateSearchIndex;
use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Services\Kb\SearchService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use stdClass;

class SearchHealthController extends Controller
{
    public function index(SearchService $search): Response
    {
        $publicArticles = Article::query()
            ->public()
            ->listed()
            ->get(['id', 'slug', 'title_bn']);

        /** @var list<stdClass> $rawFts */
        $rawFts = DB::select('SELECT rowid, slug FROM article_search');
        $ftsRows = collect($rawFts);
        $ftsById = $ftsRows->keyBy('rowid');
        $publicById = $publicArticles->keyBy('id');

        $missingFromIndex = $publicArticles
            ->filter(fn (Article $a): bool => ! $ftsById->has($a->id))
            ->map(fn (Article $a): array => ['id' => $a->id, 'slug' => $a->slug, 'title_bn' => $a->title_bn])
            ->values()
            ->all();

        $extraInIndex = $ftsRows
            ->filter(fn (stdClass $r): bool => ! $publicById->has((int) $r->rowid))
            ->map(fn (stdClass $r): array => ['id' => (int) $r->rowid, 'slug' => (string) $r->slug])
            ->values()
            ->all();

        $sampleQueries = ['routing', 'মাইগ্রেশন', 'middleware', 'DeshCourier', 'eloquent'];
        $samples = [];
        foreach ($sampleQueries as $q) {
            $results = $search->search(['q' => $q], 50);
            $samples[] = [
                'query' => $q,
                'count' => count($results),
            ];
        }

        return Inertia::render('admin/search-health', [
            'ftsCount' => $ftsRows->count(),
            'publicCount' => $publicArticles->count(),
            'missingFromIndex' => $missingFromIndex,
            'extraInIndex' => $extraInIndex,
            'samples' => $samples,
        ]);
    }

    public function rebuild(UpdateSearchIndex $searchIndex, InvalidateKbCache $cacheInvalidator): RedirectResponse
    {
        $indexed = $searchIndex->rebuildAll();
        $cacheInvalidator->execute();

        return redirect()
            ->route('admin.search-health')
            ->with('success', "FTS5 সার্চ ইনডেক্স রিবিল্ড হয়েছে ({$indexed}টি পাবলিক আর্টিকেল)।");
    }
}
