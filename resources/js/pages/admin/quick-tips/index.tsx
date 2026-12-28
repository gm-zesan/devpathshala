import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { toBanglaDigits } from '@/components/kb/track-accent';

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

export default function AdminQuickTipsIndex({
    tips = [],
    filters = { status: '', q: '' },
    statuses = [],
}: {
    tips?: TipRow[];
    filters?: { status: string; q: string };
    statuses?: Array<{ value: string; label: string }>;
}) {
    const [q, setQ] = useState(filters.q);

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

    const grouped = tips.reduce<Record<string, TipRow[]>>((acc, tip) => {
        const key = tip.category;
        if (!acc[key]) acc[key] = [];
        acc[key].push(tip);
        return acc;
    }, {});

    return (
        <>
            <Head title="Quick Tips ম্যানেজার | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header className="border-b border-border pb-4">
                    <h1 className="text-2xl font-semibold text-foreground">
                        Quick Tips তালিকা ({toBanglaDigits(tips.length)})
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        ক্যাটাগরি অনুযায়ী সব Quick Tips-এর স্ট্যাটাস ও ক্রম।
                    </p>
                </header>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilter({ q: q.trim() });
                    }}
                    className="flex flex-wrap gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-none dark:border-zinc-800 dark:bg-zinc-900"
                >
                    <input
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="টিপস খুঁজুন..."
                        className="min-h-[40px] flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                    />
                    <select
                        value={filters.status}
                        onChange={(e) =>
                            applyFilter({ status: e.target.value })
                        }
                        className="min-h-[40px] rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                    >
                        <option value="">সব স্ট্যাটাস</option>
                        {statuses.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </select>
                </form>

                <div className="space-y-6">
                    {Object.entries(grouped).map(([category, items]) => (
                        <section
                            key={category}
                            className="rounded-xl border border-zinc-200 bg-white shadow-none dark:border-zinc-800 dark:bg-zinc-900"
                        >
                            <div className="flex items-center justify-between border-b border-border bg-secondary/40 px-4 py-3">
                                <h2 className="font-mono text-sm font-semibold text-foreground uppercase">
                                    {category}
                                </h2>
                                <span className="font-mono text-xs text-muted-foreground">
                                    {toBanglaDigits(items.length)}টি
                                </span>
                            </div>
                            <ul className="divide-y divide-border">
                                {items.map((tip) => (
                                    <li
                                        key={tip.id}
                                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                                    >
                                        <div>
                                            <Link
                                                href={`/admin/articles/${tip.id}`}
                                                className="font-semibold text-foreground hover:text-primary"
                                            >
                                                {tip.title_bn}
                                            </Link>
                                            <p className="font-mono text-xs text-muted-foreground">
                                                {tip.slug} · {tip.difficulty_bn}{' '}
                                                · #{tip.sort_order}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3 text-xs">
                                            <span className="rounded border border-border bg-secondary px-2 py-0.5">
                                                {tip.effective_status_bn}
                                            </span>
                                            <Link
                                                href={`/admin/articles/${tip.id}/edit`}
                                                className="font-semibold text-primary hover:underline"
                                            >
                                                এডিট
                                            </Link>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            </div>
        </>
    );
}
