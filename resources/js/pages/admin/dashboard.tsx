import { Head, Link } from '@inertiajs/react';
import {
    Activity,
    ArrowRight,
    BookText,
    Clock,
    Eye,
    FolderTree,
    Lightbulb,
    RefreshCw,
} from 'lucide-react';
import { toBanglaDigits } from '@/components/kb/track-accent';
import type { TrackSummary } from '@/types/kb';

type RecentArticleRow = {
    id: number;
    slug: string;
    title_bn: string;
    track_bn: string;
    content_type_bn: string;
    effective_status: string;
    effective_status_bn: string;
    framework_version: string | null;
    verified_at: string | null;
    public_url: string;
};

function statusDotClass(status: string): string {
    if (status === 'verified' || status === 'published') {
        return 'bg-emerald-500';
    }
    if (status === 'draft' || status === 'needs-update') {
        return 'bg-amber-500';
    }

    return 'bg-zinc-400';
}

export default function AdminDashboard({
    stats,
    trackProgress = [],
    recentArticles = [],
    lastSync = null,
}: {
    stats: {
        articlesCount: number;
        quickTipsCount: number;
        publicListedCount: number;
        plannedLessonsCount: number;
        ftsCount: number;
        searchHealthy: boolean;
    };
    statusCounts?: Record<string, { label_bn: string; count: number }>;
    trackCounts?: Record<string, { label_bn: string; count: number }>;
    trackProgress?: TrackSummary[];
    recentArticles?: RecentArticleRow[];
    lastSync?: {
        id: number;
        trigger: string;
        status: string;
        status_bn: string;
        files_seen: number;
        warning_count: number;
        error_count: number;
        duration_ms: number;
        finished_at_dhaka: string | null;
    } | null;
}) {
    const totalCurriculumLessons = trackProgress.reduce(
        (acc, t) => acc + t.total_count,
        0,
    );
    const totalVerifiedLessons = trackProgress.reduce(
        (acc, t) => acc + t.verified_count,
        0,
    );
    const curriculumPercent =
        totalCurriculumLessons > 0
            ? Math.round((totalVerifiedLessons / totalCurriculumLessons) * 100)
            : 0;
    const ftsPercent =
        stats.publicListedCount > 0
            ? Math.min(
                  100,
                  Math.round((stats.ftsCount / stats.publicListedCount) * 100),
              )
            : 100;
    const articlesPercent =
        stats.articlesCount + stats.plannedLessonsCount > 0
            ? Math.round(
                  (stats.articlesCount /
                      (stats.articlesCount + stats.plannedLessonsCount)) *
                      100,
              )
            : 100;

    return (
        <>
            <Head title="Admin ড্যাশবোর্ড">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-8">
                {/* Page title */}
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                            ড্যাশবোর্ড ওভারভিউ
                        </h1>
                        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                            DevPathshala কনটেন্ট সিঙ্ক, ট্র্যাক অগ্রগতি এবং সার্চ
                            ইনডেক্সের সারসংক্ষেপ।
                        </p>
                    </div>
                    <Link
                        href="/admin/sync"
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 text-[13px] font-medium text-zinc-800 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-800"
                    >
                        <RefreshCw className="size-3.5" />
                        <span>Sync ম্যানেজার</span>
                    </Link>
                </header>

                {/* 4-column KPI strip */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                গাইড ও আর্টিকেল
                            </span>
                            <BookText className="size-4 text-zinc-400 dark:text-zinc-500" />
                        </div>
                        <p className="mt-3 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {toBanglaDigits(stats.articlesCount)}
                        </p>
                        <div className="mt-3 space-y-1.5">
                            <p className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                {toBanglaDigits(stats.articlesCount)}/
                                {toBanglaDigits(
                                    stats.articlesCount +
                                        stats.plannedLessonsCount,
                                )}{' '}
                                প্রকাশিত
                            </p>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                                <div
                                    className="h-full rounded-full bg-teal-600 dark:bg-teal-400"
                                    style={{ width: `${articlesPercent}%` }}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                Quick Tips
                            </span>
                            <Lightbulb className="size-4 text-zinc-400 dark:text-zinc-500" />
                        </div>
                        <p className="mt-3 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {toBanglaDigits(stats.quickTipsCount)}
                        </p>
                        <div className="mt-3 space-y-1.5">
                            <p className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                সবগুলো ক্যাটাগরিভুক্ত ও সক্রিয়
                            </p>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                                <div className="h-full w-full rounded-full bg-teal-600 dark:bg-teal-400" />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                কারিকুলাম অগ্রগতি
                            </span>
                            <Clock className="size-4 text-zinc-400 dark:text-zinc-500" />
                        </div>
                        <p className="mt-3 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {toBanglaDigits(curriculumPercent)}%
                        </p>
                        <div className="mt-3 space-y-1.5">
                            <p className="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                {toBanglaDigits(stats.plannedLessonsCount)}টি
                                লেসন পরিকল্পিত
                            </p>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                                <div
                                    className="h-full rounded-full bg-teal-600 dark:bg-teal-400"
                                    style={{ width: `${curriculumPercent}%` }}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                সার্চ ইনডেক্স (FTS5)
                            </span>
                            <Activity className="size-4 text-zinc-400 dark:text-zinc-500" />
                        </div>
                        <p className="mt-3 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {toBanglaDigits(stats.ftsCount)} /{' '}
                            {toBanglaDigits(stats.publicListedCount)}
                        </p>
                        <div className="mt-3 space-y-1.5">
                            <p className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                                <span
                                    className={`inline-block size-1.5 rounded-full ${
                                        stats.searchHealthy
                                            ? 'bg-emerald-500'
                                            : 'bg-amber-500'
                                    }`}
                                />
                                <span>
                                    {stats.searchHealthy
                                        ? 'ইনডেক্স সিঙ্ক করা আছে'
                                        : 'রিবিল্ড প্রয়োজন'}
                                </span>
                            </p>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                                <div
                                    className="h-full rounded-full bg-teal-600 dark:bg-teal-400"
                                    style={{ width: `${ftsPercent}%` }}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                {/* Balanced 2-column grid */}
                <section className="grid gap-6 xl:grid-cols-12">
                    {/* Left 8 cols: Recent Guides activity table */}
                    <div className="xl:col-span-8">
                        <div className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/40">
                            <div className="flex items-center justify-between border-b border-zinc-200/80 px-5 py-4 dark:border-zinc-800">
                                <div>
                                    <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
                                        সাম্প্রতিক গাইডসমূহ
                                    </h2>
                                    <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                        সর্বশেষ যাচাইকৃত ও আপডেট করা গাইড তালিকা
                                    </p>
                                </div>
                                <Link
                                    href="/admin/articles"
                                    className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                                >
                                    <span>সব দেখো</span>
                                    <ArrowRight className="size-3.5" />
                                </Link>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead className="border-b border-zinc-200/80 bg-zinc-50/70 text-[11px] font-medium tracking-wider text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
                                        <tr>
                                            <th className="px-4 py-3">গাইড</th>
                                            <th className="px-4 py-3">ট্র্যাক</th>
                                            <th className="px-4 py-3">স্ট্যাটাস</th>
                                            <th className="px-4 py-3">যাচাই</th>
                                            <th className="px-4 py-3 text-right">
                                                অ্যাকশন
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                                        {recentArticles.map((article) => (
                                            <tr
                                                key={article.id}
                                                className="group transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                                            >
                                                <td className="px-4 py-3.5">
                                                    <Link
                                                        href={`/admin/articles/${article.id}`}
                                                        className="font-medium text-zinc-900 hover:text-teal-700 dark:text-zinc-100 dark:hover:text-teal-400"
                                                    >
                                                        {article.title_bn}
                                                    </Link>
                                                    <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                                                        {article.slug}
                                                    </p>
                                                </td>
                                                <td className="px-4 py-3.5 text-xs text-zinc-600 dark:text-zinc-400">
                                                    {article.track_bn}
                                                </td>
                                                <td className="px-4 py-3.5 text-xs text-zinc-700 dark:text-zinc-300">
                                                    <span className="inline-flex items-center gap-2">
                                                        <span
                                                            className={`inline-block size-1.5 rounded-full ${statusDotClass(article.effective_status)}`}
                                                        />
                                                        <span>
                                                            {
                                                                article.effective_status_bn
                                                            }
                                                        </span>
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3.5 font-mono text-[13px] text-zinc-500 tabular-nums">
                                                    {article.verified_at ?? '-'}
                                                </td>
                                                <td className="px-4 py-3.5 text-right">
                                                    <Link
                                                        href={`/admin/articles/${article.id}/edit`}
                                                        className="text-xs font-medium text-zinc-500 opacity-70 transition-opacity group-hover:opacity-100 hover:text-teal-700 dark:text-zinc-400 dark:hover:text-teal-400"
                                                    >
                                                        এডিট
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* Right 4 cols: Track Completion Progress + Quick Actions + Last Sync */}
                    <div className="space-y-6 xl:col-span-4">
                        <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                            <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
                                ট্র্যাক সম্পূর্ণতা
                            </h2>
                            <div className="mt-4 space-y-4">
                                {trackProgress.map((track) => {
                                    const pct =
                                        track.total_count > 0
                                            ? Math.round(
                                                  (track.verified_count /
                                                      track.total_count) *
                                                      100,
                                              )
                                            : 0;

                                    return (
                                        <div key={track.slug}>
                                            <div className="mb-1.5 flex items-center justify-between text-xs">
                                                <span className="font-medium text-zinc-800 dark:text-zinc-200">
                                                    {track.title_bn}
                                                </span>
                                                <span className="font-mono text-zinc-500 tabular-nums dark:text-zinc-400">
                                                    {toBanglaDigits(
                                                        track.verified_count,
                                                    )}
                                                    /
                                                    {toBanglaDigits(
                                                        track.total_count,
                                                    )}{' '}
                                                    ({toBanglaDigits(pct)}%)
                                                </span>
                                            </div>
                                            <div className="h-1 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                                                <div
                                                    className="h-full rounded-full bg-teal-600 dark:bg-teal-400"
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
                                    দ্রুত অ্যাকশন ও সর্বশেষ Sync
                                </h2>
                                {lastSync && (
                                    <Link
                                        href={`/admin/sync/${lastSync.id}`}
                                        className="font-mono text-xs text-teal-700 hover:underline dark:text-teal-400"
                                    >
                                        #{lastSync.id} লগ
                                    </Link>
                                )}
                            </div>

                            {lastSync && (
                                <p className="mt-2 font-mono text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                    {lastSync.status_bn} ·{' '}
                                    {lastSync.finished_at_dhaka ?? 'N/A'} ·{' '}
                                    {lastSync.duration_ms}ms
                                </p>
                            )}

                            <div className="mt-4 grid gap-2">
                                <Link
                                    href="/admin/sync"
                                    className="flex items-center justify-between rounded-lg border border-zinc-200/80 px-3.5 py-2.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800/50"
                                >
                                    <span className="flex items-center gap-2">
                                        <RefreshCw className="size-3.5 text-teal-600 dark:text-teal-400" />
                                        kb:sync রান করো
                                    </span>
                                    <ArrowRight className="size-3.5 text-zinc-400" />
                                </Link>
                                <Link
                                    href="/admin/preview"
                                    className="flex items-center justify-between rounded-lg border border-zinc-200/80 px-3.5 py-2.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800/50"
                                >
                                    <span className="flex items-center gap-2">
                                        <Eye className="size-3.5 text-zinc-500" />
                                        Markdown প্রিভিউ টেস্ট করো
                                    </span>
                                    <ArrowRight className="size-3.5 text-zinc-400" />
                                </Link>
                                <Link
                                    href="/admin/tracks"
                                    className="flex items-center justify-between rounded-lg border border-zinc-200/80 px-3.5 py-2.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800/50"
                                >
                                    <span className="flex items-center gap-2">
                                        <FolderTree className="size-3.5 text-zinc-500" />
                                        মডিউল অর্ডার সাজাও
                                    </span>
                                    <ArrowRight className="size-3.5 text-zinc-400" />
                                </Link>
                                <Link
                                    href="/admin/search-health"
                                    className="flex items-center justify-between rounded-lg border border-zinc-200/80 px-3.5 py-2.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-800/50"
                                >
                                    <span className="flex items-center gap-2">
                                        <Activity className="size-3.5 text-zinc-500" />
                                        সার্চ ইনডেক্স হেলথ
                                    </span>
                                    <ArrowRight className="size-3.5 text-zinc-400" />
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}
