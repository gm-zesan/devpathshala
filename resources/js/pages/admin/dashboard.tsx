import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    AlertTriangle,
    RefreshCw,
} from 'lucide-react';
import { toBanglaDigits } from '@/components/kb/track-accent';

export default function AdminDashboard({
    stats,
    statusCounts = {},
    trackCounts = {},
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
    return (
        <>
            <Head title="Admin ড্যাশবোর্ড">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-8">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
                    <div>
                        <h1 className="text-2xl font-semibold text-foreground">
                            অ্যাডমিন ড্যাশবোর্ড
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            DevPathshala কনটেন্ট সিঙ্ক, আর্টিকেল স্ট্যাটাস এবং সার্চ
                            ইনডেক্সের অবস্থা।
                        </p>
                    </div>
                    <Link
                        href="/admin/sync"
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                    >
                        <RefreshCw className="size-4" />
                        <span>Sync ম্যানেজার</span>
                    </Link>
                </header>

                {/* KPI strip */}
                <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <p className="text-xs font-medium text-muted-foreground">
                            গাইড ও আর্টিকেল
                        </p>
                        <p className="mt-2 font-mono text-2xl font-semibold text-foreground">
                            {toBanglaDigits(stats.articlesCount)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <p className="text-xs font-medium text-muted-foreground">
                            Quick Tips
                        </p>
                        <p className="mt-2 font-mono text-2xl font-semibold text-foreground">
                            {toBanglaDigits(stats.quickTipsCount)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <p className="text-xs font-medium text-muted-foreground">
                            পরিকল্পিত লেসন (শীঘ্রই আসছে)
                        </p>
                        <p className="mt-2 font-mono text-2xl font-semibold text-foreground">
                            {toBanglaDigits(stats.plannedLessonsCount)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <p className="text-xs font-medium text-muted-foreground">
                            সার্চ ইনডেক্স (FTS5)
                        </p>
                        <p className="mt-2 flex items-center gap-2 font-mono text-2xl font-semibold text-foreground">
                            <span>
                                {toBanglaDigits(stats.ftsCount)} /{' '}
                                {toBanglaDigits(stats.publicListedCount)}
                            </span>
                            {stats.searchHealthy ? (
                                <CheckCircle2 className="size-5 text-primary" />
                            ) : (
                                <AlertTriangle className="size-5 text-amber-600" />
                            )}
                        </p>
                    </div>
                </section>

                {/* Last Sync Card */}
                <section className="rounded-xl border border-zinc-200 bg-white p-6 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-base font-semibold text-foreground">
                            সর্বশেষ kb:sync রান
                        </h2>
                        {lastSync && (
                            <Link
                                href={`/admin/sync/${lastSync.id}`}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                            >
                                <span>লগ বিস্তারিত</span>
                                <ArrowRight className="size-3.5" />
                            </Link>
                        )}
                    </div>

                    {lastSync ? (
                        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-5">
                            <div>
                                <p className="text-xs text-muted-foreground">
                                    অবস্থা
                                </p>
                                <p className="mt-1 font-semibold">
                                    {lastSync.status_bn} ({lastSync.trigger})
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">
                                    সময় (Asia/Dhaka)
                                </p>
                                <p className="mt-1 font-mono text-xs">
                                    {lastSync.finished_at_dhaka ?? 'N/A'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">
                                    ফাইল স্ক্যান
                                </p>
                                <p className="mt-1 font-mono">
                                    {toBanglaDigits(lastSync.files_seen)}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">
                                    সতর্কতা / ত্রুটি
                                </p>
                                <p className="mt-1 font-mono">
                                    {toBanglaDigits(lastSync.warning_count)} /{' '}
                                    {toBanglaDigits(lastSync.error_count)}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">
                                    সময়কাল
                                </p>
                                <p className="mt-1 font-mono">
                                    {lastSync.duration_ms}ms
                                </p>
                            </div>
                        </div>
                    ) : (
                        <p className="mt-3 text-sm text-muted-foreground">
                            এখনো কোনো sync রান রেকর্ড হয়নি।
                        </p>
                    )}
                </section>

                {/* Status & Track Breakdown */}
                <section className="grid gap-6 md:grid-cols-2">
                    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <h2 className="text-base font-semibold text-foreground">
                            স্ট্যাটাস অনুযায়ী সংখ্যা
                        </h2>
                        <ul className="mt-4 divide-y divide-border text-sm">
                            {Object.entries(statusCounts).map(([key, item]) => (
                                <li
                                    key={key}
                                    className="flex items-center justify-between py-2.5"
                                >
                                    <span>{item.label_bn}</span>
                                    <span className="font-mono font-semibold">
                                        {toBanglaDigits(item.count)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <h2 className="text-base font-semibold text-foreground">
                            ট্র্যাক অনুযায়ী কনটেন্ট
                        </h2>
                        <ul className="mt-4 divide-y divide-border text-sm">
                            {Object.entries(trackCounts).map(([key, item]) => (
                                <li
                                    key={key}
                                    className="flex items-center justify-between py-2.5"
                                >
                                    <span>{item.label_bn}</span>
                                    <span className="font-mono font-semibold">
                                        {toBanglaDigits(item.count)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            </div>
        </>
    );
}
