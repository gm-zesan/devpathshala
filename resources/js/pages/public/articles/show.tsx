import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, ExternalLink, Lock } from 'lucide-react';
import { ArticleContent } from '@/components/kb/article-content';
import { CurriculumSidebar } from '@/components/kb/curriculum-sidebar';
import { SeoHead } from '@/components/kb/seo-head';
import { TableOfContents } from '@/components/kb/table-of-contents';
import { toBanglaDigits } from '@/components/kb/track-accent';
import type {
    ArticleSourceItem,
    BreadcrumbItem,
    SeoProps,
    SharedKbProps,
    TocItem,
} from '@/types/kb';

export type ArticleDetail = {
    slug: string;
    track: string;
    track_bn: string;
    content_type: string;
    content_type_bn: string;
    category: string;
    title_bn: string;
    title_en: string;
    summary_bn: string;
    html: string;
    toc: TocItem[];
    sources: ArticleSourceItem[];
    tags: string[];
    frameworkVersion: string | null;
    difficulty: string;
    difficulty_bn: string;
    status: string;
    verifiedAt: string | null;
    updatedAt: string | null;
    readTimeMin: number;
    url: string;
};

type PrerequisiteItem = {
    slug: string;
    title_bn: string;
    status: 'verified' | 'planned';
    url: string | null;
};

type AdjacentLink = {
    title_bn: string;
    url: string;
} | null;

type RelatedTipItem = {
    slug: string;
    title_bn: string;
    summary_bn: string;
    difficulty_bn: string;
    read_time_min: number;
    url: string;
};

export default function ArticleShow({
    article,
    breadcrumbs = [],
    prerequisites = [],
    adjacent = { prev: null, next: null },
    relatedTips = [],
    seo,
}: {
    article: ArticleDetail;
    breadcrumbs?: BreadcrumbItem[];
    prerequisites?: PrerequisiteItem[];
    adjacent?: { prev: AdjacentLink; next: AdjacentLink };
    relatedTips?: RelatedTipItem[];
    seo?: SeoProps;
}) {
    const { props } = usePage<SharedKbProps>();
    const currentTrack = props.navigation?.find(
        (t) => t.slug === article.track,
    );

    return (
        <>
            <SeoHead seo={seo} />

            <div className="mx-auto flex w-full max-w-[1440px] flex-col lg:flex-row">
                <CurriculumSidebar
                    track={currentTrack}
                    currentSlug={article.slug}
                />

                <main className="min-w-0 flex-1 px-6 sm:px-10 lg:px-16 xl:px-20">
                    <div className="mx-auto max-w-[700px] py-8 lg:py-10">
                        {/* Minimal Breadcrumbs */}
                        {breadcrumbs.length > 0 && (
                            <nav
                                aria-label="ব্রেডক্রাম্ব"
                                className="mb-3 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400"
                            >
                                {breadcrumbs.map((crumb, idx) => {
                                    const isLast =
                                        idx === breadcrumbs.length - 1;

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

                        {/* Clean, Airy Article Header */}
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
                                                {article.track_bn} v
                                                {article.frameworkVersion}{' '}
                                                ভেরিফায়েড
                                            </span>
                                        </span>
                                        <span aria-hidden="true">·</span>
                                    </>
                                )}
                                <span>{article.difficulty_bn}</span>
                                <span aria-hidden="true">·</span>
                                <span>
                                    {toBanglaDigits(article.readTimeMin)} মিনিট
                                    পড়া
                                </span>
                                {article.verifiedAt && (
                                    <>
                                        <span aria-hidden="true">·</span>
                                        <span>
                                            যাচাই{' '}
                                            {toBanglaDigits(article.verifiedAt)}
                                        </span>
                                    </>
                                )}
                            </div>
                        </header>

                        {/* Prerequisites */}
                        {prerequisites.length > 0 && (
                            <section className="my-6 rounded-xl border border-zinc-200 bg-white p-4 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                                <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                    পূর্বশর্ত লেসন
                                </h2>
                                <ul className="mt-2.5 flex flex-wrap gap-2">
                                    {prerequisites.map((prereq) =>
                                        prereq.status === 'verified' &&
                                        prereq.url ? (
                                            <li key={prereq.slug}>
                                                <Link
                                                    href={prereq.url}
                                                    className="inline-flex items-center rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-300 hover:text-primary dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-700"
                                                >
                                                    {prereq.title_bn}
                                                </Link>
                                            </li>
                                        ) : (
                                            <li key={prereq.slug}>
                                                <span
                                                    aria-disabled="true"
                                                    className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-500"
                                                >
                                                    <Lock className="size-3" />
                                                    {prereq.title_bn} (শীঘ্রই
                                                    আসছে)
                                                </span>
                                            </li>
                                        ),
                                    )}
                                </ul>
                            </section>
                        )}

                        {/* Mobile TOC */}
                        <div className="mt-6 xl:hidden">
                            <TableOfContents toc={article.toc} />
                        </div>

                        {/* Article body */}
                        <div className="mt-8">
                            <ArticleContent html={article.html} />
                        </div>

                        {/* Sources */}
                        {article.sources.length > 0 && (
                            <section className="mt-12 rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                                <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
                                    তথ্যসূত্র ও যাচাইকৃত ডকুমেন্টেশন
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
                                                <span className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                                                    {source.kind}
                                                </span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}

                        {/* Related Quick Tips */}
                        {relatedTips.length > 0 && (
                            <section className="mt-10">
                                <div className="mb-3 flex items-center justify-between">
                                    <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
                                        এই বিষয়ে সম্পর্কিত Quick Tips
                                    </h2>
                                    <Link
                                        href={`/tips?category=${encodeURIComponent(article.category)}`}
                                        className="text-xs font-semibold text-primary hover:underline"
                                    >
                                        সব দেখো →
                                    </Link>
                                </div>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    {relatedTips.map((tip) => (
                                        <Link
                                            key={tip.slug}
                                            href={tip.url}
                                            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-none transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                                        >
                                            <p className="text-sm font-semibold text-zinc-900 hover:text-primary dark:text-zinc-100">
                                                {tip.title_bn}
                                            </p>
                                            <p className="mt-1 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                                                {tip.summary_bn}
                                            </p>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Prev / Next navigation */}
                        {(adjacent.prev || adjacent.next) && (
                            <nav
                                aria-label="পূর্ববর্তী ও পরবর্তী লেসন"
                                className="mt-10 grid gap-4 border-t border-zinc-200/80 pt-6 sm:grid-cols-2 dark:border-zinc-800"
                            >
                                <div>
                                    {adjacent.prev && (
                                        <Link
                                            href={adjacent.prev.url}
                                            className="group flex h-full flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                                        >
                                            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                                                <ArrowLeft className="size-3.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:-translate-x-0.5" />
                                                পূর্ববর্তী লেসন
                                            </span>
                                            <span className="mt-2 text-sm font-semibold text-zinc-900 transition-colors group-hover:text-teal-700 dark:text-zinc-100 dark:group-hover:text-teal-400">
                                                {adjacent.prev.title_bn}
                                            </span>
                                        </Link>
                                    )}
                                </div>
                                <div>
                                    {adjacent.next && (
                                        <Link
                                            href={adjacent.next.url}
                                            className="group flex h-full flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 text-right shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                                        >
                                            <span className="inline-flex items-center justify-end gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                                                পরবর্তী লেসন
                                                <ArrowRight className="size-3.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5" />
                                            </span>
                                            <span className="mt-2 text-sm font-semibold text-zinc-900 transition-colors group-hover:text-teal-700 dark:text-zinc-100 dark:group-hover:text-teal-400">
                                                {adjacent.next.title_bn}
                                            </span>
                                        </Link>
                                    )}
                                </div>
                            </nav>
                        )}
                    </div>
                </main>

                <TableOfContents toc={article.toc} />
            </div>
        </>
    );
}
