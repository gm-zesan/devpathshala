import { Head, Link, useForm } from '@inertiajs/react';
import { RefreshCw } from 'lucide-react';
import {
    AdminPagination,
    type PaginationLink,
} from '@/components/admin-pagination';

type SyncRunRow = {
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
    duration_ms: number;
    finished_at_dhaka: string | null;
};

function syncStatusDot(status: string): string {
    if (status === 'succeeded' || status === 'success') {
        return 'bg-[#16A34A]';
    }
    if (status === 'failed') {
        return 'bg-[#DC2626]';
    }

    return 'bg-[#D97706]';
}

export default function AdminSyncIndex({
    runs,
}: {
    runs: {
        data: SyncRunRow[];
        links: PaginationLink[];
    };
}) {
    const form = useForm({
        force: false,
        strict: true,
    });

    return (
        <>
            <Head title="KB Sync Manager | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header>
                    <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                        Knowledgebase Sync Manager
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        Update the database, FTS5 search index, and cache from
                        kb/bn, kb/en and kb/data.
                    </p>
                </header>

                {/* Trigger toolbar */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post('/admin/sync');
                    }}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/50"
                >
                    <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-700 dark:text-zinc-300">
                        <label className="flex items-center gap-2 font-medium">
                            <input
                                type="checkbox"
                                checked={form.data.strict}
                                onChange={(e) =>
                                    form.setData('strict', e.target.checked)
                                }
                                className="size-4 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950 dark:border-zinc-700"
                            />
                            <span>Strict check (disallow em/en-dash)</span>
                        </label>
                        <label className="flex items-center gap-2 font-medium">
                            <input
                                type="checkbox"
                                checked={form.data.force}
                                onChange={(e) =>
                                    form.setData('force', e.target.checked)
                                }
                                className="size-4 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950 dark:border-zinc-700"
                            />
                            <span>Force re-render (all files)</span>
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={form.processing}
                        className="inline-flex h-9 items-center gap-2 rounded-lg bg-zinc-950 px-4 text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-white dark:text-zinc-950"
                    >
                        <RefreshCw
                            className={`size-3.5 ${form.processing ? 'animate-spin' : ''}`}
                        />
                        <span>
                            {form.processing ? 'Syncing...' : 'Run Sync Now'}
                        </span>
                    </button>
                </form>

                {/* History table */}
                <div className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/40">
                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead className="border-b border-zinc-200/80 bg-zinc-50/70 text-[11px] font-medium tracking-wider text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
                                <tr>
                                    <th className="px-4 py-3">
                                        ID & Time (Dhaka)
                                    </th>
                                    <th className="px-4 py-3">Trigger</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">
                                        Seen / Created / Updated / Unchanged
                                    </th>
                                    <th className="px-4 py-3">Warn / Err</th>
                                    <th className="px-4 py-3 text-right">
                                        Log
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                                {runs.data.map((run) => (
                                    <tr
                                        key={run.id}
                                        className="group transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                                    >
                                        <td className="px-4 py-3.5 font-mono text-[13px] text-zinc-700 tabular-nums dark:text-zinc-300">
                                            #{run.id} ·{' '}
                                            {run.finished_at_dhaka ?? '-'}
                                        </td>
                                        <td className="px-4 py-3.5 text-xs text-zinc-600 dark:text-zinc-400">
                                            {run.trigger}
                                            {run.triggered_by
                                                ? ` (${run.triggered_by})`
                                                : ''}
                                        </td>
                                        <td className="px-4 py-3.5 text-xs">
                                            <span className="inline-flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
                                                <span
                                                    className={`inline-block size-1.5 rounded-full ${syncStatusDot(run.status)}`}
                                                />
                                                <span className="capitalize">
                                                    {run.status}
                                                </span>
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 font-mono text-[13px] text-zinc-500 tabular-nums">
                                            {run.files_seen} /{' '}
                                            {run.created_count} /{' '}
                                            {run.updated_count} /{' '}
                                            {run.unchanged_count}
                                        </td>
                                        <td className="px-4 py-3.5 font-mono text-[13px] text-zinc-500 tabular-nums">
                                            {run.warning_count} /{' '}
                                            {run.error_count}
                                        </td>
                                        <td className="px-4 py-3.5 text-right text-xs">
                                            <Link
                                                href={`/admin/sync/${run.id}`}
                                                className="font-medium text-zinc-500 opacity-70 transition-opacity group-hover:opacity-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                                            >
                                                View
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <AdminPagination links={runs.links} />
            </div>
        </>
    );
}
