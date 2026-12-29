import { Head, Link, router } from '@inertiajs/react';
import {
    Download,
    Globe,
    Mail,
    Search,
    Trash2,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import { toBanglaDigits } from '@/components/kb/track-accent';

type SubscriberRow = {
    id: number;
    email: string;
    locale: string;
    source: string;
    subscribed_at: string;
    subscribed_date: string;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedSubscribers = {
    data: SubscriberRow[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    total: number;
};

const LOCALE_TABS: Array<{ value: string; label: string }> = [
    { value: '', label: 'সব' },
    { value: 'bn', label: 'বাংলা (bn)' },
    { value: 'en', label: 'English (en)' },
];

export default function AdminSubscribersIndex({
    subscribers,
    stats = { total: 0, bn: 0, en: 0 },
    filters = { locale: '', q: '' },
}: {
    subscribers: PaginatedSubscribers;
    stats?: { total: number; bn: number; en: number };
    filters?: { locale: string; q: string };
}) {
    const [q, setQ] = useState(filters.q);

    const applyFilter = (next: Partial<typeof filters>) => {
        const merged = { ...filters, ...next };
        const clean: Record<string, string> = {};
        if (merged.locale) clean.locale = merged.locale;
        if (merged.q) clean.q = merged.q;
        router.get('/admin/subscribers', clean, {
            preserveState: true,
            replace: true,
        });
    };

    const deleteSubscriber = (row: SubscriberRow) => {
        if (!window.confirm(`${row.email} তালিকা থেকে মুছে ফেলতে চাও?`)) {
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

            <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                            Newsletter Subscribers ({toBanglaDigits(stats.total)})
                        </h1>
                        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                            ফুটার নিউজলেটার ফর্ম থেকে সাবস্ক্রাইব করা ডেভেলপারদের তালিকা।
                        </p>
                    </div>

                    <a
                        href={exportHref}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-zinc-950"
                    >
                        <Download className="size-3.5" />
                        <span>CSV Export</span>
                    </a>
                </header>

                {/* KPI Strip */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            <span>মোট সাবস্ক্রাইবার</span>
                            <Users className="size-4 text-zinc-400" />
                        </div>
                        <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {toBanglaDigits(stats.total)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            <span>বাংলা (bn)</span>
                            <Mail className="size-4 text-zinc-400" />
                        </div>
                        <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {toBanglaDigits(stats.bn)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            <span>English (en)</span>
                            <Globe className="size-4 text-zinc-400" />
                        </div>
                        <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 tabular-nums dark:text-white">
                            {toBanglaDigits(stats.en)}
                        </p>
                    </div>
                </div>

                {/* Unified Linear Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                        role="tablist"
                        aria-label="ভাষা ফিল্টার"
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
                            placeholder="ইমেইল খুঁজুন..."
                            className="h-9 w-56 rounded-lg border border-zinc-200 bg-white pr-3 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none sm:w-64 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-white"
                        />
                    </form>
                </div>

                {subscribers.data.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200/80 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
                        <Mail className="mx-auto size-6 text-zinc-400" />
                        <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            কোনো সাবস্ক্রাইবার পাওয়া যায়নি।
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
                                ফিল্টার রিসেট করো
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-xl border border-zinc-200/80 dark:border-zinc-800">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-zinc-200/80 bg-zinc-50/70 text-[11px] font-medium tracking-wider text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
                                    <tr>
                                        <th className="px-4 py-3">ইমেইল</th>
                                        <th className="px-4 py-3">ভাষা</th>
                                        <th className="px-4 py-3">সোর্স</th>
                                        <th className="px-4 py-3">সাবস্ক্রাইব তারিখ</th>
                                        <th className="px-4 py-3 text-right">
                                            অ্যাকশন
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-200/70 bg-white dark:divide-zinc-800/80 dark:bg-transparent">
                                    {subscribers.data.map((row) => (
                                        <tr
                                            key={row.id}
                                            className="group transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                                        >
                                            <td className="px-4 py-3.5 font-mono text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
                                                {row.email}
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
                                                    aria-label={`${row.email} মুছে ফেলো`}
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

                {subscribers.last_page > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
                        <span className="tabular-nums">
                            পেজ {toBanglaDigits(subscribers.current_page)} /{' '}
                            {toBanglaDigits(subscribers.last_page)}
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                            {subscribers.links.map((link, idx) =>
                                link.url ? (
                                    <Link
                                        key={`${link.label}-${idx}`}
                                        href={link.url}
                                        preserveScroll
                                        className={`rounded-md border px-2.5 py-1 transition-colors ${
                                            link.active
                                                ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                                                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                                        }`}
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                    />
                                ) : (
                                    <span
                                        key={`${link.label}-${idx}`}
                                        className="rounded-md border border-zinc-200/60 px-2.5 py-1 text-zinc-400 dark:border-zinc-800/60 dark:text-zinc-600"
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                    />
                                ),
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
