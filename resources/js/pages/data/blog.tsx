import { Link, usePage } from '@inertiajs/react';
import { Clock, ExternalLink, LayoutGrid, List, Rss } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { formatDhakaDateTime } from '@/components/data/LastUpdatedBadge';
import { Container } from '@/components/kb/container';
import { SeoHead } from '@/components/kb/seo-head';
import {
    DURATION,
    EASE_ENTER,
    SlidingIndicator,
    StaggerGroup,
    StaggerItem,
    useSafeReducedMotion,
} from '@/components/motion';
import { useLocale } from '@/hooks/use-locale';
import type { BlogPageProps } from '@/types/data';

export default function BlogPage({
    locale,
    seo,
    items,
    pagination,
}: BlogPageProps) {
    const isEn = locale === 'en';
    const { localeUrl } = useLocale();
    const { url } = usePage();
    const reducedMotion = useSafeReducedMotion();
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const viewKey = `${viewMode}-${url}`;
    const initialViewKeyRef = useRef(viewKey);
    const [hasViewChanged, setHasViewChanged] = useState(false);

    useEffect(() => {
        if (viewKey !== initialViewKeyRef.current) {
            setHasViewChanged(true);
        }
    }, [viewKey]);

    const pageNumbers = Array.from(
        { length: pagination.lastPage },
        (_, idx) => idx + 1,
    );

    const pageHref = (page: number) => {
        const base = localeUrl('/blog');
        return page === 1 ? base : `${base}?page=${page}`;
    };

    return (
        <>
            <SeoHead seo={seo} />
            <Container className="py-10 sm:py-12">
                <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800">
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
                            {isEn ? 'Blog' : 'ব্লগ'}
                        </h1>
                        <p className="max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                            {isEn
                                ? 'Original Laravel Rust and Laravel Go articles, cross-posted writing, and official ecosystem news.'
                                : 'Laravel Rust ও Laravel Go নিয়ে নিজস্ব নিবন্ধ, অন্য প্ল্যাটফর্মে প্রকাশিত লেখা এবং অফিশিয়াল খবর।'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <div
                            role="group"
                            aria-label={isEn ? 'View mode' : 'ভিউ পরিবর্তন'}
                            className="inline-flex rounded-lg border border-zinc-200 p-0.5 dark:border-zinc-800"
                        >
                            <button
                                type="button"
                                onClick={() => setViewMode('grid')}
                                aria-pressed={viewMode === 'grid'}
                                aria-label={isEn ? 'Grid view' : 'গ্রিড ভিউ'}
                                className={`relative isolate inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
                                    viewMode === 'grid'
                                        ? 'text-white dark:text-zinc-950'
                                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                }`}
                            >
                                {viewMode === 'grid' && (
                                    <SlidingIndicator layoutId="blog-view-mode" />
                                )}
                                <LayoutGrid className="relative z-10 size-3.5" />
                                <span className="relative z-10 hidden sm:inline">
                                    {isEn ? 'Grid' : 'গ্রিড'}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('list')}
                                aria-pressed={viewMode === 'list'}
                                aria-label={isEn ? 'List view' : 'লিস্ট ভিউ'}
                                className={`relative isolate inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
                                    viewMode === 'list'
                                        ? 'text-white dark:text-zinc-950'
                                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                }`}
                            >
                                {viewMode === 'list' && (
                                    <SlidingIndicator layoutId="blog-view-mode" />
                                )}
                                <List className="relative z-10 size-3.5" />
                                <span className="relative z-10 hidden sm:inline">
                                    {isEn ? 'List' : 'লিস্ট'}
                                </span>
                            </button>
                        </div>

                        <a
                            href={localeUrl('/blog/rss.xml')}
                            title={
                                isEn
                                    ? 'Subscribe via RSS feed reader'
                                    : 'RSS ফিড রিডারে সাবস্ক্রাইব করো'
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 font-mono text-xs text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
                        >
                            <Rss className="size-3.5" />
                            <span>RSS</span>
                        </a>
                    </div>
                </header>

                {items.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200 p-8 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                        {isEn
                            ? 'No posts published yet. Coming soon.'
                            : 'এখনো কোনো লেখা প্রকাশ হয়নি। শীঘ্রই আসছে।'}
                    </div>
                ) : (
                    <motion.div
                        key={hasViewChanged ? viewKey : 'initial-blog-view'}
                        initial={
                            hasViewChanged && !reducedMotion
                                ? { opacity: 0, y: 12 }
                                : { opacity: 1, y: 0 }
                        }
                        animate={{
                            opacity: 1,
                            y: 0,
                            transition: reducedMotion
                                ? { duration: 0 }
                                : {
                                      duration: DURATION.listChange,
                                      ease: EASE_ENTER,
                                  },
                        }}
                    >
                        {viewMode === 'grid' ? (
                            <StaggerGroup className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                                {items.map((item, idx) => {
                                    const isPost = item.entryType === 'post';
                                    const badgeLabel = isPost
                                        ? isEn
                                            ? 'Article'
                                            : 'নিবন্ধ'
                                        : item.kind;

                                    return (
                                        <StaggerItem
                                            as="article"
                                            key={`${item.entryType}-${item.slug}`}
                                            index={hasViewChanged ? 0 : idx}
                                            className="group flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-200 bg-white transition-[border-color,background-color] duration-150 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-600 dark:hover:bg-zinc-900"
                                        >
                                            <div>
                                                {item.coverUrl && (
                                                    <div className="overflow-hidden border-b border-zinc-200 dark:border-zinc-800">
                                                        <img
                                                            src={item.coverUrl}
                                                            alt={item.title}
                                                            loading="lazy"
                                                            className="h-44 w-full object-cover transition-transform duration-[250ms] group-hover:scale-[1.02]"
                                                        />
                                                    </div>
                                                )}

                                                <div className="p-5">
                                                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-zinc-500">
                                                        <span className="rounded border border-zinc-300 px-2 py-0.5 uppercase dark:border-zinc-700">
                                                            {badgeLabel}
                                                        </span>
                                                        <span>
                                                            {item.sourceName}
                                                        </span>
                                                        {isPost &&
                                                            item.readingTimeMin !==
                                                                null && (
                                                                <span className="inline-flex items-center gap-1">
                                                                    ·
                                                                    <Clock className="size-3" />
                                                                    {
                                                                        item.readingTimeMin
                                                                    }{' '}
                                                                    min
                                                                </span>
                                                            )}
                                                    </div>

                                                    <h2 className="mt-3 text-base leading-snug font-semibold text-zinc-950 dark:text-white">
                                                        {isPost ? (
                                                            <Link
                                                                href={item.url}
                                                                className="hover:underline"
                                                            >
                                                                {item.title}
                                                            </Link>
                                                        ) : (
                                                            <a
                                                                href={item.url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-start gap-1.5 hover:underline"
                                                            >
                                                                <span>
                                                                    {item.title}
                                                                </span>
                                                                <ExternalLink className="mt-0.5 size-3.5 shrink-0 text-zinc-400" />
                                                            </a>
                                                        )}
                                                    </h2>

                                                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                                                        {item.summary}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="border-t border-zinc-100 px-5 py-3 font-mono text-[11px] text-zinc-500 dark:border-zinc-900">
                                                {formatDhakaDateTime(
                                                    item.publishedAt,
                                                    locale,
                                                )}
                                            </div>
                                        </StaggerItem>
                                    );
                                })}
                            </StaggerGroup>
                        ) : (
                            <StaggerGroup className="space-y-4">
                                {items.map((item, idx) => {
                                    const isPost = item.entryType === 'post';
                                    const badgeLabel = isPost
                                        ? isEn
                                            ? 'Article'
                                            : 'নিবন্ধ'
                                        : item.kind;

                                    return (
                                        <StaggerItem
                                            as="article"
                                            key={`${item.entryType}-${item.slug}`}
                                            index={hasViewChanged ? 0 : idx}
                                            className="group flex flex-col justify-between gap-4 rounded-xl border border-zinc-200 p-5 transition-[border-color,background-color] duration-150 hover:border-zinc-400 hover:bg-zinc-50 sm:flex-row dark:border-zinc-800 dark:hover:border-zinc-600 dark:hover:bg-zinc-900"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-500">
                                                    <span className="rounded border border-zinc-300 px-2 py-0.5 uppercase dark:border-zinc-700">
                                                        {badgeLabel}
                                                    </span>
                                                    <span>
                                                        {item.sourceName}
                                                    </span>
                                                    <span>·</span>
                                                    <span>
                                                        {formatDhakaDateTime(
                                                            item.publishedAt,
                                                            locale,
                                                        )}
                                                    </span>
                                                    {isPost &&
                                                        item.readingTimeMin !==
                                                            null && (
                                                            <>
                                                                <span>·</span>
                                                                <span className="inline-flex items-center gap-1">
                                                                    <Clock className="size-3" />
                                                                    {
                                                                        item.readingTimeMin
                                                                    }{' '}
                                                                    min
                                                                </span>
                                                            </>
                                                        )}
                                                </div>

                                                <h2 className="mt-2 text-lg font-semibold text-zinc-950 dark:text-white">
                                                    {isPost ? (
                                                        <Link
                                                            href={item.url}
                                                            className="hover:underline"
                                                        >
                                                            {item.title}
                                                        </Link>
                                                    ) : (
                                                        <a
                                                            href={item.url}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center gap-1.5 hover:underline"
                                                        >
                                                            <span>
                                                                {item.title}
                                                            </span>
                                                            <ExternalLink className="size-4 shrink-0 text-zinc-400" />
                                                        </a>
                                                    )}
                                                </h2>

                                                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                                                    {item.summary}
                                                </p>
                                            </div>

                                            {item.coverUrl && (
                                                <div className="shrink-0 overflow-hidden rounded-lg border border-zinc-200 sm:w-44 dark:border-zinc-800">
                                                    <img
                                                        src={item.coverUrl}
                                                        alt={item.title}
                                                        loading="lazy"
                                                        className="h-28 w-full object-cover transition-transform duration-[250ms] group-hover:scale-[1.02]"
                                                    />
                                                </div>
                                            )}
                                        </StaggerItem>
                                    );
                                })}
                            </StaggerGroup>
                        )}
                    </motion.div>
                )}

                {pagination.lastPage > 1 && (
                    <nav
                        aria-label={isEn ? 'Pagination' : 'পৃষ্ঠা নেভিগেশন'}
                        className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-6 font-mono text-xs dark:border-zinc-800"
                    >
                        <span className="text-zinc-500">
                            {isEn
                                ? `Page ${pagination.currentPage} of ${pagination.lastPage} (${pagination.total} items)`
                                : `পৃষ্ঠা ${pagination.currentPage} / ${pagination.lastPage} (মোট ${pagination.total}টি)`}
                        </span>

                        <div className="flex flex-wrap items-center gap-1.5">
                            {pagination.prevUrl && (
                                <Link
                                    href={pagination.prevUrl}
                                    className="rounded-md border border-zinc-200 px-3 py-1.5 hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
                                >
                                    {isEn ? 'Previous' : 'পূর্ববর্তী'}
                                </Link>
                            )}

                            {pageNumbers.map((num) => (
                                <Link
                                    key={num}
                                    href={pageHref(num)}
                                    aria-current={
                                        num === pagination.currentPage
                                            ? 'page'
                                            : undefined
                                    }
                                    className={`rounded-md border px-3 py-1.5 ${
                                        num === pagination.currentPage
                                            ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                                            : 'border-zinc-200 hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900'
                                    }`}
                                >
                                    {num}
                                </Link>
                            ))}

                            {pagination.nextUrl && (
                                <Link
                                    href={pagination.nextUrl}
                                    className="rounded-md border border-zinc-200 px-3 py-1.5 hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
                                >
                                    {isEn ? 'Next' : 'পরবর্তী'}
                                </Link>
                            )}
                        </div>
                    </nav>
                )}
            </Container>
        </>
    );
}
