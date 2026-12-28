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
    title_bn: string;
    framework_version: string | null;
    verified_at: string | null;
    updated_at: string | null;
    is_listed: boolean;
    public_url: string;
};

type Option = { value: string; label: string };

const STATUS_TABS: Array<{ value: string; label: string }> = [
    { value: '', label: 'সব' },
    { value: 'verified', label: 'ভেরিফায়েড' },
    { value: 'published', label: 'প্রকাশিত' },
    { value: 'draft', label: 'ড্রাফট' },
    { value: 'needs-update', label: 'আপডেট দরকার' },
];

function statusDotClass(status: string): string {
    if (status === 'verified' || status === 'published') {
        return 'bg-emerald-500';
    }
    if (status === 'draft' || status === 'needs-update') {
        return 'bg-amber-500';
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
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    filters: {
        track: string;
        content_type: string;
        status: string;
        difficulty: string;
        q: string;
    };
    options: {
        tracks: Option[];
        contentTypes: Option[];
        statuses: Option[];
        difficulties: Option[];
    };
}) {
    const [q, setQ] = useState(filters.q);

    const applyFilter = (next: Partial<typeof filters>) => {
        const merged = { ...filters, ...next };
        const clean: Record<string, string> = {};
        if (merged.track) clean.track = merged.track;
        if (merged.content_type) clean.content_type = merged.content_type;
        if (merged.status) clean.status = merged.status;
        if (merged.difficulty) clean.difficulty = merged.difficulty;
        if (merged.q) clean.q = merged.q;

        router.get('/admin/articles', clean, {
            preserveState: true,
            replace: true,
        });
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
            <Head title="গাইড ও আর্টিকেল তালিকা | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header>
                    <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                        গাইড ও আর্টিকেল তালিকা
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        ফ্রন্টম্যাটার স্ট্যাটাস, অ্যাডমিন ওভাররাইড এবং যাচাইকৃত ভার্সন পরিচালনা করো।
                    </p>
                </header>

                {/* Unified Linear Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                        role="tablist"
                        aria-label="স্ট্যাটাস ফিল্টার"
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
                                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all duration-150 ${
                                        active
                                            ? 'bg-white text-zinc-950 shadow-2xs dark:bg-zinc-800 dark:text-white'
                                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    {tab.label}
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
                                placeholder="শিরোনাম বা slug..."
                                className="h-9 w-48 rounded-lg border border-zinc-200 bg-white pr-3 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-teal-600 focus:outline-none sm:w-56 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-teal-400"
                            />
                        </form>

                        <Select
                            value={filters.track || '__all__'}
                            onValueChange={(value) =>
                                applyFilter({
                                    track: value === '__all__' ? '' : value,
                                })
                            }
                        >
                            <SelectTrigger className="h-9 w-36 rounded-lg border-zinc-200 bg-white text-xs dark:border-zinc-800 dark:bg-zinc-900">
                                <SelectValue placeholder="সব ট্র্যাক" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="__all__">সব ট্র্যাক</SelectItem>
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
                                <SelectValue placeholder="সব ধরন" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="__all__">সব ধরন</SelectItem>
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

                {/* Data Table or Empty State */}
                {articles.data.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200/80 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
                        <BookOpen className="mx-auto size-6 text-zinc-400" />
                        <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            এই ফিল্টারে কোনো গাইড বা আর্টিকেল পাওয়া যায়নি।
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setQ('');
                                router.get('/admin/articles');
                            }}
                            className="mt-4 inline-flex h-9 items-center rounded-lg bg-zinc-950 px-4 text-xs font-medium text-white hover:opacity-90 dark:bg-white dark:text-zinc-950"
                        >
                            ফিল্টার রিসেট করো
                        </button>
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead className="border-b border-zinc-200/80 bg-zinc-50/70 text-[11px] font-medium tracking-wider text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
                                    <tr>
                                        <th className="px-4 py-3">শিরোনাম</th>
                                        <th className="px-4 py-3">
                                            ট্র্যাক ও ধরন
                                        </th>
                                        <th className="px-4 py-3">স্ট্যাটাস</th>
                                        <th className="px-4 py-3">
                                            ভার্সন ও যাচাই
                                        </th>
                                        <th className="px-4 py-3 text-right">
                                            অ্যাকশন
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                                    {articles.data.map((article) => (
                                        <tr
                                            key={article.id}
                                            className="group transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                                        >
                                            <td className="px-4 py-3.5">
                                                <Link
                                                    href={`/admin/articles/${article.id}`}
                                                    className="font-medium text-zinc-950 hover:text-teal-700 dark:text-zinc-100 dark:hover:text-teal-400"
                                                >
                                                    {article.title_bn}
                                                </Link>
                                                <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                                                    {article.slug}
                                                    {!article.is_listed
                                                        ? ' · unlisted'
                                                        : ''}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs">
                                                <p className="text-zinc-800 dark:text-zinc-200">
                                                    {article.track_bn}
                                                </p>
                                                <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">
                                                    {article.content_type_bn} ·{' '}
                                                    {article.difficulty_bn}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs">
                                                <span className="inline-flex items-center gap-2 text-zinc-800 dark:text-zinc-200">
                                                    <span
                                                        className={`inline-block size-1.5 rounded-full ${statusDotClass(article.effective_status)}`}
                                                    />
                                                    <span>
                                                        {
                                                            article.effective_status_bn
                                                        }
                                                    </span>
                                                </span>
                                                {article.admin_status_override && (
                                                    <span className="ml-2 font-mono text-[11px] text-teal-700 dark:text-teal-400">
                                                        override
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 font-mono text-[13px] text-zinc-500 tabular-nums">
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
                                                        aria-label="বিস্তারিত"
                                                        title="বিস্তারিত"
                                                        className="inline-flex size-7 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                                                    >
                                                        <Eye className="size-3.5" />
                                                    </Link>
                                                    <Link
                                                        href={`/admin/articles/${article.id}/edit`}
                                                        aria-label="এডিট"
                                                        title="এডিট"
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
                                                                aria-label="আরও অ্যাকশন"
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
                                                                    পাবলিক পেজ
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
                                                                ভেরিফায়েড করো
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    setStatusQuick(
                                                                        article.id,
                                                                        'draft',
                                                                    )
                                                                }
                                                            >
                                                                ড্রাফটে রাখো
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    setStatusQuick(
                                                                        article.id,
                                                                        '',
                                                                    )
                                                                }
                                                            >
                                                                ওভাররাইড মুছো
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
                <div className="flex flex-wrap items-center gap-1.5">
                    {articles.links.map((link, idx) =>
                        link.url ? (
                            <Link
                                key={idx}
                                href={link.url}
                                className={`rounded-lg border px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                                    link.active
                                        ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                                        : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700'
                                }`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ) : (
                            <span
                                key={idx}
                                className="rounded-lg border border-zinc-200/70 px-3 py-1.5 text-xs text-zinc-400 tabular-nums dark:border-zinc-800/70 dark:text-zinc-600"
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ),
                    )}
                </div>
            </div>
        </>
    );
}
