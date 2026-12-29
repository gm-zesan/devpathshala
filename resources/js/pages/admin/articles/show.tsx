import { Head, Link } from '@inertiajs/react';
import { ExternalLink, Pencil } from 'lucide-react';
import { ArticleContent } from '@/components/kb/article-content';

export default function AdminArticleShow({
    article,
}: {
    article: {
        id: number;
        slug: string;
        source_path: string;
        track_bn: string;
        content_type_bn: string;
        category: string;
        difficulty_bn: string;
        frontmatter_status: string;
        frontmatter_status_bn: string;
        admin_status_override: string | null;
        effective_status_bn: string;
        title_bn: string;
        title_en: string;
        summary_bn: string;
        framework_version: string | null;
        verified_at: string | null;
        content_updated_at: string | null;
        read_time_min: number;
        computed_read_time_min: number;
        sort_order: number;
        is_listed: boolean;
        seo_title: string | null;
        seo_description: string | null;
        content_hash: string;
        synced_at: string | null;
        frontmatter: Record<string, unknown>;
        html: string;
        public_url: string;
        is_public: boolean;
        sources: Array<{ label: string; url: string; kind?: string | null }>;
        tags: string[];
    };
}) {
    return (
        <>
            <Head title={`${article.title_bn} | Admin`}>
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-8">
                <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
                    <div>
                        <p className="font-mono text-xs text-muted-foreground">
                            {article.source_path}
                        </p>
                        <h1 className="mt-1 text-2xl font-semibold text-foreground">
                            {article.title_bn}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {article.title_en}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href={`/admin/articles/${article.id}/edit`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-zinc-950 px-4 text-xs font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-zinc-950"
                        >
                            <Pencil className="size-3.5" />
                            <span>Edit Overrides</span>
                        </Link>
                        {article.is_public && (
                            <Link
                                href={article.public_url}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-800 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                            >
                                <span>Public Page</span>
                                <ExternalLink className="size-3.5" />
                            </Link>
                        )}
                    </div>
                </header>

                {/* Metadata Grid */}
                <section className="grid gap-4 rounded-xl border border-zinc-200 bg-white p-5 text-sm shadow-none sm:grid-cols-2 lg:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900">
                    <div>
                        <p className="text-xs text-muted-foreground">
                            Effective Status
                        </p>
                        <p className="mt-1 font-semibold capitalize">
                            {article.admin_status_override ??
                                article.frontmatter_status}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Frontmatter: {article.frontmatter_status}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">
                            Track & Type
                        </p>
                        <p className="mt-1 font-semibold">{article.track_bn}</p>
                        <p className="text-xs text-muted-foreground">
                            {article.content_type_bn} · {article.difficulty_bn}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">
                            Version & Verified
                        </p>
                        <p className="mt-1 font-mono text-xs">
                            v{article.framework_version ?? '-'} (
                            {article.verified_at ?? '-'})
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Read time: {article.read_time_min}m (computed:{' '}
                            {article.computed_read_time_min}m)
                        </p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground">
                            Last Synced
                        </p>
                        <p className="mt-1 font-mono text-xs">
                            {article.synced_at ?? '-'}
                        </p>
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                            sha256: {article.content_hash.slice(0, 12)}...
                        </p>
                    </div>
                </section>

                {/* Sources */}
                <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                    <h2 className="text-sm font-semibold text-foreground">
                        Sources
                    </h2>
                    <ul className="mt-3 space-y-2 text-sm">
                        {article.sources.map((s) => (
                            <li
                                key={s.url}
                                className="flex flex-wrap items-center justify-between gap-2"
                            >
                                <a
                                    href={s.url}
                                    rel="noopener"
                                    className="text-primary hover:underline"
                                >
                                    {s.label}
                                </a>
                                {s.kind && (
                                    <span className="rounded border border-border bg-secondary px-2 py-0.5 font-mono text-xs">
                                        {s.kind}
                                    </span>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Frontmatter JSON */}
                <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                    <h2 className="text-sm font-semibold text-foreground">
                        Frontmatter JSON
                    </h2>
                    <pre className="mt-3 overflow-x-auto rounded border border-border bg-secondary/50 p-4 font-mono text-xs">
                        {JSON.stringify(article.frontmatter, null, 2)}
                    </pre>
                </section>

                {/* Rendered Bangla Preview */}
                <section className="rounded-xl border border-zinc-200 bg-white p-6 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                    <h2 className="mb-5 border-b border-border pb-3 text-sm font-semibold text-foreground">
                        Rendered Preview
                    </h2>
                    <ArticleContent html={article.html} />
                </section>
            </div>
        </>
    );
}
