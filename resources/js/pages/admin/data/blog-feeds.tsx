import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

interface FeedRow {
    id: number;
    name: string;
    platform: string;
    feed_url: string;
    locale: string;
    auto_publish: boolean;
    is_active: boolean;
    last_fetched_at: string | null;
    last_status: string | null;
    last_error: string | null;
}

export default function AdminBlogFeedsPage({ feeds }: { feeds: FeedRow[] }) {
    const { props } = usePage<{
        flash?: { success?: string; error?: string };
    }>();
    const [openModal, setOpenModal] = useState(false);
    const [fetchingAll, setFetchingAll] = useState(false);
    const [fetchingId, setFetchingId] = useState<number | null>(null);

    const form = useForm({
        name: '',
        platform: 'medium',
        feed_url: '',
        locale: 'en',
        auto_publish: false,
        is_active: true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/admin/blog/feeds', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setOpenModal(false);
            },
        });
    };

    const fetchAll = () => {
        setFetchingAll(true);
        router.post(
            '/admin/blog/feeds/fetch',
            {},
            {
                preserveScroll: true,
                onFinish: () => setFetchingAll(false),
            },
        );
    };

    const fetchSingle = (feedId: number) => {
        setFetchingId(feedId);
        router.post(
            `/admin/blog/feeds/${feedId}/fetch`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setFetchingId(null),
            },
        );
    };

    return (
        <>
            <Head title="Admin Blog Feeds">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-semibold text-zinc-950 dark:text-white">
                            Blog RSS/Atom Feeds
                        </h1>
                        <p className="mt-1 text-sm text-zinc-500">
                            Import your own writing automatically from Medium,
                            dev.to, Hashnode, Substack, or YouTube feeds.
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            disabled={fetchingAll || feeds.length === 0}
                            onClick={fetchAll}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-medium disabled:opacity-50 dark:border-zinc-700"
                        >
                            <RefreshCw
                                className={`size-3.5 ${fetchingAll ? 'animate-spin' : ''}`}
                            />
                            <span>
                                {fetchingAll ? 'Fetching...' : 'Fetch now'}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setOpenModal(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 py-2 text-xs font-medium text-white dark:bg-white dark:text-zinc-950"
                        >
                            <Plus className="size-3.5" />
                            <span>Add feed</span>
                        </button>
                    </div>
                </header>

                {props.flash?.success && (
                    <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                        {props.flash.success}
                    </div>
                )}

                {props.flash?.error && (
                    <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
                        {props.flash.error}
                    </div>
                )}

                <Dialog open={openModal} onOpenChange={setOpenModal}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>Add Blog RSS/Atom Feed</DialogTitle>
                            <DialogDescription>
                                Add your own feed URL from Medium, dev.to,
                                Hashnode, Substack, or YouTube.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <input
                                    type="text"
                                    placeholder="Feed Name"
                                    value={form.data.name}
                                    onChange={(e) =>
                                        form.setData('name', e.target.value)
                                    }
                                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                    required
                                />
                                <input
                                    type="text"
                                    placeholder="Platform (medium, dev.to...)"
                                    value={form.data.platform}
                                    onChange={(e) =>
                                        form.setData('platform', e.target.value)
                                    }
                                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                    required
                                />
                                <input
                                    type="url"
                                    placeholder="Feed URL"
                                    value={form.data.feed_url}
                                    onChange={(e) =>
                                        form.setData('feed_url', e.target.value)
                                    }
                                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm sm:col-span-2 dark:border-zinc-800 dark:bg-zinc-900"
                                    required
                                />
                                <select
                                    value={form.data.locale}
                                    onChange={(e) =>
                                        form.setData('locale', e.target.value)
                                    }
                                    className="rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                >
                                    <option value="en">en</option>
                                    <option value="bn">bn</option>
                                </select>
                                <label className="inline-flex items-center gap-2 text-xs">
                                    <input
                                        type="checkbox"
                                        checked={form.data.auto_publish}
                                        onChange={(e) =>
                                            form.setData(
                                                'auto_publish',
                                                e.target.checked,
                                            )
                                        }
                                    />
                                    <span>Auto-publish imported entries</span>
                                </label>
                            </div>

                            {form.errors.feed_url && (
                                <p className="text-xs text-red-600">
                                    {form.errors.feed_url}
                                </p>
                            )}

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
                                    Save Feed
                                </button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>

                <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead>
                            <tr className="border-b border-zinc-200 font-mono text-xs text-zinc-500 dark:border-zinc-800">
                                <th className="p-3">Name</th>
                                <th className="p-3">Platform</th>
                                <th className="p-3">Auto-publish</th>
                                <th className="p-3">Last Status</th>
                                <th className="p-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100 font-mono text-xs dark:divide-zinc-900">
                            {feeds.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="p-6 text-center font-sans text-zinc-500"
                                    >
                                        No blog feeds added yet. Click "Add feed"
                                        to get started.
                                    </td>
                                </tr>
                            ) : (
                                feeds.map((feed) => (
                                    <tr key={feed.id}>
                                        <td className="p-3 font-sans font-medium">
                                            <div>{feed.name}</div>
                                            <div className="font-mono text-[11px] text-zinc-500">
                                                {feed.feed_url}
                                            </div>
                                        </td>
                                        <td className="p-3">{feed.platform}</td>
                                        <td className="p-3">
                                            {feed.auto_publish ? 'yes' : 'no'}
                                        </td>
                                        <td className="p-3">
                                            <div>
                                                {feed.last_status ?? 'never'}
                                            </div>
                                            {feed.last_error && (
                                                <div className="max-w-xs truncate text-[11px] text-red-600">
                                                    {feed.last_error}
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-3 text-right">
                                            <div className="inline-flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    disabled={
                                                        fetchingId === feed.id
                                                    }
                                                    onClick={() =>
                                                        fetchSingle(feed.id)
                                                    }
                                                    className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2 py-1 hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
                                                >
                                                    <RefreshCw
                                                        className={`size-3 ${fetchingId === feed.id ? 'animate-spin' : ''}`}
                                                    />
                                                    <span>Fetch</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (
                                                            window.confirm(
                                                                `Delete feed "${feed.name}"?`,
                                                            )
                                                        ) {
                                                            router.delete(
                                                                `/admin/blog/feeds/${feed.id}`,
                                                                {
                                                                    preserveScroll: true,
                                                                },
                                                            );
                                                        }
                                                    }}
                                                    className="rounded p-1 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}
