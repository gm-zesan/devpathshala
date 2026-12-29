import { Link, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowRight,
    Check,
    ExternalLink,
    Info,
    Lock,
} from 'lucide-react';
import { ArticleContent } from '@/components/kb/article-content';
import { Container } from '@/components/kb/container';
import { CurriculumSidebar } from '@/components/kb/curriculum-sidebar';
import { SeoHead } from '@/components/kb/seo-head';
import { TableOfContents } from '@/components/kb/table-of-contents';
import { useLocale } from '@/hooks/use-locale';
import type {
    ArticleSourceItem,
    BreadcrumbItem,
    SeoProps,
    SharedKbProps,
    TocItem,
} from '@/types/kb';

export type ArticleDetail = {
    slug: string;
    locale?: 'bn' | 'en';
    isFallbackLocale?: boolean;
    track: string;
    track_bn: string;
    track_label?: string;
    content_type: string;
    content_type_bn: string;
    content_type_label?: string;
    category: string;
    title?: string;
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
    difficulty_label?: string;
    status: string;
    verifiedAt: string | null;
    updatedAt: string | null;
    readTimeMin: number;
    url: string;
};

type PrerequisiteItem = {
    slug: string;
    title?: string;
    title_bn: string;
    status: 'verified' | 'planned';
    url: string | null;
};

type AdjacentLink = {
    title?: string;
    title_bn: string;
    url: string;
} | null;

type RelatedTipItem = {
    slug: string;
    title?: string;
    title_bn: string;
    summary_bn: string;
    difficulty_bn: string;
    difficulty_label?: string;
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
    const { t, formatNumber, formatDate, localeUrl } = useLocale();
    const currentTrack = props.navigation?.find(
        (tr) => tr.slug === article.track,
    );

    const displayTitle = article.title ?? article.title_bn;
    const trackLabel = article.track_label ?? article.track_bn;
    const difficultyLabel = article.difficulty_label ?? article.difficulty_bn;

    return (
        <>
            <SeoHead seo={seo} />

            <Container>
                <div className="grid grid-cols-12 gap-x-6 lg:gap-x-8">
                    <CurriculumSidebar
                        track={currentTrack}
                        currentSlug={article.slug}
                    />

                    <main className="col-span-12 min-w-0 py-10 lg:col-span-9 xl:col-span-6">
                        <div className="max-w-[700px]">
                            {/* Minimal Breadcrumbs */}
                            {breadcrumbs.length > 0 && (
                                <nav
                                    aria-label={t('article.breadcrumbs_aria')}
                                    className="mb-3 flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400"
                                >
                                    {breadcrumbs.map((crumb, idx) => {
                                        const isLast =
                                            idx === breadcrumbs.length - 1;

                                        return (
                                            <span
                                                key={`${crumb.url}-${idx}`}
                                                className="flex min-w-0 max-w-full items-center gap-1.5"
                                            >
                                                {idx > 0 && (
                                                    <span className="shrink-0">
                                                        /
                                                    </span>
                                                )}
                                                {isLast ? (
                                                    <span className="min-w-0 truncate font-medium text-zinc-900 dark:text-zinc-100">
                                                        {crumb.label}
                                                    </span>
                                                ) : (
                                                    <Link
                                                        href={crumb.url}
                                                        className="shrink-0 hover:text-zinc-900 dark:hover:text-zinc-100"
                                                    >
                                                        {crumb.label}
                                                    </Link>
                                                )}
                                            </span>
                                        );
                                    })}
                                </nav>
                            )}

                            {/* Quiet Bangla-only fallback notice on /en when not yet translated */}
                            {article.isFallbackLocale && (
                                <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50/70 px-4 py-2.5 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
                                    <span className="inline-flex items-center gap-2">
                                        <Info className="size-3.5 shrink-0 text-zinc-500" />
                                        <span>{t('article.fallback_notice')}</span>
                                    </span>
                                    <Link
                                        href={localeUrl(article.url, 'bn')}
                                        className="font-medium text-primary hover:underline"
                                    >
                                        {t('article.read_in_bangla')}
                                    </Link>
                                </div>
                            )}

                            {/* Clean, Airy Article Header */}
                            <header lang={article.locale ?? 'bn'}>
                                <h1 className="font-sans text-3xl leading-[1.2] font-semibold tracking-[-0.03em] text-zinc-950 sm:text-[40px] dark:text-white">
                                    {displayTitle}
                                </h1>

                                <p className="mt-3 text-[16px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                                    {article.summary_bn}
                                </p>

                                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-zinc-200/80 pb-6 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                                    {article.frameworkVersion && (
                                        <>
                                            <span className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300">
                                                <Check
                                                    className="size-3.5 text-zinc-950 dark:text-white"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    {trackLabel} v
                                                    {article.frameworkVersion}{' '}
                                                    {t('article.verified_tag')}
                                                </span>
                                            </span>
                                            <span aria-hidden="true">·</span>
                                        </>
                                    )}
                                    <span>{difficultyLabel}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                        {t('article.min_read', {
                                            minutes: formatNumber(
                                                article.readTimeMin,
                                            ),
                                        })}
                                    </span>
                                    {article.verifiedAt && (
                                        <>
                                            <span aria-hidden="true">·</span>
                                            <span>
                                                {t('article.verified_at', {
                                                    date: formatDate(
                                                        article.verifiedAt,
                                                    ),
                                                })}
                                            </span>
                                        </>
                                    )}
                                </div>
                            </header>

                            {/* Prerequisites */}
                            {prerequisites.length > 0 && (
                                <section className="my-6 rounded-xl border border-zinc-200 bg-white p-4 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                                    <h2 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                                        {t('article.prerequisites')}
                                    </h2>
                                    <ul className="mt-2.5 flex flex-wrap gap-2">
                                        {prerequisites.map((prereq) => {
                                            const pTitle =
                                                prereq.title ?? prereq.title_bn;

                                            return prereq.status ===
                                                'verified' && prereq.url ? (
                                                <li key={prereq.slug}>
                                                    <Link
                                                        href={prereq.url}
                                                        className="inline-flex items-center rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-300 hover:text-primary dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 dark:hover:border-zinc-700"
                                                    >
                                                        {pTitle}
                                                    </Link>
                                                </li>
                                            ) : (
                                                <li key={prereq.slug}>
                                                    <span
                                                        aria-disabled="true"
                                                        className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs text-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-500"
                                                    >
                                                        <Lock className="size-3" />
                                                        {pTitle} (
                                                        {t(
                                                            'lesson.coming_soon',
                                                        )}
                                                        )
                                                    </span>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </section>
                            )}

                            {/* Mobile TOC */}
                            <div className="mt-6 xl:hidden">
                                <TableOfContents
                                    toc={article.toc}
                                    variant="mobile"
                                />
                            </div>

                            {/* Article body */}
                            <div className="mt-8">
                                <ArticleContent
                                    html={article.html}
                                    contentLang={article.locale ?? 'bn'}
                                />
                            </div>

                            {/* Sources */}
                            {article.sources.length > 0 && (
                                <section className="mt-12 rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                                    <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
                                        {t('article.sources_heading')}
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
                                            {t('article.related_tips')}
                                        </h2>
                                        <Link
                                            href={`${localeUrl('/tips')}?category=${encodeURIComponent(article.category)}`}
                                            className="text-xs font-medium text-primary hover:underline"
                                        >
                                            {t('article.view_all')} →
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
                                                    {tip.title ?? tip.title_bn}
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
                                    aria-label={t('article.prev_next_aria')}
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
                                                    {t('article.prev')}
                                                </span>
                                                <span className="mt-2 text-sm font-semibold text-zinc-900 transition-colors group-hover:text-zinc-950 dark:text-zinc-100 dark:group-hover:text-white">
                                                    {adjacent.prev.title ??
                                                        adjacent.prev.title_bn}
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
                                                    {t('article.next')}
                                                    <ArrowRight className="size-3.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5" />
                                                </span>
                                                <span className="mt-2 text-sm font-semibold text-zinc-900 transition-colors group-hover:text-zinc-950 dark:text-zinc-100 dark:group-hover:text-white">
                                                    {adjacent.next.title ??
                                                        adjacent.next.title_bn}
                                                </span>
                                            </Link>
                                        )}
                                    </div>
                                </nav>
                            )}
                        </div>
                    </main>

                    <TableOfContents toc={article.toc} variant="desktop" />
                </div>
            </Container>
        </>
    );
}
