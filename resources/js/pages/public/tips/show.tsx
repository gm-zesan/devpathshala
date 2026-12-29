import { Link } from '@inertiajs/react';
import { ArrowLeft, BookOpen, Check, ExternalLink, Info } from 'lucide-react';
import { ArticleContent } from '@/components/kb/article-content';
import { Container } from '@/components/kb/container';
import { SeoHead } from '@/components/kb/seo-head';
import { TableOfContents } from '@/components/kb/table-of-contents';
import { useLocale } from '@/hooks/use-locale';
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
    relatedGuide?: { title?: string; title_bn: string; url: string } | null;
    breadcrumbs?: BreadcrumbItem[];
    seo?: SeoProps;
}) {
    const { t, formatNumber, localeUrl } = useLocale();
    const displayTitle = article.title ?? article.title_bn;
    const difficultyLabel = article.difficulty_label ?? article.difficulty_bn;

    return (
        <>
            <SeoHead seo={seo} />

            <Container className="py-16">
                <div className="grid grid-cols-12 gap-x-6 lg:gap-x-8">
                    <main className="col-span-12 min-w-0 lg:col-span-9 xl:col-span-8">
                        <div className="max-w-[700px]">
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
                                                    {article.category_label ??
                                                        article.category}{' '}
                                                    v{article.frameworkVersion}{' '}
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
                                </div>
                            </header>

                            <div className="mt-6 xl:hidden">
                                <TableOfContents
                                    toc={article.toc}
                                    variant="mobile"
                                />
                            </div>

                            <div className="mt-8">
                                <ArticleContent
                                    html={article.html}
                                    contentLang={article.locale ?? 'bn'}
                                />
                            </div>

                            {relatedGuide && (
                                <section className="mt-10 rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                                    <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                                        {t('tips.related_guide')}
                                    </p>
                                    <Link
                                        href={relatedGuide.url}
                                        className="mt-2 inline-flex items-center gap-2 text-base font-semibold text-primary hover:underline"
                                    >
                                        <BookOpen className="size-4" />
                                        <span>
                                            {relatedGuide.title ??
                                                relatedGuide.title_bn}
                                        </span>
                                    </Link>
                                </section>
                            )}

                            {article.sources.length > 0 && (
                                <section className="mt-8 rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                                    <h2 className="text-sm font-semibold text-foreground">
                                        {t('tips.sources_heading')}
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
                                    href={localeUrl('/tips')}
                                    className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-primary hover:underline"
                                >
                                    <ArrowLeft className="size-4" />
                                    <span>{t('tips.back_to_all')}</span>
                                </Link>
                            </div>
                        </div>
                    </main>

                    <div className="hidden xl:col-span-3 xl:col-start-10 xl:block">
                        <TableOfContents toc={article.toc} variant="desktop" />
                    </div>
                </div>
            </Container>
        </>
    );
}
