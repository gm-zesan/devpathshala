import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

export default function AdminSyncShow({
    run,
}: {
    run: {
        id: number;
        trigger: string;
        triggered_by: string | null;
        status: string;
        status_bn: string;
        files_seen: number;
        created_count: number;
        updated_count: number;
        unchanged_count: number;
        removed_count: number;
        warning_count: number;
        error_count: number;
        warnings: string[];
        errors: string[];
        output: string | null;
        duration_ms: number;
        started_at_dhaka: string | null;
        finished_at_dhaka: string | null;
    };
}) {
    return (
        <>
            <Head title={`Sync Run #${run.id} | Admin`}>
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <Link
                    href="/admin/sync"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                >
                    <ArrowLeft className="size-3.5" />
                    <span>Back to Sync History</span>
                </Link>

                <header className="border-b border-border pb-4">
                    <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                        Sync Run #{run.id}:{' '}
                        <span className="capitalize">{run.status}</span>
                    </h1>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">
                        Trigger: {run.trigger}
                        {run.triggered_by
                            ? ` (${run.triggered_by})`
                            : ''} ·{' '}
                        {run.finished_at_dhaka ?? '-'} (Asia/Dhaka) ·{' '}
                        {run.duration_ms}ms
                    </p>
                </header>

                <section className="grid gap-4 rounded-xl border border-zinc-200 bg-white p-5 font-mono text-sm shadow-none sm:grid-cols-5 dark:border-zinc-800 dark:bg-zinc-900">
                    <div>
                        <p className="text-xs text-muted-foreground">Seen</p>
                        <p className="mt-1 font-semibold tabular-nums">
                            {run.files_seen}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Created</p>
                        <p className="mt-1 font-semibold tabular-nums">
                            {run.created_count}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Updated</p>
                        <p className="mt-1 font-semibold tabular-nums">
                            {run.updated_count}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">
                            Unchanged
                        </p>
                        <p className="mt-1 font-semibold tabular-nums">
                            {run.unchanged_count}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">Removed</p>
                        <p className="mt-1 font-semibold tabular-nums">
                            {run.removed_count}
                        </p>
                    </div>
                </section>

                <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                    <h2 className="text-sm font-semibold text-foreground">
                        Errors ({run.error_count})
                    </h2>
                    {run.errors.length === 0 ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                            No errors recorded.
                        </p>
                    ) : (
                        <ul className="mt-3 space-y-1.5 font-mono text-xs text-destructive">
                            {run.errors.map((err, i) => (
                                <li key={i}>{err}</li>
                            ))}
                        </ul>
                    )}
                </section>

                <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                    <h2 className="text-sm font-semibold text-foreground">
                        Warnings ({run.warning_count})
                    </h2>
                    {run.warnings.length === 0 ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                            No warnings recorded.
                        </p>
                    ) : (
                        <ul className="mt-3 space-y-1.5 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                            {run.warnings.map((warn, i) => (
                                <li key={i}>{warn}</li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </>
    );
}
