import { Head, router } from '@inertiajs/react';
import { RefreshCw } from 'lucide-react';

export default function AdminSearchHealth({
    ftsCount = 0,
    publicCount = 0,
    missingFromIndex = [],
    extraInIndex = [],
    samples = [],
}: {
    ftsCount?: number;
    publicCount?: number;
    missingFromIndex?: Array<{ id: number; slug: string; title_bn: string }>;
    extraInIndex?: Array<{ id: number; slug: string }>;
    samples?: Array<{ query: string; count: number }>;
}) {
    const healthy =
        ftsCount === publicCount &&
        missingFromIndex.length === 0 &&
        extraInIndex.length === 0;

    return (
        <>
            <Head title="Search Health | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                            Search Index Health (FTS5)
                        </h1>
                        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                            Verify consistency between public content and the
                            SQLite FTS5 index.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() =>
                            router.post('/admin/search-health/rebuild')
                        }
                        className="inline-flex h-9 items-center gap-2 rounded-lg bg-zinc-950 px-4 text-[13px] font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-zinc-950"
                    >
                        <RefreshCw className="size-3.5" />
                        <span>Rebuild Index</span>
                    </button>
                </header>

                <section className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <p className="text-xs text-muted-foreground">
                            FTS5 Index Rows
                        </p>
                        <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
                            {ftsCount}
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <p className="text-xs text-muted-foreground">
                            Public Listed Articles
                        </p>
                        <p className="mt-2 font-mono text-2xl font-semibold tabular-nums">
                            {publicCount}
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <p className="text-xs text-muted-foreground">Status</p>
                        <p className="mt-2 text-lg font-semibold text-zinc-950 dark:text-white">
                            {healthy
                                ? 'Healthy (Matched)'
                                : 'Mismatch Detected'}
                        </p>
                    </div>
                </section>

                {(missingFromIndex.length > 0 || extraInIndex.length > 0) && (
                    <section className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 text-sm shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <h2 className="font-semibold">Mismatched Entries</h2>
                        {missingFromIndex.map((item) => (
                            <p key={item.id} className="mt-1 font-mono text-xs">
                                Missing in FTS: {item.slug} ({item.title_bn})
                            </p>
                        ))}
                        {extraInIndex.map((item) => (
                            <p key={item.id} className="mt-1 font-mono text-xs">
                                Extra in FTS: #{item.id} ({item.slug})
                            </p>
                        ))}
                    </section>
                )}

                <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                    <h2 className="text-sm font-semibold text-foreground">
                        Sample Search Checks (Bangla & English)
                    </h2>
                    <ul className="mt-3 divide-y divide-border text-sm">
                        {samples.map((s) => (
                            <li
                                key={s.query}
                                className="flex items-center justify-between py-2.5"
                            >
                                <span className="font-mono">{s.query}</span>
                                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                    {s.count} results
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </>
    );
}
