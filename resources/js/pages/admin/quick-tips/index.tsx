import { Head, Link, router } from '@inertiajs/react';
import { Eye, Lightbulb, MoreHorizontal, Pencil, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toBanglaDigits } from '@/components/kb/track-accent';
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
    slug: string;
    category: string;
    difficulty_bn: string;
    effective_status: string;
    effective_status_bn: string;
    title_bn: string;
    framework_version: string | null;
    verified_at: string | null;
    sort_order: number;
    is_listed: boolean;
};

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

export default function AdminQuickTipsIndex({
    tips = [],
    filters = { status: '', q: '' },
}: {
    tips?: TipRow[];
    filters?: { status: string; q: string };
    statuses?: Array<{ value: string; label: string }>;
}) {
    const [q, setQ] = useState(filters.q);
    const [selectedCategory, setSelectedCategory] = useState<string>('__all__');

    const categories = useMemo(() => {
        return Array.from(new Set(tips.map((t) => t.category))).sort();
    }, [tips]);

    const visibleTips = useMemo(() => {
        if (selectedCategory === '__all__') {
            return tips;
        }

        return tips.filter((t) => t.category === selectedCategory);
    }, [tips, selectedCategory]);

    const applyFilter = (next: Partial<typeof filters>) => {
        const merged = { ...filters, ...next };
        const clean: Record<string, string> = {};
        if (merged.status) clean.status = merged.status;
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
            <Head title="Quick Tips ম্যানেজার | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header>
                    <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                        Quick Tips তালিকা ({toBanglaDigits(visibleTips.length)})
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        ক্যাটাগরি অনুযায়ী সব Quick Tips-এর স্ট্যাটাস, অর্ডার ও দৃশ্যমানতা।
                    </p>
                </header>

                {/* Unified Linear Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                        role="tablist"
                        aria-label="টিপস স্ট্যাটাস ফিল্টার"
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
                                placeholder="টিপস খুঁজুন..."
                                className="h-9 w-48 rounded-lg border border-zinc-200 bg-white pr-3 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-teal-600 focus:outline-none sm:w-56 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-teal-400"
                            />
                        </form>

                        <Select
                            value={selectedCategory}
                            onValueChange={setSelectedCategory}
                        >
                            <SelectTrigger className="h-9 w-40 rounded-lg border-zinc-200 bg-white text-xs dark:border-zinc-800 dark:bg-zinc-900">
                                <SelectValue placeholder="সব ক্যাটাগরি" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="__all__">
                                    সব ক্যাটাগরি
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

                {visibleTips.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200/80 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
                        <Lightbulb className="mx-auto size-6 text-zinc-400" />
                        <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            কোনো Quick Tip পাওয়া যায়নি।
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setQ('');
                                setSelectedCategory('__all__');
                                router.get('/admin/quick-tips');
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
                                        <th className="px-4 py-3">টিপস</th>
                                        <th className="px-4 py-3">
                                            ক্যাটাগরি ও স্তর
                                        </th>
                                        <th className="px-4 py-3">স্ট্যাটাস</th>
                                        <th className="px-4 py-3">ক্রম ও যাচাই</th>
                                        <th className="px-4 py-3 text-right">
                                            অ্যাকশন
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                                    {visibleTips.map((tip) => (
                                        <tr
                                            key={tip.id}
                                            className="group transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                                        >
                                            <td className="px-4 py-3.5">
                                                <Link
                                                    href={`/admin/articles/${tip.id}`}
                                                    className="font-medium text-zinc-950 hover:text-teal-700 dark:text-zinc-100 dark:hover:text-teal-400"
                                                >
                                                    {tip.title_bn}
                                                </Link>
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
                                                    <span>
                                                        {
                                                            tip.effective_status_bn
                                                        }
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
                                                        aria-label="বিস্তারিত"
                                                        className="inline-flex size-7 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                                                    >
                                                        <Eye className="size-3.5" />
                                                    </Link>
                                                    <Link
                                                        href={`/admin/articles/${tip.id}/edit`}
                                                        aria-label="এডিট"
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
                                                                onClick={() =>
                                                                    setStatusQuick(
                                                                        tip.id,
                                                                        'verified',
                                                                    )
                                                                }
                                                            >
                                                                ভেরিফায়েড করো
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    setStatusQuick(
                                                                        tip.id,
                                                                        'draft',
                                                                    )
                                                                }
                                                            >
                                                                ড্রাফটে রাখো
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem
                                                                onClick={() =>
                                                                    setStatusQuick(
                                                                        tip.id,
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
            </div>
        </>
    );
}
