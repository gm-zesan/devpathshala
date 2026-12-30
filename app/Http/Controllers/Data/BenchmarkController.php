<?php

declare(strict_types=1);

namespace App\Http\Controllers\Data;

use App\Enums\Data\BenchmarkMetric;
use App\Enums\Data\DatasetOrigin;
use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\BenchmarkDataset;
use App\Models\BenchmarkTest;
use App\Services\Data\DataSeoService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class BenchmarkController extends Controller
{
    public function index(Request $request, DataSeoService $seoService): InertiaResponse
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $filters = $this->resolveFilters($request);
        $datasets = $this->loadFilteredDatasets($filters, $locale);

        $allTests = collect($datasets)->flatMap(fn (array $ds) => $ds['tests']);
        $independentRatios = $allTests
            ->filter(fn (array $t) => ! $t['isOfficialLaravel'] && $t['ratioRustVsPhp'] !== null)
            ->pluck('ratioRustVsPhp')
            ->values();
        $officialTest = $allTests->firstWhere('isOfficialLaravel', true);

        $summary = [
            'testCount' => $allTests->count(),
            'independentMinRatio' => $independentRatios->isNotEmpty() ? (float) $independentRatios->min() : null,
            'independentMaxRatio' => $independentRatios->isNotEmpty() ? (float) $independentRatios->max() : null,
            'officialRatio' => $officialTest['ratioRustVsPhp'] ?? null,
            'testsWithGo' => $allTests->where('hasGo', true)->count(),
        ];

        $latestFetched = BenchmarkDataset::query()
            ->where('is_published', true)
            ->max('fetched_at');
        $fetchedAt = $latestFetched !== null ? CarbonImmutable::parse((string) $latestFetched, 'UTC') : null;

        $relatedArticles = Article::query()
            ->public()
            ->whereIn('slug', ['laravel-php-vs-go-vs-rust-crud-benchmark', 'benchmark-your-laravel-app-with-k6'])
            ->where('locale', $locale)
            ->get(['slug', 'track', 'content_type', 'title_bn', 'title_en', 'locale'])
            ->map(fn (Article $article) => [
                'title' => $locale === 'en' ? ($article->title_en ?: $article->title_bn) : $article->title_bn,
                'url' => $article->publicUrl($locale),
            ])
            ->values()
            ->all();

        return Inertia::render('data/benchmarks', [
            'locale' => $locale,
            'seo' => $seoService->forBenchmarks($locale, $fetchedAt?->toDateString())->toArray(),
            'lastUpdated' => [
                'at' => $fetchedAt?->toIso8601String(),
                'stale' => $fetchedAt !== null && $fetchedAt->lt(CarbonImmutable::now('UTC')->subHours(48)),
                'lastRunFailed' => false,
            ],
            'datasets' => $datasets,
            'filters' => $filters,
            'summary' => $summary,
            'relatedArticles' => $relatedArticles,
        ]);
    }

    public function exportCsv(Request $request): Response
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $filters = $this->resolveFilters($request);
        $datasets = $this->loadFilteredDatasets($filters, $locale);

        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, [
            'dataset',
            'compiler',
            'license',
            'license_url',
            'test_slug',
            'title',
            'author',
            'published_on',
            'source_url',
            'php_setup',
            'laravel_rust_req_s',
            'laravel_go_req_s',
            'laravel_php_req_s',
            'ratio_rust_vs_php',
            'ratio_go_vs_php',
            'ratio_is_minimum',
            'verification_status',
        ]);

        foreach ($datasets as $dataset) {
            foreach ($dataset['tests'] as $test) {
                $mainResults = collect($test['results'])->where('scenario', 'main');
                $rustVal = $mainResults->firstWhere('stack', 'laravel-rust')['value'] ?? null;
                $goVal = $mainResults->firstWhere('stack', 'laravel-go')['value'] ?? null;
                $phpVal = $mainResults->firstWhere('stack', 'laravel-php')['value'] ?? null;

                fputcsv($handle, [
                    $dataset['slug'],
                    $dataset['attribution']['compiler'] ?? 'DevPathshala',
                    $dataset['attribution']['license'] ?? '',
                    $dataset['attribution']['licenseUrl'] ?? '',
                    $test['slug'],
                    $test['title'],
                    $test['author'],
                    $test['publishedOn'] ?? '',
                    $test['sourceUrl'],
                    $test['phpSetup'] ?? '',
                    $rustVal,
                    $goVal,
                    $phpVal,
                    $test['ratioRustVsPhp'],
                    $test['ratioGoVsPhp'],
                    $test['ratioIsMinimum'] ? 'true' : 'false',
                    $test['verificationStatus'],
                ]);
            }
        }

        rewind($handle);
        $csv = (string) stream_get_contents($handle);
        fclose($handle);

        return response($csv, 200, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="devpathshala-benchmarks.csv"',
        ]);
    }

    public function exportJson(Request $request): JsonResponse
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';
        $filters = $this->resolveFilters($request);
        $datasets = $this->loadFilteredDatasets($filters, $locale);

        return response()->json([
            'exported_at' => CarbonImmutable::now('UTC')->toIso8601String(),
            'filters' => $filters,
            'datasets' => $datasets,
        ]);
    }

    /**
     * @return array{
     *     dataset: string|null,
     *     compare: 'rust-php'|'go-php'|'rust-go'|'all',
     *     metric: string,
     *     phpRuntime: string|null,
     *     sourceType: 'all'|'official'|'independent'|'vendor',
     *     sort: 'ratio'|'date'
     * }
     */
    private function resolveFilters(Request $request): array
    {
        $compare = (string) $request->query('compare', 'all');
        if (! in_array($compare, ['rust-php', 'go-php', 'rust-go', 'all'], true)) {
            $compare = 'all';
        }

        $metricRaw = (string) $request->query('metric', 'throughput');
        $metric = BenchmarkMetric::tryFrom($metricRaw)?->value ?? BenchmarkMetric::Throughput->value;

        $phpRuntimeRaw = $request->query('php_runtime');
        $phpRuntime = is_string($phpRuntimeRaw) && in_array($phpRuntimeRaw, ['octane-frankenphp', 'php-fpm'], true)
            ? $phpRuntimeRaw
            : null;

        $sourceType = (string) $request->query('source_type', 'all');
        if (! in_array($sourceType, ['all', 'official', 'independent', 'vendor'], true)) {
            $sourceType = 'all';
        }

        $sort = (string) $request->query('sort', 'ratio');
        if (! in_array($sort, ['ratio', 'date'], true)) {
            $sort = 'ratio';
        }

        $datasetRaw = $request->query('dataset');
        $dataset = is_string($datasetRaw) && trim($datasetRaw) !== '' ? trim($datasetRaw) : null;

        return [
            'dataset' => $dataset,
            'compare' => $compare,
            'metric' => $metric,
            'phpRuntime' => $phpRuntime,
            'sourceType' => $sourceType,
            'sort' => $sort,
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return list<array<string, mixed>>
     */
    private function loadFilteredDatasets(array $filters, string $locale): array
    {
        $datasets = BenchmarkDataset::query()
            ->where('is_published', true)
            ->with(['tests' => function ($query): void {
                $query->where('is_published', true)->with('results');
            }])
            ->orderBy('id')
            ->get();

        $output = [];

        foreach ($datasets as $dataset) {
            if ($dataset->origin === DatasetOrigin::Own && $dataset->tests->isEmpty()) {
                continue;
            }

            if ($filters['dataset'] !== null && $dataset->slug !== $filters['dataset']) {
                continue;
            }

            $filteredTests = $dataset->tests->filter(function (BenchmarkTest $test) use ($filters): bool {
                if ($filters['phpRuntime'] !== null && $test->php_runtime !== $filters['phpRuntime']) {
                    return false;
                }

                if ($filters['sourceType'] === 'official' && ! $test->is_official_laravel) {
                    return false;
                }

                if ($filters['sourceType'] === 'vendor' && ! $test->is_vendor) {
                    return false;
                }

                if ($filters['sourceType'] === 'independent' && ($test->is_official_laravel || $test->is_vendor)) {
                    return false;
                }

                $hasGo = $test->results->contains(fn ($r) => $r->stack->value === 'laravel-go');
                if (in_array($filters['compare'], ['go-php', 'rust-go'], true) && ! $hasGo) {
                    return false;
                }

                if ($filters['metric'] !== 'throughput') {
                    $hasMetric = $test->results->contains(fn ($r) => $r->metric->value === $filters['metric']);
                    if (! $hasMetric) {
                        return false;
                    }
                }

                return true;
            });

            $sortedTests = $filters['sort'] === 'date'
                ? $filteredTests->sortByDesc(fn (BenchmarkTest $t) => $t->published_on?->format('Y-m-d') ?? '0000-00-00')
                : $filteredTests->sortByDesc(fn (BenchmarkTest $t) => $t->ratio_rust_vs_php ?? 0.0);

            $mappedTests = $sortedTests->values()->map(function (BenchmarkTest $test) use ($locale): array {
                $hasGo = $test->results->contains(fn ($r) => $r->stack->value === 'laravel-go');

                return [
                    'slug' => $test->slug,
                    'title' => $test->title,
                    'author' => $test->author,
                    'publishedOn' => $test->published_on?->toDateString(),
                    'sourceUrl' => $test->source_url,
                    'historicalSourceUrl' => $test->historical_source_url,
                    'isOfficialLaravel' => $test->is_official_laravel,
                    'isVendor' => $test->is_vendor,
                    'phpRuntime' => $test->php_runtime,
                    'phpSetup' => $test->php_setup,
                    'machine' => $test->machine,
                    'workload' => $test->workload,
                    'caveat' => $locale === 'en' ? $test->caveat_en : ($test->caveat_bn ?: $test->caveat_en),
                    'ratioRustVsPhp' => $test->ratio_rust_vs_php,
                    'ratioGoVsPhp' => $test->ratio_go_vs_php,
                    'ratioIsMinimum' => $test->ratio_is_minimum,
                    'hasGo' => $hasGo,
                    'verificationStatus' => $test->verification_status,
                    'verificationNote' => $test->verification_note,
                    'results' => $test->results->map(fn ($r) => [
                        'scenario' => $r->scenario,
                        'stack' => $r->stack->value,
                        'metric' => $r->metric->value,
                        'value' => $r->value,
                        'unit' => $r->unit,
                        'isLowerBound' => $r->is_lower_bound,
                    ])->values()->all(),
                ];
            })->all();

            $output[] = [
                'slug' => $dataset->slug,
                'name' => $locale === 'en' ? $dataset->name_en : $dataset->name_bn,
                'origin' => $dataset->origin->value,
                'attribution' => $dataset->compiler_name !== null ? [
                    'compiler' => $dataset->compiler_name,
                    'compilerUrl' => (string) $dataset->compiler_url,
                    'license' => (string) $dataset->license,
                    'licenseUrl' => (string) $dataset->license_url,
                    'credit' => (string) ($locale === 'en' ? $dataset->attribution_en : $dataset->attribution_bn),
                    'changesNote' => (string) ($locale === 'en' ? $dataset->changes_note_en : $dataset->changes_note_bn),
                ] : null,
                'tests' => $mappedTests,
            ];
        }

        return $output;
    }
}
