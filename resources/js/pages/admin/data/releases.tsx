import { Head, router, useForm } from '@inertiajs/react';
import { Lock, Pencil } from 'lucide-react';
import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

interface AdminReleaseRow {
    id: number;
    framework: string;
    version: string;
    tag: string | null;
    released_at: string;
    highlights_bn: string[];
    highlights_en: string[];
    breaking_changes_bn: string[];
    breaking_changes_en: string[];
    summary_locked: boolean;
    needs_summary: boolean;
    is_published: boolean;
}

export default function AdminReleasesPage({
    releases,
}: {
    releases: AdminReleaseRow[];
}) {
    const [editing, setEditing] = useState<AdminReleaseRow | null>(null);

    const form = useForm({
        highlights_en: [] as string[],
        highlights_bn: [] as string[],
        breaking_changes_en: [] as string[],
        breaking_changes_bn: [] as string[],
    });

    const startEdit = (rel: AdminReleaseRow) => {
        setEditing(rel);
        form.setData({
            highlights_en: rel.highlights_en,
            highlights_bn: rel.highlights_bn,
            breaking_changes_en: rel.breaking_changes_en,
            breaking_changes_bn: rel.breaking_changes_bn,
        });
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editing) return;

        form.put(`/admin/releases/${editing.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditing(null),
        });
    };

    return (
        <>
            <Head title="Admin Releases">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header>
                    <h1 className="text-xl font-semibold text-zinc-950 dark:text-white">
                        Releases Summaries
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500">
                        Editing a release locks its summary so automated
                        refreshes never overwrite your notes.
                    </p>
                </header>

                <Dialog
                    open={editing !== null}
                    onOpenChange={(open) => {
                        if (!open) setEditing(null);
                    }}
                >
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle className="font-mono">
                                Edit {editing?.framework} v{editing?.version}
                            </DialogTitle>
                            <DialogDescription>
                                Saving locks the summary so automated refreshes
                                will not overwrite your notes.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <label className="block space-y-1 text-xs">
                                    <span className="font-mono text-zinc-500">
                                        Highlights EN (one per line)
                                    </span>
                                    <textarea
                                        rows={4}
                                        value={form.data.highlights_en.join(
                                            '\n',
                                        )}
                                        onChange={(e) =>
                                            form.setData(
                                                'highlights_en',
                                                e.target.value.split('\n'),
                                            )
                                        }
                                        className="w-full rounded-md border border-zinc-200 p-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                    />
                                </label>
                                <label className="block space-y-1 text-xs">
                                    <span className="font-mono text-zinc-500">
                                        Highlights BN (one per line)
                                    </span>
                                    <textarea
                                        rows={4}
                                        value={form.data.highlights_bn.join(
                                            '\n',
                                        )}
                                        onChange={(e) =>
                                            form.setData(
                                                'highlights_bn',
                                                e.target.value.split('\n'),
                                            )
                                        }
                                        className="w-full rounded-md border border-zinc-200 p-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                    />
                                </label>
                                <label className="block space-y-1 text-xs">
                                    <span className="font-mono text-zinc-500">
                                        Breaking Changes EN (one per line)
                                    </span>
                                    <textarea
                                        rows={3}
                                        value={form.data.breaking_changes_en.join(
                                            '\n',
                                        )}
                                        onChange={(e) =>
                                            form.setData(
                                                'breaking_changes_en',
                                                e.target.value.split('\n'),
                                            )
                                        }
                                        className="w-full rounded-md border border-zinc-200 p-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                    />
                                </label>
                                <label className="block space-y-1 text-xs">
                                    <span className="font-mono text-zinc-500">
                                        Breaking Changes BN (one per line)
                                    </span>
                                    <textarea
                                        rows={3}
                                        value={form.data.breaking_changes_bn.join(
                                            '\n',
                                        )}
                                        onChange={(e) =>
                                            form.setData(
                                                'breaking_changes_bn',
                                                e.target.value.split('\n'),
                                            )
                                        }
                                        className="w-full rounded-md border border-zinc-200 p-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                    />
                                </label>
                            </div>

                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setEditing(null)}
                                    className="rounded-md border border-zinc-200 px-4 py-1.5 text-xs dark:border-zinc-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="rounded-md bg-zinc-950 px-4 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-zinc-950"
                                >
                                    Save & Lock
                                </button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>

                <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-zinc-200 font-mono text-xs text-zinc-500 dark:border-zinc-800">
                                <th className="p-3">Framework</th>
                                <th className="p-3">Version</th>
                                <th className="p-3">Released</th>
                                <th className="p-3">Summary</th>
                                <th className="p-3">Status</th>
                                <th className="p-3 text-right">Edit</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 font-mono text-xs dark:divide-zinc-900">
                            {releases.map((rel) => (
                                <tr key={rel.id}>
                                    <td className="p-3">{rel.framework}</td>
                                    <td className="p-3 font-semibold text-zinc-950 dark:text-white">
                                        v{rel.version}
                                    </td>
                                    <td className="p-3 text-zinc-500">
                                        {rel.released_at.slice(0, 10)}
                                    </td>
                                    <td className="p-3">
                                        <span className="inline-flex items-center gap-1">
                                            {rel.summary_locked && (
                                                <Lock className="size-3" />
                                            )}
                                            {rel.needs_summary
                                                ? 'needs summary'
                                                : `${rel.highlights_en.length} highlights`}
                                        </span>
                                    </td>
                                    <td className="p-3">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                router.patch(
                                                    `/admin/releases/${rel.id}/publish`,
                                                    {},
                                                    { preserveScroll: true },
                                                )
                                            }
                                            className="rounded border border-zinc-300 px-2 py-0.5 dark:border-zinc-700"
                                        >
                                            {rel.is_published
                                                ? 'published'
                                                : 'draft'}
                                        </button>
                                    </td>
                                    <td className="p-3 text-right">
                                        <button
                                            type="button"
                                            onClick={() => startEdit(rel)}
                                            className="rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                                        >
                                            <Pencil className="size-3.5" />
                                        </button>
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
