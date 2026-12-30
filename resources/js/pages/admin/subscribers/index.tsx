import { Head, router } from '@inertiajs/react';
import { Download, Globe, Mail, Search, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { SlidingIndicator } from '@/components/motion';
import {
    AdminPagination,
    type PaginationLink,
} from '@/components/admin-pagination';

type SubscriberRow = {
    id: number;
    email: string;
    locale: string;
    source: string;
    status?: string;
    is_active: boolean;
    subscribed_at: string;
    subscribed_date: string;
};

type PaginatedSubscribers = {
    data: SubscriberRow[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    total: number;
};

const LOCALE_TABS: Array<{ value: string; label: string }> = [
    { value: '', label: 'All' },
    { value: 'bn', label: 'Bangla (bn)' },
    { value: 'en', label: 'English (en)' },
];

const STATUS_TABS: Array<{ value: string; label: string }> = [
    { value: '', label: 'All Statuses' },
    { value: 'active', label: 'Active' },
    { value: 'unsubscribed', label: 'Unsubscribed' },
    { value: 'pending', label: 'Pending' },
];

export default function AdminSubscribersIndex({
    subscribers,
    stats = { total: 0, active: 0, unsubscribed: 0, bn: 0, en: 0 },
    filters = { locale: '', status: '', q: '' },
}: {
    subscribers: PaginatedSubscribers;
    stats?: {
        total: number;
        active?: number;
        unsubscribed?: number;
        bn: number;
        en: number;
    };
    filters?: { locale: string; status?: string; q: string };
}) {
    const [q, setQ] = useState(filters.q);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);

    const allRowIds = subscribers.data.map((s) => s.id);
    const allSelected =
        allRowIds.length > 0 &&
        allRowIds.every((id) => selectedIds.includes(id));

    const toggleAll = () => {
        setSelectedIds(allSelected ? [] : allRowIds);
    };

    const toggleOne = (id: number) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );
    };

    const deleteSelected = () => {
        if (selectedIds.length === 0) return;
        if (
            !window.confirm(
                `Remove ${selectedIds.length} selected subscribers?`,
            )
        ) {
            return;
        }
        router.post(
            '/admin/subscribers/bulk-delete',
            { ids: selectedIds },
            {
                preserveScroll: true,
                onSuccess: () => setSelectedIds([]),
            },
        );
    };

    const applyFilter = (next: Partial<typeof filters>) => {
        const merged = { ...filters, ...next };
        const clean: Record<string, string> = {};
        if (merged.locale) clean.locale = merged.locale;
        if (merged.status) clean.status = merged.status;
        if (merged.q) clean.q = merged.q;
        router.get('/admin/subscribers', clean, {
            preserveState: true,
            replace: true,
        });
    };

    const deleteSubscriber = (row: SubscriberRow) => {
        if (!window.confirm(`Remove ${row.email} from subscribers?`)) {
            return;
        }

        router.delete(`/admin/subscribers/${row.id}`, {
            preserveScroll: true,
        });
    };

    const exportParams = new URLSearchParams();
    if (filters.locale) exportParams.set('locale', filters.locale);
    if (filters.q) exportParams.set('q', filters.q);
    const exportHref = `/admin/subscribers/export${exportParams.toString() ? `?${exportParams.toString()}` : ''}`;

    return (
        <>
            <Head title="Newsletter Subscribers | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                            Newsletter Subscribers ({stats.total})
                        </h1>
                        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                            Developers subscribed via the footer newsletter
                            form.
                        </p>
                    </div>

                    <a
                        href={exportHref}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-zinc-950"
                    >
                        <Download className="size-3.5" />
                        <span>Export CSV</span>
                    </a>
                </header>

                {/* KPI Strip */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            <span>Active / Unsubscribed</span>
                            <Users className="size-4 text-zinc-400" />
                        </div>
                        <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {stats.active ?? stats.total}{' '}
                            <span className="text-sm font-normal text-zinc-400">
                                / {stats.unsubscribed ?? 0} unsub
                            </span>
                        </p>
                    </div>

                    <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            <span>Bangla (bn) Active</span>
                            <Mail className="size-4 text-zinc-400" />
                        </div>
                        <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {stats.bn}
                        </p>
                    </div>

                    <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            <span>English (en) Active</span>
                            <Globe className="size-4 text-zinc-400" />
                        </div>
                        <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {stats.en}
                        </p>
                    </div>
                </div>

                {/* Unified Linear Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <div
                            role="tablist"
                            aria-label="Filter by locale"
                            className="inline-flex flex-wrap items-center rounded-lg bg-zinc-100/80 p-1 dark:bg-zinc-900"
                        >
                            {LOCALE_TABS.map((tab) => {
                                const active = filters.locale === tab.value;

                                return (
                                    <button
                                        key={tab.value || 'all'}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() =>
                                            applyFilter({ locale: tab.value })
                                        }
                                        className={`relative isolate rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                                            active
                                                ? 'text-zinc-950 dark:text-white'
                                                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                        }`}
                                    >
                                        {active && (
                                            <SlidingIndicator
                                                layoutId="admin-subscribers-locale"
                                                variant="surface"
                                            />
                                        )}
                                        <span className="relative z-10">
                                            {tab.label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <div
                            role="tablist"
                            aria-label="Filter by status"
                            className="inline-flex flex-wrap items-center rounded-lg bg-zinc-100/80 p-1 dark:bg-zinc-900"
                        >
                            {STATUS_TABS.map((tab) => {
                                const active =
                                    (filters.status ?? '') === tab.value;

                                return (
                                    <button
                                        key={tab.value || 'all-status'}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() =>
                                            applyFilter({ status: tab.value })
                                        }
                                        className={`relative isolate rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                                            active
                                                ? 'text-zinc-950 dark:text-white'
                                                : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                        }`}
                                    >
                                        {active && (
                                            <SlidingIndicator
                                                layoutId="admin-subscribers-status"
                                                variant="surface"
                                            />
                                        )}
                                        <span className="relative z-10">
                                            {tab.label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilter({ q: q.trim() });
                        }}
                        className="relative"
                    >
                        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-zinc-400" />
                        <input
                            type="search"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Search email..."
                            className="h-9 w-56 rounded-lg border border-zinc-200 bg-white pr-3 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none sm:w-64 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-white"
                        />
                    </form>
                </div>

                {selectedIds.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2.5 dark:border-zinc-700 dark:bg-zinc-900">
                        <span className="text-xs font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                            {selectedIds.length} selected
                        </span>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={deleteSelected}
                                className="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:bg-zinc-900 dark:text-red-400"
                            >
                                Delete Selected
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedIds([])}
                                className="px-2 py-1 text-xs text-zinc-500 hover:text-zinc-950 dark:hover:text-white"
                            >
                                Clear
                            </button>
                        </div>
                    </div>
                )}

                {subscribers.data.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200/80 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
                        <Mail className="mx-auto size-6 text-zinc-400" />
                        <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            No subscribers found.
                        </p>
                        {(filters.locale || filters.q) && (
                            <button
                                type="button"
                                onClick={() => {
                                    setQ('');
                                    router.get('/admin/subscribers');
                                }}
                                className="mt-4 inline-flex h-8 items-center rounded-lg border border-zinc-200 px-3 text-xs font-medium text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:text-zinc-300"
                            >
                                Reset filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead className="border-b border-zinc-200/80 bg-zinc-50/70 text-[11px] font-medium tracking-wider text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
                                    <tr>
                                        <th className="w-10 px-4 py-3">
                                            <input
                                                type="checkbox"
                                                aria-label="Select all subscribers"
                                                checked={allSelected}
                                                onChange={toggleAll}
                                                className="size-4 rounded border-zinc-300 accent-zinc-950 dark:border-zinc-700 dark:accent-white"
                                            />
                                        </th>
                                        <th className="px-4 py-3">Email</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Locale</th>
                                        <th className="px-4 py-3">Source</th>
                                        <th className="px-4 py-3">
                                            Subscribed
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                                    {subscribers.data.map((row) => (
                                        <tr
                                            key={row.id}
                                            className="group transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                                        >
                                            <td className="w-10 px-4 py-3.5">
                                                <input
                                                    type="checkbox"
                                                    aria-label={`Select ${row.email}`}
                                                    checked={selectedIds.includes(
                                                        row.id,
                                                    )}
                                                    onChange={() =>
                                                        toggleOne(row.id)
                                                    }
                                                    className="size-4 rounded border-zinc-300 accent-zinc-950 dark:border-zinc-700 dark:accent-white"
                                                />
                                            </td>
                                            <td className="px-4 py-3.5 font-mono text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
                                                {row.email}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <span className="inline-flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                                                    <span
                                                        className={`size-1.5 rounded-full ${
                                                            row.status ===
                                                            'pending'
                                                                ? 'bg-[#D97706]'
                                                                : row.is_active
                                                                  ? 'bg-[#16A34A]'
                                                                  : 'bg-zinc-400'
                                                        }`}
                                                    />
                                                    {row.status === 'pending'
                                                        ? 'Pending'
                                                        : row.is_active
                                                          ? 'Active'
                                                          : 'Unsubscribed'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                                                {row.locale}
                                            </td>
                                            <td className="px-4 py-3.5 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                                                {row.source}
                                            </td>
                                            <td className="px-4 py-3.5 text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400">
                                                {row.subscribed_date}
                                            </td>
                                            <td className="px-4 py-3.5 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        deleteSubscriber(row)
                                                    }
                                                    aria-label={`Delete ${row.email}`}
                                                    className="inline-flex size-8 items-center justify-center rounded-md text-zinc-400 opacity-70 transition-colors group-hover:opacity-100 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                <AdminPagination links={subscribers.links} />
            </div>
        </>
    );
}
