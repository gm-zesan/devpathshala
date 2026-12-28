import { Head, Link, useForm } from '@inertiajs/react';
import { RefreshCw } from 'lucide-react';
import { toBanglaDigits } from '@/components/kb/track-accent';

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

export default function AdminSyncIndex({
    runs,
}: {
    runs: {
        data: SyncRunRow[];
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
}) {
    const form = useForm({
        force: false,
        strict: true,
    });

    return (
        <>
            <Head title="KB Sync ম্যানেজার | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header className="border-b border-border pb-4">
                    <h1 className="text-2xl font-semibold text-foreground">
                        Knowledgebase Sync ম্যানেজার
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        kb/content এবং kb/data থেকে ডেটাবেস, FTS5 ইনডেক্স ও ক্যাশ
                        হালনাগাদ করো।
                    </p>
                </header>

                {/* Trigger form */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.post('/admin/sync');
                    }}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900"
                >
                    <div className="flex flex-wrap items-center gap-5 text-sm">
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.data.strict}
                                onChange={(e) =>
                                    form.setData('strict', e.target.checked)
                                }
                                className="size-4 rounded border-input"
                            />
                            <span>Strict চেক (em-dash/en-dash নিষিদ্ধ)</span>
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={form.data.force}
                                onChange={(e) =>
                                    form.setData('force', e.target.checked)
                                }
                                className="size-4 rounded border-input"
                            />
                            <span>Force রি-রেন্ডার (সব ফাইল)</span>
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={form.processing}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
                    >
                        <RefreshCw
                            className={`size-4 ${form.processing ? 'animate-spin' : ''}`}
                        />
                        <span>
                            {form.processing ? 'Sync চলছে...' : 'এখন Sync করো'}
                        </span>
                    </button>
                </form>

                {/* History table */}
                <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead className="border-b border-border bg-secondary text-xs text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3">ID / সময় (Dhaka)</th>
                                <th className="px-4 py-3">ট্রিগার</th>
                                <th className="px-4 py-3">অবস্থা</th>
                                <th className="px-4 py-3">Seen / + / ~ / =</th>
                                <th className="px-4 py-3">Warn / Err</th>
                                <th className="px-4 py-3 text-right">লগ</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {runs.data.map((run) => (
                                <tr
                                    key={run.id}
                                    className="hover:bg-secondary/30"
                                >
                                    <td className="px-4 py-3 font-mono text-xs">
                                        #{run.id} ·{' '}
                                        {run.finished_at_dhaka ?? '-'}
                                    </td>
                                    <td className="px-4 py-3 text-xs">
                                        {run.trigger}
                                        {run.triggered_by
                                            ? ` (${run.triggered_by})`
                                            : ''}
                                    </td>
                                    <td className="px-4 py-3 text-xs font-semibold">
                                        {run.status_bn}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-xs">
                                        {toBanglaDigits(run.files_seen)} /{' '}
                                        {toBanglaDigits(run.created_count)} /{' '}
                                        {toBanglaDigits(run.updated_count)} /{' '}
                                        {toBanglaDigits(run.unchanged_count)}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-xs">
                                        {toBanglaDigits(run.warning_count)} /{' '}
                                        {toBanglaDigits(run.error_count)}
                                    </td>
                                    <td className="px-4 py-3 text-right text-xs">
                                        <Link
                                            href={`/admin/sync/${run.id}`}
                                            className="font-semibold text-primary hover:underline"
                                        >
                                            দেখো
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}
