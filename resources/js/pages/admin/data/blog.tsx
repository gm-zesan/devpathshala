import { Head, Link, router } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { SlidingIndicator } from '@/components/motion';

interface AdminBlogRow {
    id: number;
    slug: string;
    entry_type: 'post' | 'external' | 'news';
    is_own: boolean;
    platform: string | null;
    kind: string;
    tracks: string[];
    published_at: string;
    source_name: string;
    source_url: string | null;
    title_bn: string;
    title_en: string;
    status: string;
}

export default function AdminBlogPage({
    filters,
    items,
}: {
    filters: {
        type: string | null;
        status: string | null;
        platform: string | null;
        q: string;
    };
    items: { data: AdminBlogRow[] };
}) {
    const [selectedIds, setSelectedIds] = useState<number[]>([]);

    const deleteItem = (row: AdminBlogRow) => {
        if (!window.confirm(`Delete "${row.title_en}"?`)) return;
        router.delete(`/admin/blog/${row.id}`, { preserveScroll: true });
    };

    const runBulk = (action: 'publish' | 'unpublish') => {
        if (selectedIds.length === 0) return;
        router.post(
            '/admin/blog/bulk',
            { ids: selectedIds, action },
            {
                preserveScroll: true,
                onSuccess: () => setSelectedIds([]),
            },
        );
    };

    return (
        <>
            <Head title="Admin Blog">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-semibold text-zinc-950 dark:text-white">
                            Blog & Ecosystem News
                        </h1>
                        <p className="mt-1 text-sm text-zinc-500">
                            Manage native posts, external cross-posts, and
                            official news.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Link
                            href="/admin/blog/create?type=post"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-medium text-white dark:bg-white dark:text-zinc-950"
                        >
                            <Plus className="size-3.5" />
                            <span>Create post</span>
                        </Link>
                    </div>
                </header>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex flex-wrap gap-1 rounded-lg border border-zinc-200 p-0.5 dark:border-zinc-800">
                        {['', 'post', 'news'].map((t) => {
                            const isActive = (filters.type ?? '') === t;
                            return (
                                <button
                                    key={t || 'all'}
                                    type="button"
                                    aria-pressed={isActive}
                                    onClick={() =>
                                        router.get(
                                            '/admin/blog',
                                            t ? { type: t } : {},
                                            { preserveState: true },
                                        )
                                    }
                                    className={`relative isolate rounded-md px-2.5 py-1 font-mono text-xs transition-colors duration-150 ${
                                        isActive
                                            ? 'text-white dark:text-zinc-950'
                                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    {isActive && (
                                        <SlidingIndicator layoutId="admin-blog-type" />
                                    )}
                                    <span className="relative z-10">
                                        {t || 'all'}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {selectedIds.length > 0 && (
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => runBulk('publish')}
                                className="rounded border border-zinc-300 px-2.5 py-1 text-xs dark:border-zinc-700"
                            >
                                Publish ({selectedIds.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => runBulk('unpublish')}
                                className="rounded border border-zinc-300 px-2.5 py-1 text-xs dark:border-zinc-700"
                            >
                                Unpublish
                            </button>
                        </div>
                    )}
                </div>

                <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-zinc-200 font-mono text-xs text-zinc-500 dark:border-zinc-800">
                                <th className="p-3">
                                    <input
                                        type="checkbox"
                                        checked={
                                            items.data.length > 0 &&
                                            selectedIds.length ===
                                                items.data.length
                                        }
                                        onChange={(e) =>
                                            setSelectedIds(
                                                e.target.checked
                                                    ? items.data.map(
                                                          (i) => i.id,
                                                      )
                                                    : [],
                                            )
                                        }
                                    />
                                </th>
                                <th className="p-3">Title</th>
                                <th className="p-3">Type</th>
                                <th className="p-3">Status</th>
                                <th className="p-3">Published</th>
                                <th className="p-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
                            {items.data.map((row) => (
                                <tr key={row.id}>
                                    <td className="p-3">
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.includes(
                                                row.id,
                                            )}
                                            onChange={(e) =>
                                                setSelectedIds((prev) =>
                                                    e.target.checked
                                                        ? [...prev, row.id]
                                                        : prev.filter(
                                                              (id) =>
                                                                  id !== row.id,
                                                          ),
                                                )
                                            }
                                        />
                                    </td>
                                    <td className="p-3 font-medium">
                                        {row.title_en}
                                    </td>
                                    <td className="p-3 font-mono text-xs">
                                        {row.entry_type}
                                        {row.platform
                                            ? ` (${row.platform})`
                                            : ''}
                                    </td>
                                    <td className="p-3 font-mono text-xs">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                router.patch(
                                                    `/admin/blog/${row.id}/publish`,
                                                    {},
                                                    { preserveScroll: true },
                                                )
                                            }
                                            className="rounded border border-zinc-300 px-2 py-0.5 dark:border-zinc-700"
                                        >
                                            {row.status}
                                        </button>
                                    </td>
                                    <td className="p-3 font-mono text-xs text-zinc-500">
                                        {row.published_at.slice(0, 10)}
                                    </td>
                                    <td className="p-3 text-right">
                                        <div className="inline-flex gap-2">
                                            <Link
                                                href={`/admin/blog/${row.id}/edit`}
                                                aria-label="Edit"
                                                className="rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                                            >
                                                <Pencil className="size-3.5" />
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={() => deleteItem(row)}
                                                aria-label="Delete"
                                                className="rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                                            >
                                                <Trash2 className="size-3.5" />
                                            </button>
                                        </div>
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
