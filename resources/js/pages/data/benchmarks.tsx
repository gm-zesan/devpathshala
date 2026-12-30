import { Link, router } from '@inertiajs/react';
import {
    ChevronDown,
    ChevronUp,
    Download,
    ExternalLink,
    Filter,
    RotateCcw,
} from 'lucide-react';
import { useState } from 'react';
import { DataTabs } from '@/components/data/DataTabs';
import { LastUpdatedBadge } from '@/components/data/LastUpdatedBadge';
import {
    MonoGroupedBarChart,
    type GroupedBarItem,
} from '@/components/data/PureMonoCharts';
import { Container } from '@/components/kb/container';
import { SeoHead } from '@/components/kb/seo-head';
import { useLocale } from '@/hooks/use-locale';
import type {
    BenchmarkMetric,
    BenchmarksPageProps,
    BenchmarkTest,
} from '@/types/data';

function formatNum(value: number): string {
    return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export default function BenchmarksPage({
    locale,
    seo,
    lastUpdated,
    datasets,
    filters,
    summary,
    relatedArticles,
}: BenchmarksPageProps) {
    const isEn = locale === 'en';
    const { localeUrl } = useLocale();
    const [viewMode, setViewMode] = useState<'ratio' | 'absolute'>('ratio');
    const [expandedSlugs, setExpandedSlugs] = useState<Record<string, boolean>>(
        {},
    );
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

    const activeDataset = datasets[0] ?? null;
    const allTests = datasets.flatMap((d) => d.tests);

    const applyFilter = (patch: Partial<BenchmarksPageProps['filters']>) => {
        const next = { ...filters, ...patch };
        const params: Record<string, string> = {};
        if (next.dataset) params.dataset = next.dataset;
        if (next.compare !== 'all') params.compare = next.compare;
        if (next.metric !== 'throughput') params.metric = next.metric;
        if (next.phpRuntime) params.php_runtime = next.phpRuntime;
        if (next.sourceType !== 'all') params.source_type = next.sourceType;
        if (next.sort !== 'ratio') params.sort = next.sort;

        router.get(localeUrl('/benchmarks'), params, {
            preserveScroll: true,
            preserveState: true,
        });
    };

    const resetFilters = () => {
        router.get(localeUrl('/benchmarks'), {}, { preserveScroll: true });
    };

    const toggleRow = (slug: string) => {
        setExpandedSlugs((prev) => ({ ...prev, [slug]: !prev[slug] }));
    };

    const exportParams = new URLSearchParams();
    if (filters.dataset) exportParams.set('dataset', filters.dataset);
    if (filters.compare !== 'all') exportParams.set('compare', filters.compare);
    if (filters.metric !== 'throughput') exportParams.set('metric', filters.metric);
    if (filters.phpRuntime) exportParams.set('php_runtime', filters.phpRuntime);
    if (filters.sourceType !== 'all')
        exportParams.set('source_type', filters.sourceType);
    if (filters.sort !== 'ratio') exportParams.set('sort', filters.sort);
    const exportQs = exportParams.toString() ? `?${exportParams.toString()}` : '';

    const isThroughput = filters.metric === 'throughput';
    const chartItems: GroupedBarItem[] = allTests.map((test) => {
        const relevantResults = test.results.filter(
            (r) => r.metric === filters.metric,
        );
        const pickVal = (stack: 'laravel-rust' | 'laravel-go' | 'laravel-php') => {
            const match =
                relevantResults.find(
                    (r) => r.stack === stack && r.scenario === 'main',
                ) ?? relevantResults.find((r) => r.stack === stack);
            return match ?? null;
        };

        const rust = pickVal('laravel-rust');
        const go = pickVal('laravel-go');
        const php = pickVal('laravel-php');

        if (isThroughput && viewMode === 'ratio') {
            return {
                id: test.slug,
                label: test.author,
                sublabel: test.publishedOn ?? undefined,
                values: [
                    {
                        stack: 'laravel-rust',
                        label: 'Rust / PHP',
                        value: test.ratioRustVsPhp,
                        displayValue:
                            test.ratioRustVsPhp !== null
                                ? test.ratioIsMinimum
                                    ? isEn
                                        ? `at least ${test.ratioRustVsPhp}x`
                                        : `কমপক্ষে ${test.ratioRustVsPhp}x`
                                    : `${test.ratioRustVsPhp}x`
                                : isEn
                                  ? 'not reported'
                                  : 'তথ্য নেই',
                        isMinimum: test.ratioIsMinimum,
                    },
                    {
                        stack: 'laravel-go',
                        label: 'Go / PHP',
                        value: test.ratioGoVsPhp,
                        displayValue:
                            test.ratioGoVsPhp !== null
                                ? `${test.ratioGoVsPhp}x`
                                : isEn
                                  ? 'Go: not reported'
                                  : 'Go: তথ্য নেই',
                    },
                    {
                        stack: 'laravel-php',
                        label: 'PHP baseline',
                        value: 1,
                        displayValue: '1.0x',
                    },
                ],
            };
        }

        const unit = rust?.unit ?? go?.unit ?? php?.unit ?? 'req/s';
        return {
            id: test.slug,
            label: test.author,
            sublabel: test.publishedOn ?? undefined,
            values: [
                {
                    stack: 'laravel-rust',
                    label: 'Laravel Rust',
                    value: rust?.value ?? null,
                    displayValue:
                        rust !== null
                            ? `${formatNum(rust.value)} ${unit}`
                            : isEn
                              ? 'not reported'
                              : 'তথ্য নেই',
                },
                {
                    stack: 'laravel-go',
                    label: 'Laravel Go',
                    value: go?.value ?? null,
                    displayValue:
                        go !== null
                            ? `${formatNum(go.value)} ${unit}`
                            : isEn
                              ? 'Go: not reported'
                              : 'Go: তথ্য নেই',
                },
                {
                    stack: 'laravel-php',
                    label: 'Laravel PHP',
                    value: php?.value ?? null,
                    displayValue:
                        php !== null
                            ? `${formatNum(php.value)} ${unit}`
                            : isEn
                              ? 'not reported'
                              : 'তথ্য নেই',
                },
            ],
        };
    });

    const officialTest: BenchmarkTest | undefined = allTests.find(
        (t) => t.isOfficialLaravel,
    );

    const filterControls = (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {datasets.length > 1 && (
                <label className="block space-y-1">
                    <span className="font-mono text-[11px] text-zinc-500 uppercase">
                        {isEn ? 'Dataset' : 'ডেটাসেট'}
                    </span>
                    <select
                        value={filters.dataset ?? ''}
                        onChange={(e) =>
                            applyFilter({ dataset: e.target.value || null })
                        }
                        className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                    >
                        <option value="">
                            {isEn ? 'All datasets' : 'সব ডেটাসেট'}
                        </option>
                        {datasets.map((ds) => (
                            <option key={ds.slug} value={ds.slug}>
                                {ds.name}
                            </option>
                        ))}
                    </select>
                </label>
            )}

            <label className="block space-y-1">
                <span className="font-mono text-[11px] text-zinc-500 uppercase">
                    {isEn ? 'Comparison' : 'তুলনা'}
                </span>
                <select
                    value={filters.compare}
                    onChange={(e) =>
                        applyFilter({
                            compare: e.target
                                .value as BenchmarksPageProps['filters']['compare'],
                        })
                    }
                    className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                    <option value="all">
                        {isEn ? 'All stacks' : 'সবগুলো'}
                    </option>
                    <option value="rust-php">Rust vs PHP</option>
                    <option value="go-php">Go vs PHP</option>
                    <option value="rust-go">Rust vs Go</option>
                </select>
            </label>

            <label className="block space-y-1">
                <span className="font-mono text-[11px] text-zinc-500 uppercase">
                    {isEn ? 'Metric' : 'মেট্রিক'}
                </span>
                <select
                    value={filters.metric}
                    onChange={(e) =>
                        applyFilter({
                            metric: e.target.value as BenchmarkMetric,
                        })
                    }
                    className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                    <option value="throughput">Throughput (req/s)</option>
                    <option value="latency_p50">Latency p50 (ms)</option>
                    <option value="latency_p95">Latency p95 (ms)</option>
                    <option value="latency_p99">Latency p99 (ms)</option>
                    <option value="memory_peak">Peak Memory (MB/MiB)</option>
                    <option value="cpu">CPU (%)</option>
                </select>
            </label>

            <label className="block space-y-1">
                <span className="font-mono text-[11px] text-zinc-500 uppercase">
                    {isEn ? 'PHP Runtime' : 'PHP রানটাইম'}
                </span>
                <select
                    value={filters.phpRuntime ?? ''}
                    onChange={(e) =>
                        applyFilter({ phpRuntime: e.target.value || null })
                    }
                    className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                    <option value="">{isEn ? 'All' : 'সব'}</option>
                    <option value="octane-frankenphp">
                        Octane on FrankenPHP
                    </option>
                    <option value="php-fpm">PHP-FPM</option>
                </select>
            </label>

            <label className="block space-y-1">
                <span className="font-mono text-[11px] text-zinc-500 uppercase">
                    {isEn ? 'Source type' : 'উৎসের ধরন'}
                </span>
                <select
                    value={filters.sourceType}
                    onChange={(e) =>
                        applyFilter({
                            sourceType: e.target
                                .value as BenchmarksPageProps['filters']['sourceType'],
                        })
                    }
                    className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                    <option value="all">{isEn ? 'All' : 'সব'}</option>
                    <option value="official">
                        {isEn ? 'Official Laravel' : 'অফিশিয়াল Laravel'}
                    </option>
                    <option value="independent">
                        {isEn ? 'Independent' : 'স্বতন্ত্র'}
                    </option>
                    <option value="vendor">
                        {isEn ? 'Vendor' : 'ভেন্ডর'}
                    </option>
                </select>
            </label>

            <label className="block space-y-1">
                <span className="font-mono text-[11px] text-zinc-500 uppercase">
                    {isEn ? 'Sort' : 'সাজানো'}
                </span>
                <select
                    value={filters.sort}
                    onChange={(e) =>
                        applyFilter({
                            sort: e.target
                                .value as BenchmarksPageProps['filters']['sort'],
                        })
                    }
                    className="w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                    <option value="ratio">
                        {isEn ? 'Highest ratio' : 'সর্বোচ্চ অনুপাত'}
                    </option>
                    <option value="date">
                        {isEn ? 'Newest first' : 'সর্বশেষ তারিখ'}
                    </option>
                </select>
            </label>
        </div>
    );

    return (
        <>
            <SeoHead seo={seo} />
            <Container className="py-10 sm:py-12">
                <DataTabs active="benchmarks" />

                <header className="mb-8 space-y-4">
                    <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
                        {isEn
                            ? 'Benchmarks: Laravel PHP, Go and Rust side by side'
                            : 'বেঞ্চমার্ক: Laravel PHP, Go আর Rust পাশাপাশি'}
                    </h1>
                    <p className="max-w-3xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {isEn
                            ? 'Many people have tested how many requests PHP, Go and Rust handle for the same work. This page gathers those public tests, each with its machine, workload and limits. Instead of memorizing numbers, look at how each test was run.'
                            : 'একই কাজ PHP, Go আর Rust-এ লিখে কে কত request সামলাতে পারে, তা নিয়ে অনেকেই test চালিয়েছেন। এখানে সেই public test গুলো এক জায়গায়, প্রতিটির machine, workload আর সীমাবদ্ধতা সহ। সংখ্যা মুখস্থ না করে কোন test কীভাবে চালানো হয়েছিল, সেটা বুঝে নাও।'}
                    </p>
                    <LastUpdatedBadge lastUpdated={lastUpdated} locale={locale} />
                </header>

                {datasets.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200 p-8 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                        {isEn
                            ? 'Benchmark data has not been added yet.'
                            : 'বেঞ্চমার্ক ডেটা এখনো যোগ করা হয়নি।'}
                    </div>
                ) : (
                    <div className="space-y-10">
                        {/* Key facts strip */}
                        <section
                            aria-label={isEn ? 'Key facts' : 'মূল তথ্য'}
                            className="grid grid-cols-2 gap-3 sm:grid-cols-4"
                        >
                            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                                <div className="font-mono text-xs text-zinc-500">
                                    {isEn ? 'Public tests' : 'মোট টেস্ট'}
                                </div>
                                <div className="mt-1 font-mono text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                                    {summary.testCount}
                                </div>
                            </div>
                            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                                <div className="font-mono text-xs text-zinc-500">
                                    {isEn
                                        ? 'Independent Rust/PHP'
                                        : 'স্বতন্ত্র Rust/PHP'}
                                </div>
                                <div className="mt-1 font-mono text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                                    {summary.independentMinRatio !== null &&
                                    summary.independentMaxRatio !== null
                                        ? `${summary.independentMinRatio}x - ${summary.independentMaxRatio}x`
                                        : '-'}
                                </div>
                            </div>
                            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                                <div className="font-mono text-xs text-zinc-500">
                                    {isEn
                                        ? 'Official Laravel'
                                        : 'অফিশিয়াল Laravel'}
                                </div>
                                <div className="mt-1 font-mono text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                                    {summary.officialRatio !== null
                                        ? `${summary.officialRatio}x`
                                        : '-'}
                                </div>
                            </div>
                            <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                                <div className="font-mono text-xs text-zinc-500">
                                    {isEn
                                        ? 'Include Laravel Go'
                                        : 'Laravel Go আছে'}
                                </div>
                                <div className="mt-1 font-mono text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                                    {summary.testsWithGo}
                                </div>
                            </div>
                        </section>

                        {/* Filters */}
                        <section aria-label={isEn ? 'Filters' : 'ফিল্টার'}>
                            <div className="mb-3 flex items-center justify-between md:hidden">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setMobileFiltersOpen((prev) => !prev)
                                    }
                                    className="inline-flex items-center gap-2 rounded-md border border-zinc-200 px-3 py-1.5 text-sm font-medium dark:border-zinc-800"
                                >
                                    <Filter className="size-4" />
                                    <span>
                                        {isEn ? 'Filters' : 'ফিল্টার'}
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-500 hover:text-zinc-950 dark:hover:text-white"
                                >
                                    <RotateCcw className="size-3.5" />
                                    <span>{isEn ? 'Reset' : 'রিসেট'}</span>
                                </button>
                            </div>

                            <div
                                className={`rounded-xl border border-zinc-200 p-4 dark:border-zinc-800 ${
                                    mobileFiltersOpen ? 'block' : 'hidden md:block'
                                }`}
                            >
                                {filterControls}
                            </div>
                        </section>

                        {allTests.length === 0 ? (
                            <div className="rounded-xl border border-zinc-200 p-8 text-center dark:border-zinc-800">
                                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                                    {isEn
                                        ? 'No tests match these filters. Try changing them.'
                                        : 'এই ফিল্টারে কোনো test পাওয়া যায়নি। ফিল্টার বদলে দেখো।'}
                                </p>
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="mt-4 inline-flex items-center gap-2 rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                                >
                                    <RotateCcw className="size-3.5" />
                                    <span>
                                        {isEn
                                            ? 'Reset filters'
                                            : 'ফিল্টার রিসেট করো'}
                                    </span>
                                </button>
                            </div>
                        ) : (
                            <>
                                {/* Chart mode toggle & main chart */}
                                <section className="space-y-3">
                                    {isThroughput && (
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div className="inline-flex rounded-lg border border-zinc-200 p-0.5 dark:border-zinc-800">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setViewMode('ratio')
                                                    }
                                                    className={`rounded-md px-3 py-1 text-xs font-medium ${
                                                        viewMode === 'ratio'
                                                            ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                                                            : 'text-zinc-600 dark:text-zinc-400'
                                                    }`}
                                                >
                                                    {isEn
                                                        ? 'Times faster than Laravel PHP'
                                                        : 'Laravel PHP-র তুলনায় কত গুণ'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setViewMode('absolute')
                                                    }
                                                    className={`rounded-md px-3 py-1 text-xs font-medium ${
                                                        viewMode === 'absolute'
                                                            ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                                                            : 'text-zinc-600 dark:text-zinc-400'
                                                    }`}
                                                >
                                                    {isEn
                                                        ? 'Per-test req/s'
                                                        : 'প্রতি টেস্টের req/s'}
                                                </button>
                                            </div>

                                            <p className="font-mono text-xs text-zinc-500">
                                                {isEn
                                                    ? 'At least markers mean Rust hit the load script ceiling.'
                                                    : 'কমপক্ষে চিহ্ন মানে Rust লোড স্ক্রিপ্টের সর্বোচ্চ সীমায় পৌঁছে গিয়েছিল।'}
                                            </p>
                                        </div>
                                    )}

                                    <MonoGroupedBarChart
                                        title={
                                            isThroughput && viewMode === 'ratio'
                                                ? isEn
                                                    ? 'Relative speedup within each test (against Laravel PHP = 1x)'
                                                    : 'প্রতিটি টেস্টের ভেতরে আপেক্ষিক গতি (Laravel PHP = 1x)'
                                                : `${filters.metric} (${isEn ? 'per test' : 'প্রতি টেস্ট'})`
                                        }
                                        ariaLabel={
                                            isEn
                                                ? 'Benchmark comparison chart'
                                                : 'বেঞ্চমার্ক তুলনা চার্ট'
                                        }
                                        items={chartItems}
                                        unit={
                                            isThroughput && viewMode === 'ratio'
                                                ? 'ratio (x)'
                                                : filters.metric === 'throughput'
                                                  ? 'req/s'
                                                  : filters.metric === 'cpu'
                                                    ? '%'
                                                    : 'ms'
                                        }
                                        locale={locale}
                                        lowerIsBetter={!isThroughput}
                                    />
                                </section>

                                {/* Expandable test list */}
                                <section className="space-y-3">
                                    <h2 className="text-xl font-semibold text-zinc-950 dark:text-white">
                                        {isEn
                                            ? 'Every test with setup and caveats'
                                            : 'প্রতিটি টেস্টের সেটআপ ও সীমাবদ্ধতা'}
                                    </h2>

                                    <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                                        {allTests.map((test) => {
                                            const expanded = Boolean(
                                                expandedSlugs[test.slug],
                                            );
                                            const mainResults =
                                                test.results.filter(
                                                    (r) => r.scenario === 'main',
                                                );
                                            const rustMain =
                                                mainResults.find(
                                                    (r) =>
                                                        r.stack ===
                                                        'laravel-rust',
                                                )?.value ?? null;
                                            const goMain =
                                                mainResults.find(
                                                    (r) =>
                                                        r.stack === 'laravel-go',
                                                )?.value ?? null;
                                            const phpMain =
                                                mainResults.find(
                                                    (r) =>
                                                        r.stack === 'laravel-php',
                                                )?.value ?? null;

                                            return (
                                                <div
                                                    key={test.slug}
                                                    className="p-4 sm:p-5"
                                                >
                                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                                        <div className="space-y-1">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <span className="font-semibold text-zinc-950 dark:text-white">
                                                                    {test.author}
                                                                </span>
                                                                {test.isOfficialLaravel && (
                                                                    <span className="rounded border border-zinc-950 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase dark:border-white">
                                                                        Official
                                                                    </span>
                                                                )}
                                                                {test.isVendor && (
                                                                    <span className="rounded border border-zinc-300 px-1.5 py-0.5 font-mono text-[10px] text-zinc-600 uppercase dark:border-zinc-700 dark:text-zinc-400">
                                                                        vendor
                                                                    </span>
                                                                )}
                                                                {test.publishedOn && (
                                                                    <span className="font-mono text-xs text-zinc-500">
                                                                        {
                                                                            test.publishedOn
                                                                        }
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-sm text-zinc-600 dark:text-zinc-400">
                                                                {test.title}
                                                            </p>
                                                        </div>

                                                        <div className="flex items-center gap-3">
                                                            <div className="text-right font-mono text-xs tabular-nums">
                                                                <div className="font-semibold text-zinc-950 dark:text-white">
                                                                    {test.ratioRustVsPhp !==
                                                                    null
                                                                        ? test.ratioIsMinimum
                                                                            ? isEn
                                                                                ? `at least ${test.ratioRustVsPhp}x`
                                                                                : `কমপক্ষে ${test.ratioRustVsPhp}x`
                                                                            : `${test.ratioRustVsPhp}x`
                                                                        : '-'}
                                                                </div>
                                                                <div className="text-zinc-500">
                                                                    Rust/PHP
                                                                </div>
                                                            </div>

                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    toggleRow(
                                                                        test.slug,
                                                                    )
                                                                }
                                                                aria-expanded={
                                                                    expanded
                                                                }
                                                                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-2.5 py-1.5 font-mono text-xs hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
                                                            >
                                                                <span>
                                                                    {expanded
                                                                        ? isEn
                                                                            ? 'Hide'
                                                                            : 'বন্ধ'
                                                                        : isEn
                                                                          ? 'Details'
                                                                          : 'বিস্তারিত'}
                                                                </span>
                                                                {expanded ? (
                                                                    <ChevronUp className="size-3.5" />
                                                                ) : (
                                                                    <ChevronDown className="size-3.5" />
                                                                )}
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs text-zinc-600 tabular-nums dark:text-zinc-400">
                                                        <span>
                                                            Rust:{' '}
                                                            {rustMain !== null
                                                                ? `${formatNum(rustMain)} req/s`
                                                                : '-'}
                                                        </span>
                                                        <span>
                                                            Go:{' '}
                                                            {goMain !== null
                                                                ? `${formatNum(goMain)} req/s`
                                                                : isEn
                                                                  ? 'not reported'
                                                                  : 'তথ্য নেই'}
                                                        </span>
                                                        <span>
                                                            PHP:{' '}
                                                            {phpMain !== null
                                                                ? `${formatNum(phpMain)} req/s`
                                                                : '-'}
                                                        </span>
                                                        {test.phpSetup && (
                                                            <span>
                                                                Setup:{' '}
                                                                {test.phpSetup}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {expanded && (
                                                        <div className="mt-4 space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-900">
                                                            {test.machine && (
                                                                <p>
                                                                    <strong className="font-mono text-xs uppercase">
                                                                        Machine:
                                                                    </strong>{' '}
                                                                    {
                                                                        test.machine
                                                                    }
                                                                </p>
                                                            )}
                                                            {test.workload && (
                                                                <p>
                                                                    <strong className="font-mono text-xs uppercase">
                                                                        Workload:
                                                                    </strong>{' '}
                                                                    {
                                                                        test.workload
                                                                    }
                                                                </p>
                                                            )}
                                                            {test.caveat && (
                                                                <p>
                                                                    <strong className="font-mono text-xs uppercase">
                                                                        Caveat:
                                                                    </strong>{' '}
                                                                    {
                                                                        test.caveat
                                                                    }
                                                                </p>
                                                            )}
                                                            <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-xs">
                                                                <span className="rounded border border-zinc-300 px-2 py-0.5 dark:border-zinc-700">
                                                                    {
                                                                        test.verificationStatus
                                                                    }
                                                                </span>
                                                                <a
                                                                    href={
                                                                        test.sourceUrl
                                                                    }
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center gap-1 underline hover:text-zinc-950 dark:hover:text-white"
                                                                >
                                                                    <span>
                                                                        {isEn
                                                                            ? 'Original source'
                                                                            : 'মূল সোর্স'}
                                                                    </span>
                                                                    <ExternalLink className="size-3" />
                                                                </a>
                                                                {test.historicalSourceUrl && (
                                                                    <a
                                                                        href={
                                                                            test.historicalSourceUrl
                                                                        }
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="inline-flex items-center gap-1 underline"
                                                                    >
                                                                        <span>
                                                                            Historical
                                                                            commit
                                                                        </span>
                                                                        <ExternalLink className="size-3" />
                                                                    </a>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </section>

                                {/* Official Laravel latency/CPU/RAM section */}
                                {officialTest && (
                                    <section className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
                                        <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
                                            {isEn
                                                ? "Laravel's own benchmark detail (peak & steady 50 req/s)"
                                                : 'Laravel-এর নিজস্ব বেঞ্চমার্ক বিস্তারিত (peak ও steady 50 req/s)'}
                                        </h2>
                                        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                                            {isEn
                                                ? 'At low load, latency is similar. The difference shows up under heavy traffic and in CPU and memory use.'
                                                : 'কম load-এ latency প্রায় একই থাকে। পার্থক্য বেশি দেখা যায় বেশি traffic-এ, CPU আর memory ব্যবহারে।'}
                                        </p>

                                        <div className="mt-4 overflow-x-auto">
                                            <table className="w-full border-collapse text-left text-sm">
                                                <thead>
                                                    <tr className="border-b border-zinc-200 font-mono text-xs text-zinc-500 dark:border-zinc-800">
                                                        <th className="py-2 pr-4">
                                                            Scenario / Metric
                                                        </th>
                                                        <th className="py-2 px-3">
                                                            Laravel Rust
                                                        </th>
                                                        <th className="py-2 px-3">
                                                            Laravel Go
                                                        </th>
                                                        <th className="py-2 pl-3">
                                                            Laravel PHP
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-zinc-100 font-mono text-xs tabular-nums dark:divide-zinc-900">
                                                    {['peak', 'steady-50'].map(
                                                        (scenario) =>
                                                            [
                                                                'latency_p50',
                                                                'latency_p95',
                                                                'latency_p99',
                                                                'memory_peak',
                                                                'cpu',
                                                            ].map((metric) => {
                                                                const rows =
                                                                    officialTest.results.filter(
                                                                        (r) =>
                                                                            r.scenario ===
                                                                                scenario &&
                                                                            r.metric ===
                                                                                metric,
                                                                    );
                                                                if (
                                                                    rows.length ===
                                                                    0
                                                                )
                                                                    return null;
                                                                const getVal = (
                                                                    stack: string,
                                                                ) => {
                                                                    const found =
                                                                        rows.find(
                                                                            (
                                                                                r,
                                                                            ) =>
                                                                                r.stack ===
                                                                                stack,
                                                                        );
                                                                    return found
                                                                        ? `${formatNum(found.value)} ${found.unit}`
                                                                        : '-';
                                                                };
                                                                return (
                                                                    <tr
                                                                        key={`${scenario}-${metric}`}
                                                                    >
                                                                        <td className="py-2 pr-4 font-sans font-medium text-zinc-900 dark:text-zinc-100">
                                                                            {
                                                                                scenario
                                                                            }{' '}
                                                                            ·{' '}
                                                                            {
                                                                                metric
                                                                            }
                                                                        </td>
                                                                        <td className="py-2 px-3">
                                                                            {getVal(
                                                                                'laravel-rust',
                                                                            )}
                                                                        </td>
                                                                        <td className="py-2 px-3">
                                                                            {getVal(
                                                                                'laravel-go',
                                                                            )}
                                                                        </td>
                                                                        <td className="py-2 pl-3">
                                                                            {getVal(
                                                                                'laravel-php',
                                                                            )}
                                                                        </td>
                                                                    </tr>
                                                                );
                                                            }),
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    </section>
                                )}
                            </>
                        )}

                        {/* How to read + related articles */}
                        {relatedArticles.length > 0 && (
                            <section className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
                                <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
                                    {isEn
                                        ? 'How to read these numbers'
                                        : 'এই সংখ্যাগুলো কীভাবে পড়বে'}
                                </h2>
                                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                                    {isEn
                                        ? 'Read our step-by-step guides on benchmark methodology and running your own k6 load tests.'
                                        : 'বেঞ্চমার্কের পদ্ধতি বুঝতে আর নিজের অ্যাপ k6 দিয়ে মাপতে আমাদের গাইডগুলো পড়ে দেখো।'}
                                </p>
                                <ul className="mt-3 space-y-2 text-sm">
                                    {relatedArticles.map((art) => (
                                        <li key={art.url}>
                                            <Link
                                                href={art.url}
                                                className="font-medium underline hover:text-zinc-950 dark:hover:text-white"
                                            >
                                                {art.title}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}

                        {/* Attribution & Downloads */}
                        <footer className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-200 p-6 sm:flex-row sm:items-center dark:border-zinc-800">
                            <div className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                                {activeDataset?.attribution && (
                                    <>
                                        <p>{activeDataset.attribution.credit}</p>
                                        <p>
                                            {
                                                activeDataset.attribution
                                                    .changesNote
                                            }
                                        </p>
                                        <p className="font-mono">
                                            <a
                                                href={
                                                    activeDataset.attribution
                                                        .compilerUrl
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="underline"
                                            >
                                                rustlaravel.com
                                            </a>{' '}
                                            ·{' '}
                                            <a
                                                href={
                                                    activeDataset.attribution
                                                        .licenseUrl
                                                }
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="underline"
                                            >
                                                {
                                                    activeDataset.attribution
                                                        .license
                                                }
                                            </a>
                                        </p>
                                    </>
                                )}
                            </div>

                            <div className="flex shrink-0 flex-wrap gap-2">
                                <a
                                    href={`${localeUrl('/benchmarks/export.csv')}${exportQs}`}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 px-3 py-1.5 font-mono text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                                >
                                    <Download className="size-3.5" />
                                    <span>CSV</span>
                                </a>
                                <a
                                    href={`${localeUrl('/benchmarks/export.json')}${exportQs}`}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 px-3 py-1.5 font-mono text-xs font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
                                >
                                    <Download className="size-3.5" />
                                    <span>JSON</span>
                                </a>
                            </div>
                        </footer>
                    </div>
                )}
            </Container>
        </>
    );
}
