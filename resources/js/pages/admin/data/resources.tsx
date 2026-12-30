import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { SlidingIndicator } from '@/components/motion';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

interface AdminResourceRow {
    id: number;
    slug: string;
    category: string;
    tracks: string[];
    url: string;
    title_bn: string;
    title_en: string;
    description_bn: string | null;
    description_en: string | null;
    is_official: boolean;
    is_featured: boolean;
    sort_order: number;
    is_published: boolean;
    http_status: number | null;
    link_checked_at: string | null;
}

export default function AdminResourcesPage({
    categoryFilter,
    categories,
    resources,
}: {
    categoryFilter: string | null;
    categories: string[];
    resources: AdminResourceRow[];
}) {
    const [editingId, setEditingId] = useState<number | null>(null);
    const [openModal, setOpenModal] = useState(false);

    const form = useForm({
        slug: '',
        category: 'documentation',
        tracks: ['laravel-rust'] as string[],
        url: '',
        title_bn: '',
        title_en: '',
        description_bn: '',
        description_en: '',
        is_official: true,
        is_featured: false,
        sort_order: 1,
        is_published: true,
    });

    const startCreate = () => {
        setEditingId(null);
        form.reset();
        setOpenModal(true);
    };

    const startEdit = (row: AdminResourceRow) => {
        setEditingId(row.id);
        form.setData({
            slug: row.slug,
            category: row.category,
            tracks: row.tracks,
            url: row.url,
            title_bn: row.title_bn,
            title_en: row.title_en,
            description_bn: row.description_bn ?? '',
            description_en: row.description_en ?? '',
            is_official: row.is_official,
            is_featured: row.is_featured,
            sort_order: row.sort_order,
            is_published: row.is_published,
        });
        setOpenModal(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingId !== null) {
            form.put(`/admin/resources/${editingId}`, {
                preserveScroll: true,
                onSuccess: () => setOpenModal(false),
            });
        } else {
            form.post('/admin/resources', {
                preserveScroll: true,
                onSuccess: () => setOpenModal(false),
            });
        }
    };

    const deleteResource = (row: AdminResourceRow) => {
        if (!window.confirm(`Delete resource "${row.title_en}"?`)) {
            return;
        }
        router.delete(`/admin/resources/${row.id}`, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Admin Resources">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-semibold text-zinc-950 dark:text-white">
                            Resources
                        </h1>
                        <p className="mt-1 text-sm text-zinc-500">
                            Manage curated official links and check HTTP status.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() =>
                                router.post(
                                    '/admin/data/refresh/links',
                                    {},
                                    { preserveScroll: true },
                                )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-medium dark:border-zinc-700"
                        >
                            <RefreshCw className="size-3.5" />
                            <span>Check links now</span>
                        </button>
                        <button
                            type="button"
                            onClick={startCreate}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-medium text-white dark:bg-white dark:text-zinc-950"
                        >
                            <Plus className="size-3.5" />
                            <span>New resource</span>
                        </button>
                    </div>
                </header>

                <div className="inline-flex flex-wrap gap-1 rounded-lg border border-zinc-200 p-0.5 dark:border-zinc-800">
                    {['', ...categories].map((cat) => {
                        const isActive = (categoryFilter ?? '') === cat;
                        return (
                            <button
                                key={cat || 'all'}
                                type="button"
                                aria-pressed={isActive}
                                onClick={() =>
                                    router.get(
                                        '/admin/resources',
                                        cat ? { category: cat } : {},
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
                                    <SlidingIndicator layoutId="admin-resources-category" />
                                )}
                                <span className="relative z-10">
                                    {cat || 'all'}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <Dialog open={openModal} onOpenChange={setOpenModal}>
                    <DialogContent className="sm:max-w-xl">
                        <DialogHeader>
                            <DialogTitle>
                                {editingId !== null
                                    ? 'Edit Resource'
                                    : 'Create Resource'}
                            </DialogTitle>
                            <DialogDescription>
                                Add or update an official link for the Resources
                                directory.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <input
                                    type="text"
                                    placeholder="Title (EN)"
                                    value={form.data.title_en}
                                    onChange={(e) =>
                                        form.setData('title_en', e.target.value)
                                    }
                                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                    required
                                />
                                <input
                                    type="text"
                                    placeholder="Title (BN)"
                                    value={form.data.title_bn}
                                    onChange={(e) =>
                                        form.setData('title_bn', e.target.value)
                                    }
                                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                    required
                                />
                                <input
                                    type="url"
                                    placeholder="URL"
                                    value={form.data.url}
                                    onChange={(e) =>
                                        form.setData('url', e.target.value)
                                    }
                                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                    required
                                />
                                <select
                                    value={form.data.category}
                                    onChange={(e) =>
                                        form.setData('category', e.target.value)
                                    }
                                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                >
                                    {categories.map((c) => (
                                        <option key={c} value={c}>
                                            {c}
                                        </option>
                                    ))}
                                    {!categories.includes(
                                        form.data.category,
                                    ) && (
                                        <option value={form.data.category}>
                                            {form.data.category}
                                        </option>
                                    )}
                                </select>
                                <textarea
                                    rows={2}
                                    placeholder="Description (EN)"
                                    value={form.data.description_en}
                                    onChange={(e) =>
                                        form.setData(
                                            'description_en',
                                            e.target.value,
                                        )
                                    }
                                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                />
                                <textarea
                                    rows={2}
                                    placeholder="Description (BN)"
                                    value={form.data.description_bn}
                                    onChange={(e) =>
                                        form.setData(
                                            'description_bn',
                                            e.target.value,
                                        )
                                    }
                                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                />
                            </div>

                            <div className="flex flex-wrap gap-4 text-xs">
                                <label className="inline-flex items-center gap-1.5">
                                    <input
                                        type="checkbox"
                                        checked={form.data.is_official}
                                        onChange={(e) =>
                                            form.setData(
                                                'is_official',
                                                e.target.checked,
                                            )
                                        }
                                    />
                                    <span>Official</span>
                                </label>
                                <label className="inline-flex items-center gap-1.5">
                                    <input
                                        type="checkbox"
                                        checked={form.data.is_published}
                                        onChange={(e) =>
                                            form.setData(
                                                'is_published',
                                                e.target.checked,
                                            )
                                        }
                                    />
                                    <span>Published</span>
                                </label>
                            </div>

                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setOpenModal(false)}
                                    className="rounded-md border border-zinc-200 px-4 py-1.5 text-xs dark:border-zinc-800"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="rounded-md bg-zinc-950 px-4 py-1.5 text-xs font-medium text-white dark:bg-white dark:text-zinc-950"
                                >
                                    Save
                                </button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>

                <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-zinc-200 font-mono text-xs text-zinc-500 dark:border-zinc-800">
                                <th className="p-3">Order</th>
                                <th className="p-3">Title</th>
                                <th className="p-3">Category</th>
                                <th className="p-3">HTTP</th>
                                <th className="p-3">Published</th>
                                <th className="p-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
                            {resources.map((row) => (
                                <tr key={row.id}>
                                    <td className="p-3 font-mono text-xs text-zinc-500">
                                        {row.sort_order}
                                    </td>
                                    <td className="p-3 font-medium">
                                        {row.title_en}
                                    </td>
                                    <td className="p-3 font-mono text-xs">
                                        {row.category}
                                    </td>
                                    <td className="p-3 font-mono text-xs">
                                        {row.http_status ?? 'unknown'}
                                    </td>
                                    <td className="p-3 font-mono text-xs">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                router.patch(
                                                    `/admin/resources/${row.id}/publish`,
                                                    {},
                                                    { preserveScroll: true },
                                                )
                                            }
                                            className="rounded border border-zinc-300 px-2 py-0.5 dark:border-zinc-700"
                                        >
                                            {row.is_published
                                                ? 'published'
                                                : 'hidden'}
                                        </button>
                                    </td>
                                    <td className="p-3 text-right">
                                        <div className="inline-flex gap-2">
                                            <button
                                                type="button"
                                                onClick={() => startEdit(row)}
                                                aria-label="Edit"
                                                className="rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                                            >
                                                <Pencil className="size-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    deleteResource(row)
                                                }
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
