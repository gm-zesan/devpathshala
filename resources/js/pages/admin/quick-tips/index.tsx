import { Head, Link, router } from '@inertiajs/react';
import { Eye, Lightbulb, MoreHorizontal, Pencil, Search } from 'lucide-react';
import { useState } from 'react';
import { SlidingIndicator } from '@/components/motion';
import {
    AdminPagination,
    type PaginationLink,
} from '@/components/admin-pagination';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

type TipRow = {
    id: number;
    locale: string;
    slug: string;
    category: string;
    difficulty_bn: string;
    effective_status: string;
    effective_status_bn: string;
    title?: string;
    title_bn: string;
    title_en?: string;
    framework_version: string | null;
    verified_at: string | null;
    sort_order: number;
    is_listed: boolean;
};

const STATUS_TABS: Array<{ value: string; label: string }> = [
    { value: '', label: 'All' },
    { value: 'verified', label: 'Verified' },
    { value: 'published', label: 'Published' },
    { value: 'draft', label: 'Draft' },
    { value: 'needs-update', label: 'Needs Update' },
];

function statusDotClass(status: string): string {
    if (status === 'verified' || status === 'published') {
        return 'bg-[#16A34A]';
    }
    if (status === 'draft' || status === 'needs-update') {
        return 'bg-[#D97706]';
    }

    return 'bg-[#A1A1AA]';
}

export default function AdminQuickTipsIndex({
    tips,
    categories = [],
    filters = { status: '', category: '', locale: '', q: '' },
}: {
    tips: {
        data: TipRow[];
        links: PaginationLink[];
        total: number;
    };
    categories?: string[];
    filters?: { status: string; category: string; locale?: string; q: string };
    statuses?: Array<{ value: string; label: string }>;
}) {
    const [q, setQ] = useState(filters.q);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);

    const allRowIds = tips.data.map((t) => t.id);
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

    const runBulk = (action: 'verify' | 'draft' | 'list' | 'unlist') => {
        if (selectedIds.length === 0) return;
        router.post(
            '/admin/articles/bulk',
            { ids: selectedIds, action },
            {
                preserveScroll: true,
                onSuccess: () => setSelectedIds([]),
            },
        );
    };

    const applyFilter = (next: Partial<typeof filters>) => {
        const merged = { ...filters, ...next };
        const clean: Record<string, string> = {};
        if (merged.status) clean.status = merged.status;
        if (merged.category) clean.category = merged.category;
        if (merged.locale) clean.locale = merged.locale;
        if (merged.q) clean.q = merged.q;
        router.get('/admin/quick-tips', clean, {
            preserveState: true,
            replace: true,
        });
    };

    const setStatusQuick = (
        tipId: number,
        status:
            | 'draft'
            | 'review'
            | 'verified'
            | 'published'
            | 'needs-update'
            | '',
    ) => {
        router.patch(
            `/admin/articles/${tipId}/status`,
            { admin_status_override: status },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Quick Tips Manager | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header>
                    <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                        Quick Tips ({tips.total})
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        Status, ordering, and visibility of all Quick Tips by
                        category.
                    </p>
                </header>

                {/* Unified Linear Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                        role="tablist"
                        aria-label="Filter tips by status"
                        className="inline-flex flex-wrap items-center rounded-lg bg-zinc-100/80 p-1 dark:bg-zinc-900"
                    >
                        {STATUS_TABS.map((tab) => {
                            const active = filters.status === tab.value;

                            return (
                                <button
                                    key={tab.value || 'all'}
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
                                            layoutId="admin-tips-status"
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

                    <div className="flex flex-wrap items-center gap-2">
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
                                placeholder="Search tips..."
                                className="h-9 w-48 rounded-lg border border-zinc-200 bg-white pr-3 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none sm:w-56 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-white"
                            />
                        </form>

                        <Select
                            value={filters.locale || '__all__'}
                            onValueChange={(value) =>
                                applyFilter({
                                    locale: value === '__all__' ? '' : value,
                                })
                            }
                        >
                            <SelectTrigger className="h-9 w-28 rounded-lg border-zinc-200 bg-white text-xs dark:border-zinc-800 dark:bg-zinc-900">
                                <SelectValue placeholder="All locales" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="__all__">
                                    All locales
                                </SelectItem>
                                <SelectItem value="bn">Bangla (bn)</SelectItem>
                                <SelectItem value="en">English (en)</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select
                            value={filters.category || '__all__'}
                            onValueChange={(value) =>
                                applyFilter({
                                    category: value === '__all__' ? '' : value,
                                })
                            }
                        >
                            <SelectTrigger className="h-9 w-40 rounded-lg border-zinc-200 bg-white text-xs dark:border-zinc-800 dark:bg-zinc-900">
                                <SelectValue placeholder="All categories" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="__all__">
                                    All categories
                                </SelectItem>
                                {categories.map((cat) => (
                                    <SelectItem key={cat} value={cat}>
                                        {cat}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {selectedIds.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-2.5 dark:border-zinc-700 dark:bg-zinc-900">
                        <span className="text-xs font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                            {selectedIds.length} selected
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => runBulk('verify')}
                                className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                            >
                                Mark Verified
                            </button>
                            <button
                                type="button"
                                onClick={() => runBulk('draft')}
                                className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                            >
                                Move to Draft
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

                {tips.data.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200/80 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
                        <Lightbulb className="mx-auto size-6 text-zinc-400" />
                        <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            No Quick Tips found.
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setQ('');
                                router.get('/admin/quick-tips');
                            }}
                            className="mt-4 inline-flex h-9 items-center rounded-lg bg-zinc-950 px-4 text-xs font-medium text-white hover:opacity-90 dark:bg-white dark:text-zinc-950"
                        >
                            Reset filters
                        </button>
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
                                                aria-label="Select all tips"
                                                checked={allSelected}
                                                onChange={toggleAll}
                                                className="size-4 rounded border-zinc-300 dark:border-zinc-700"
                                            />
                                        </th>
                                        <th className="px-4 py-3">Tip</th>
                                        <th className="px-4 py-3">
                                            Category & Level
                                        </th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">
                                            Order & Verified
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                                    {tips.data.map((tip) => (
                                        <tr
                                            key={tip.id}
                                            className="group transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                                        >
                                            <td className="w-10 px-4 py-3.5">
                                                <input
                                                    type="checkbox"
                                                    aria-label={`Select ${tip.title ?? tip.title_bn}`}
                                                    checked={selectedIds.includes(
                                                        tip.id,
                                                    )}
                                                    onChange={() =>
                                                        toggleOne(tip.id)
                                                    }
                                                    className="size-4 rounded border-zinc-300 dark:border-zinc-700"
                                                />
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    <Link
                                                        href={`/admin/articles/${tip.id}`}
                                                        className="font-medium text-zinc-950 hover:underline dark:text-zinc-100"
                                                    >
                                                        {tip.title ??
                                                            (tip.locale === 'en'
                                                                ? tip.title_en ||
                                                                  tip.title_bn
                                                                : tip.title_bn)}
                                                    </Link>
                                                    <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600 uppercase dark:bg-zinc-800 dark:text-zinc-400">
                                                        {tip.locale}
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                                                    {tip.slug}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs">
                                                <p className="font-mono text-zinc-800 uppercase dark:text-zinc-200">
                                                    {tip.category}
                                                </p>
                                                <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                                                    {tip.difficulty_bn}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs">
                                                <span className="inline-flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
                                                    <span
                                                        className={`inline-block size-1.5 rounded-full ${statusDotClass(tip.effective_status)}`}
                                                    />
                                                    <span className="capitalize">
                                                        {tip.effective_status}
                                                    </span>
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 font-mono text-[13px] text-zinc-500 tabular-nums">
                                                #{tip.sort_order} ·{' '}
                                                {tip.verified_at ?? '-'}
                                            </td>
                                            <td className="px-4 py-3.5 text-right">
                                                <div className="inline-flex items-center gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                                                    <Link
                                                        href={`/admin/articles/${tip.id}`}
                                                        aria-label="Details"
                                                        className="inline-flex size-7 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                                                    >
                                                        <Eye className="size-3.5" />
                                                    </Link>
                                                    <Link
                                                        href={`/admin/articles/${tip.id}/edit`}
                                                        aria-label="Edit"
                                                        className="inline-flex size-7 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                                                    >
                                                        <Pencil className="size-3.5" />
                                                    </Link>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger
                                                            asChild
                                                        >
                                                            <button
                                                                type="button"
                                                                aria-label="More actions"
                                                                className="inline-flex size-7 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                                                            >
                                                                <MoreHorizontal className="size-3.5" />
                                                            </button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    setStatusQuick(
                                                                        tip.id,
                                                                        'verified',
                                                                    )
                                                                }
                                                            >
                                                                Mark Verified
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    setStatusQuick(
                                                                        tip.id,
                                                                        'draft',
                                                                    )
                                                                }
                                                            >
                                                                Move to Draft
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    setStatusQuick(
                                                                        tip.id,
                                                                        '',
                                                                    )
                                                                }
                                                            >
                                                                Clear Override
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Pagination */}
                <AdminPagination links={tips.links} />
            </div>
        </>
    );
}
