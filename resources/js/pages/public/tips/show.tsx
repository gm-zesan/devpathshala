import { Link } from '@inertiajs/react';
import { ArrowLeft, BookOpen, ExternalLink } from 'lucide-react';
import { ArticleContent } from '@/components/kb/article-content';
import { SeoHead } from '@/components/kb/seo-head';
import { toBanglaDigits } from '@/components/kb/track-accent';
import type { ArticleDetail } from '@/pages/public/articles/show';
import type { BreadcrumbItem, SeoProps } from '@/types/kb';

type TipDetail = ArticleDetail & {
    category_label?: string;
};

export default function TipShow({
    article,
    relatedGuide = null,
    breadcrumbs = [],
    seo,
}: {
    article: TipDetail;
    relatedGuide?: { title_bn: string; url: string } | null;
    breadcrumbs?: BreadcrumbItem[];
    seo?: SeoProps;
}) {
    return (
        <>
            <SeoHead seo={seo} />

            <main className="mx-auto max-w-[740px] px-6 py-8 sm:px-10 lg:py-10">
                {breadcrumbs.length > 0 && (
                    <nav
                        aria-label="ব্রেডক্রাম্ব"
                        className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400"
                    >
                        {breadcrumbs.map((crumb, idx) => {
                            const isLast = idx === breadcrumbs.length - 1;

                            return (
                                <span
                                    key={`${crumb.url}-${idx}`}
                                    className="flex items-center gap-1.5"
                                >
                                    {idx > 0 && <span>/</span>}
                                    {isLast ? (
                                        <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                                            {crumb.label}
                                        </span>
                                    ) : (
                                        <Link
                                            href={crumb.url}
                                            className="hover:text-zinc-900 dark:hover:text-zinc-100"
                                        >
                                            {crumb.label}
                                        </Link>
                                    )}
                                </span>
                            );
                        })}
                    </nav>
                )}

                <header>
                    <h1 className="text-3xl leading-[1.25] font-semibold tracking-tight text-zinc-950 sm:text-[34px] dark:text-white">
                        {article.title_bn}
                    </h1>
                    <p className="mt-3 text-[16px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {article.summary_bn}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-zinc-200/80 pb-6 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                        {article.frameworkVersion && (
                            <>
                                <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                                    <span
                                        className="inline-block size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
                                        aria-hidden="true"
                                    />
                                    <span>
                                        {article.category_label ??
                                            article.category}{' '}
                                        v{article.frameworkVersion} ভেরিফায়েড
                                    </span>
                                </span>
                                <span aria-hidden="true">·</span>
                            </>
                        )}
                        <span>{article.difficulty_bn}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                            {toBanglaDigits(article.readTimeMin)} মিনিট পড়া
                        </span>
                    </div>
                </header>

                <div className="mt-8">
                    <ArticleContent html={article.html} />
                </div>

                {relatedGuide && (
                    <section className="mt-10 rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                            সম্পর্কিত পূর্ণাঙ্গ গাইড
                        </p>
                        <Link
                            href={relatedGuide.url}
                            className="mt-2 inline-flex items-center gap-2 text-base font-semibold text-primary hover:underline"
                        >
                            <BookOpen className="size-4" />
                            <span>{relatedGuide.title_bn}</span>
                        </Link>
                    </section>
                )}

                {article.sources.length > 0 && (
                    <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <h2 className="text-sm font-semibold text-foreground">
                            তথ্যসূত্র
                        </h2>
                        <ul className="mt-3 space-y-2 text-sm">
                            {article.sources.map((source) => (
                                <li
                                    key={source.url}
                                    className="flex flex-wrap items-center justify-between gap-2"
                                >
                                    <a
                                        href={source.url}
                                        rel="noopener"
                                        className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                                    >
                                        <span>{source.label}</span>
                                        <ExternalLink className="size-3.5" />
                                    </a>
                                    {source.kind && (
                                        <span className="rounded border border-border bg-secondary px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                                            {source.kind}
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <div className="mt-8">
                    <Link
                        href="/tips"
                        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-primary hover:underline"
                    >
                        <ArrowLeft className="size-4" />
                        <span>সব Quick Tips-এ ফিরে যাও</span>
                    </Link>
                </div>
            </main>
        </>
    );
}
