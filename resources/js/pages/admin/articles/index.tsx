import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';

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

    return (
        <>
            <Head title="আর্টিকেল তালিকা | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header className="border-b border-border pb-4">
                    <h1 className="text-2xl font-semibold text-foreground">
                        আর্টিকেল ও গাইড তালিকা
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        ফ্রন্টম্যাটার স্ট্যাটাস, অ্যাডমিন ওভাররাইড এবং যাচাইকৃত ভার্সন দেখো।
                    </p>
                </header>

                {/* Filter bar */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilter({ q: q.trim() });
                    }}
                    className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-none sm:grid-cols-2 lg:grid-cols-5 dark:border-zinc-800 dark:bg-zinc-900"
                >
                    <input
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="শিরোনাম বা slug..."
                        className="min-h-[40px] rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                    />
                    <select
                        value={filters.track}
                        onChange={(e) => applyFilter({ track: e.target.value })}
                        className="min-h-[40px] rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                    >
                        <option value="">সব ট্র্যাক</option>
                        {options.tracks.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                    <select
                        value={filters.content_type}
                        onChange={(e) =>
                            applyFilter({ content_type: e.target.value })
                        }
                        className="min-h-[40px] rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                    >
                        <option value="">সব ধরন</option>
                        {options.contentTypes.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                    <select
                        value={filters.status}
                        onChange={(e) =>
                            applyFilter({ status: e.target.value })
                        }
                        className="min-h-[40px] rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                    >
                        <option value="">সব স্ট্যাটাস</option>
                        {options.statuses.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                    <select
                        value={filters.difficulty}
                        onChange={(e) =>
                            applyFilter({ difficulty: e.target.value })
                        }
                        className="min-h-[40px] rounded-md border border-input bg-background px-3 py-1.5 text-sm"
                    >
                        <option value="">সব স্তর</option>
                        {options.difficulties.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </form>

                {/* Table */}
                <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                    <table className="w-full border-collapse text-left text-sm">
                        <thead className="border-b border-border bg-secondary text-xs text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 font-semibold">
                                    শিরোনাম
                                </th>
                                <th className="px-4 py-3 font-semibold">
                                    ট্র্যাক / ধরন
                                </th>
                                <th className="px-4 py-3 font-semibold">
                                    স্ট্যাটাস
                                </th>
                                <th className="px-4 py-3 font-semibold">
                                    ভার্সন / যাচাই
                                </th>
                                <th className="px-4 py-3 text-right font-semibold">
                                    অ্যাকশন
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {articles.data.map((article) => (
                                <tr
                                    key={article.id}
                                    className="hover:bg-secondary/30"
                                >
                                    <td className="px-4 py-3">
                                        <Link
                                            href={`/admin/articles/${article.id}`}
                                            className="font-semibold text-foreground hover:text-primary"
                                        >
                                            {article.title_bn}
                                        </Link>
                                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                                            {article.slug}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3 text-xs">
                                        <p>{article.track_bn}</p>
                                        <p className="text-muted-foreground">
                                            {article.content_type_bn} ·{' '}
                                            {article.difficulty_bn}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3 text-xs">
                                        <span className="inline-block rounded border border-border bg-secondary px-2 py-0.5 font-medium">
                                            {article.effective_status_bn}
                                        </span>
                                        {article.admin_status_override && (
                                            <span className="ml-1.5 font-mono text-[11px] text-primary">
                                                (ওভাররাইড)
                                            </span>
                                        )}
                                        {!article.is_listed && (
                                            <span className="ml-1.5 text-[11px] text-muted-foreground">
                                                · আনলিস্টেড
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                                        <p>
                                            v{article.framework_version ?? '-'}
                                        </p>
                                        <p>{article.verified_at ?? '-'}</p>
                                    </td>
                                    <td className="px-4 py-3 text-right text-xs">
                                        <div className="inline-flex items-center gap-3">
                                            <Link
                                                href={`/admin/articles/${article.id}`}
                                                className="font-semibold text-primary hover:underline"
                                            >
                                                বিস্তারিত
                                            </Link>
                                            <Link
                                                href={`/admin/articles/${article.id}/edit`}
                                                className="font-semibold text-foreground hover:text-primary"
                                            >
                                                এডিট
                                            </Link>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="flex flex-wrap items-center gap-2">
                    {articles.links.map((link, idx) =>
                        link.url ? (
                            <Link
                                key={idx}
                                href={link.url}
                                className={`rounded border px-3 py-1.5 text-xs font-medium ${
                                    link.active
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-card text-foreground hover:border-primary'
                                }`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ) : (
                            <span
                                key={idx}
                                className="rounded border border-border px-3 py-1.5 text-xs text-muted-foreground"
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ),
                    )}
                </div>
            </div>
        </>
    );
}
