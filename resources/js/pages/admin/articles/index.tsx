import { Head, Link, router } from '@inertiajs/react';
import {
    BookOpen,
    ExternalLink,
    Eye,
    MoreHorizontal,
    Pencil,
    Search,
} from 'lucide-react';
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
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

type ArticleRow = {
    id: number;
    locale: string;
    slug: string;
    track: string;
    track_bn: string;
    content_type: string;
    content_type_bn: string;
    category: string;
    difficulty_bn: string;
    frontmatter_status: string;
    admin_status_override: string | null;
    effective_status: string;
    effective_status_bn: string;
    title?: string;
    title_bn: string;
    title_en?: string;
    framework_version: string | null;
    verified_at: string | null;
    updated_at: string | null;
    is_listed: boolean;
    public_url: string;
};

type Option = { value: string; label: string };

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

    return 'bg-zinc-400';
}

export default function AdminArticlesIndex({
    articles,
    filters,
    options,
}: {
    articles: {
        data: ArticleRow[];
        links: PaginationLink[];
    };
    filters: {
        track: string;
        content_type: string;
        status: string;
        difficulty: string;
        locale?: string;
        q: string;
        sort?: string;
        dir?: string;
    };
    options: {
        tracks: Option[];
        contentTypes: Option[];
        statuses: Option[];
        difficulties: Option[];
    };
}) {
    const [q, setQ] = useState(filters.q);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);

    const allRowIds = articles.data.map((a) => a.id);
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

    const runBulk = (
        action: 'verify' | 'draft' | 'clear_override' | 'list' | 'unlist',
    ) => {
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
        if (merged.track) clean.track = merged.track;
        if (merged.content_type) clean.content_type = merged.content_type;
        if (merged.status) clean.status = merged.status;
        if (merged.difficulty) clean.difficulty = merged.difficulty;
        if (merged.locale) clean.locale = merged.locale;
        if (merged.q) clean.q = merged.q;
        if (merged.sort) clean.sort = merged.sort;
        if (merged.dir) clean.dir = merged.dir;

        router.get('/admin/articles', clean, {
            preserveState: true,
            replace: true,
        });
    };

    const toggleSort = (column: 'title' | 'status' | 'verified_at') => {
        const isSame = filters.sort === column;
        const nextDir = isSame && filters.dir === 'asc' ? 'desc' : 'asc';
        applyFilter({ sort: column, dir: nextDir });
    };

    const sortArrow = (column: 'title' | 'status' | 'verified_at') => {
        if (filters.sort !== column) return '';
        return filters.dir === 'desc' ? ' ↓' : ' ↑';
    };

    const setStatusQuick = (
        articleId: number,
        status:
            | 'draft'
            | 'review'
            | 'verified'
            | 'published'
            | 'needs-update'
            | '',
    ) => {
        router.patch(
            `/admin/articles/${articleId}/status`,
            { admin_status_override: status },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="Guides & Articles | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header>
                    <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                        Guides & Articles
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        Manage frontmatter status, admin overrides, and verified
                        framework versions.
                    </p>
                </header>

                {/* Unified Linear Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                        role="tablist"
                        aria-label="Filter by status"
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
                                            layoutId="admin-articles-status"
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
                                placeholder="Title or slug..."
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
                            value={filters.track || '__all__'}
                            onValueChange={(value) =>
                                applyFilter({
                                    track: value === '__all__' ? '' : value,
                                })
                            }
                        >
                            <SelectTrigger className="h-9 w-36 rounded-lg border-zinc-200 bg-white text-xs dark:border-zinc-800 dark:bg-zinc-900">
                                <SelectValue placeholder="All tracks" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="__all__">
                                    All tracks
                                </SelectItem>
                                {options.tracks.map((opt) => (
                                    <SelectItem
                                        key={opt.value}
                                        value={opt.value}
                                    >
                                        {opt.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={filters.content_type || '__all__'}
                            onValueChange={(value) =>
                                applyFilter({
                                    content_type:
                                        value === '__all__' ? '' : value,
                                })
                            }
                        >
                            <SelectTrigger className="h-9 w-36 rounded-lg border-zinc-200 bg-white text-xs dark:border-zinc-800 dark:bg-zinc-900">
                                <SelectValue placeholder="All types" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="__all__">
                                    All types
                                </SelectItem>
                                {options.contentTypes.map((opt) => (
                                    <SelectItem
                                        key={opt.value}
                                        value={opt.value}
                                    >
                                        {opt.label}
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
                                onClick={() => runBulk('list')}
                                className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                            >
                                List
                            </button>
                            <button
                                type="button"
                                onClick={() => runBulk('unlist')}
                                className="rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                            >
                                Unlist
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

                {/* Data Table or Empty State */}
                {articles.data.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200/80 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
                        <BookOpen className="mx-auto size-6 text-zinc-400" />
                        <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            No guides or articles found matching this filter.
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setQ('');
                                router.get('/admin/articles');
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
                                                aria-label="Select all articles"
                                                checked={allSelected}
                                                onChange={toggleAll}
                                                className="size-4 rounded border-zinc-300 accent-zinc-950 dark:border-zinc-700 dark:accent-white"
                                            />
                                        </th>
                                        <th className="px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleSort('title')
                                                }
                                                className="inline-flex items-center gap-1 uppercase hover:text-zinc-950 dark:hover:text-white"
                                            >
                                                Title{sortArrow('title')}
                                            </button>
                                        </th>
                                        <th className="hidden px-4 py-3 md:table-cell">
                                            Track & Type
                                        </th>
                                        <th className="px-4 py-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleSort('status')
                                                }
                                                className="inline-flex items-center gap-1 uppercase hover:text-zinc-950 dark:hover:text-white"
                                            >
                                                Status{sortArrow('status')}
                                            </button>
                                        </th>
                                        <th className="hidden px-4 py-3 lg:table-cell">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleSort('verified_at')
                                                }
                                                className="inline-flex items-center gap-1 uppercase hover:text-zinc-950 dark:hover:text-white"
                                            >
                                                Version & Verified
                                                {sortArrow('verified_at')}
                                            </button>
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                                    {articles.data.map((article) => (
                                        <tr
                                            key={article.id}
                                            className="group transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                                        >
                                            <td className="w-10 px-4 py-3.5">
                                                <input
                                                    type="checkbox"
                                                    aria-label={`Select ${article.title_bn}`}
                                                    checked={selectedIds.includes(
                                                        article.id,
                                                    )}
                                                    onChange={() =>
                                                        toggleOne(article.id)
                                                    }
                                                    className="size-4 rounded border-zinc-300 accent-zinc-950 dark:border-zinc-700 dark:accent-white"
                                                />
                                            </td>
                                            <td className="min-w-[190px] px-4 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    <Link
                                                        href={`/admin/articles/${article.id}`}
                                                        className="font-medium text-zinc-950 hover:underline dark:text-zinc-100"
                                                    >
                                                        {article.title ??
                                                            (article.locale ===
                                                            'en'
                                                                ? article.title_en ||
                                                                  article.title_bn
                                                                : article.title_bn)}
                                                    </Link>
                                                    <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-600 uppercase dark:bg-zinc-800 dark:text-zinc-400">
                                                        {article.locale}
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                                                    {article.slug}
                                                    {!article.is_listed
                                                        ? ' · unlisted'
                                                        : ''}
                                                </p>
                                                <p className="mt-1 text-[11px] text-zinc-500 md:hidden">
                                                    {article.track_bn} ·{' '}
                                                    {article.content_type_bn}
                                                </p>
                                            </td>
                                            <td className="hidden px-4 py-3.5 text-xs md:table-cell">
                                                <p className="text-zinc-800 dark:text-zinc-200">
                                                    {article.track_bn}
                                                </p>
                                                <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                                                    {article.content_type_bn} ·{' '}
                                                    {article.difficulty_bn}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                                                <span className="inline-flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
                                                    <span
                                                        className={`inline-block size-1.5 rounded-full ${statusDotClass(article.effective_status)}`}
                                                    />
                                                    <span className="capitalize">
                                                        {
                                                            article.effective_status
                                                        }
                                                    </span>
                                                </span>
                                                {article.admin_status_override && (
                                                    <span className="ml-2 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                                                        override
                                                    </span>
                                                )}
                                            </td>
                                            <td className="hidden px-4 py-3.5 font-mono text-[13px] whitespace-nowrap text-zinc-500 tabular-nums lg:table-cell">
                                                <span>
                                                    v
                                                    {article.framework_version ??
                                                        '-'}
                                                </span>
                                                <span className="mx-1.5 text-zinc-300 dark:text-zinc-700">
                                                    ·
                                                </span>
                                                <span>
                                                    {article.verified_at ?? '-'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-right">
                                                <div className="inline-flex items-center gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                                                    <Link
                                                        href={`/admin/articles/${article.id}`}
                                                        aria-label="Details"
                                                        title="Details"
                                                        className="inline-flex size-7 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                                                    >
                                                        <Eye className="size-3.5" />
                                                    </Link>
                                                    <Link
                                                        href={`/admin/articles/${article.id}/edit`}
                                                        aria-label="Edit"
                                                        title="Edit"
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
                                                                asChild
                                                            >
                                                                <Link
                                                                    href={
                                                                        article.public_url
                                                                    }
                                                                >
                                                                    <ExternalLink className="mr-2 size-3.5" />
                                                                    Public Page
                                                                </Link>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    setStatusQuick(
                                                                        article.id,
                                                                        'verified',
                                                                    )
                                                                }
                                                            >
                                                                Mark Verified
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    setStatusQuick(
                                                                        article.id,
                                                                        'draft',
                                                                    )
                                                                }
                                                            >
                                                                Move to Draft
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    setStatusQuick(
                                                                        article.id,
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
                <AdminPagination links={articles.links} />
            </div>
        </>
    );
}
