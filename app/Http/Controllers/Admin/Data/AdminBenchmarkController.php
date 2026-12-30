<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin\Data;

use App\Http\Controllers\Controller;
use App\Models\BenchmarkDataset;
use App\Models\BenchmarkTest;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class AdminBenchmarkController extends Controller
{
    public function index(): InertiaResponse
    {
        $datasets = BenchmarkDataset::query()
            ->with(['tests' => fn ($q) => $q->withCount('results')])
            ->orderBy('id')
            ->get()
            ->map(fn (BenchmarkDataset $ds) => [
                'id' => $ds->id,
                'slug' => $ds->slug,
                'name_en' => $ds->name_en,
                'origin' => $ds->origin->value,
                'compiler_name' => $ds->compiler_name,
                'license' => $ds->license,
                'is_published' => $ds->is_published,
                'tests' => $ds->tests->map(fn (BenchmarkTest $t) => [
                    'id' => $t->id,
                    'slug' => $t->slug,
                    'author' => $t->author,
                    'title' => $t->title,
                    'published_on' => $t->published_on?->toDateString(),
                    'ratio_rust_vs_php' => $t->ratio_rust_vs_php,
                    'ratio_go_vs_php' => $t->ratio_go_vs_php,
                    'results_count' => $t->results_count,
                    'is_published' => $t->is_published,
                ])->all(),
            ])->all();

        return Inertia::render('admin/data/benchmarks', [
            'datasets' => $datasets,
        ]);
    }

    public function toggleDataset(BenchmarkDataset $dataset): RedirectResponse
    {
        $dataset->update(['is_published' => ! $dataset->is_published]);

        return back()->with('success', 'Dataset visibility updated.');
    }

    public function toggleTest(BenchmarkTest $test): RedirectResponse
    {
        $test->update(['is_published' => ! $test->is_published]);

        return back()->with('success', 'Benchmark test visibility updated.');
    }
}
