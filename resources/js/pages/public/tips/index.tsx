import { Link, router } from '@inertiajs/react';
import { Clock, Lock, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Container } from '@/components/kb/container';
import { SeoHead } from '@/components/kb/seo-head';
import { useLocale } from '@/hooks/use-locale';
import type { SeoProps } from '@/types/kb';

type TipCardItem = {
    slug: string;
    locale?: 'bn' | 'en';
    is_fallback?: boolean;
    category: string;
    category_label: string;
    difficulty: string;
    difficulty_bn: string;
    difficulty_label?: string;
    title?: string;
    title_bn: string;
    title_en: string;
    summary_bn: string;
    framework_version: string | null;
    read_time_min: number;
    tags: string[];
    url: string;
};

type CategoryOption = {
    key: string;
    label: string;
    count: number;
};

type DifficultyOption = {
    value: string;
    label?: string;
    label_bn: string;
};

type TagOption = {
    slug: string;
    name: string;
};

type PlannedGroup = {
    group_key: string;
    title_bn: string;
    planned_count: number;
};

export default function TipsIndex({
    tips = [],
    totalVerifiedCount = 0,
    categories = [],
    difficulties = [],
    tags = [],
    plannedGroups = [],
    filters = { category: '', difficulty: '', tag: '', q: '' },
    seo,
}: {
    tips?: TipCardItem[];
    totalVerifiedCount?: number;
    categories?: CategoryOption[];
    difficulties?: DifficultyOption[];
    tags?: TagOption[];
    plannedGroups?: PlannedGroup[];
    filters?: {
        category: string;
        difficulty: string;
        tag: string;
        q: string;
    };
    seo?: SeoProps;
}) {
    const { locale, t, formatNumber, localeUrl } = useLocale();
    const isEn = locale === 'en';
    const [searchText, setSearchText] = useState(filters.q);
    const [currentPage, setCurrentPage] = useState(1);
    const tipsBaseUrl = localeUrl('/tips');

    const perPage = 21;
    const totalPages = Math.max(1, Math.ceil(tips.length / perPage));
    const safePage = Math.min(currentPage, totalPages);
    const paginatedTips = tips.slice(
        (safePage - 1) * perPage,
        safePage * perPage,
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [filters.category, filters.difficulty, filters.tag, filters.q, tips.length]);

    const applyFilters = (next: Partial<typeof filters>) => {
        const merged = { ...filters, ...next };
        const clean: Record<string, string> = {};
        if (merged.category) {
            clean.category = merged.category;
        }
        if (merged.difficulty) {
            clean.difficulty = merged.difficulty;
        }
        if (merged.tag) {
            clean.tag = merged.tag;
        }
        if (merged.q) {
            clean.q = merged.q;
        }

        router.get(tipsBaseUrl, clean, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const hasActiveFilters = Boolean(
        filters.category || filters.difficulty || filters.tag || filters.q,
    );

    return (
        <>
            <SeoHead seo={seo} />

            <main>
                <Container className="py-16 lg:py-24">
                    <header className="max-w-3xl border-b border-border pb-6">
                        <p className="font-mono text-xs text-primary">
                            {t('tips.verified_count', {
                                count: formatNumber(totalVerifiedCount),
                            })}
                        </p>
                        <h1 className="mt-2 font-sans text-[36px] leading-[1.2] font-semibold tracking-[-0.03em] text-foreground sm:text-[40px]">
                            {t('tips.hub_title')}
                        </h1>
                        <p className="mt-3 text-base leading-[1.75] text-muted-foreground">
                            {t('tips.hub_subtitle')}
                        </p>
                    </header>

                    {/* Filters */}
                    <section
                        aria-label={t('tips.filter_aria')}
                        className="mt-8 space-y-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-none sm:p-5 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyFilters({ q: searchText.trim() });
                                }}
                                className="relative flex-1"
                            >
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    type="search"
                                    value={searchText}
                                    onChange={(e) =>
                                        setSearchText(e.target.value)
                                    }
                                    placeholder={t('tips.search_placeholder')}
                                    className="min-h-[44px] w-full rounded-md border border-input bg-background py-2 pr-24 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                                />
                                <button
                                    type="submit"
                                    className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-primary hover:text-primary-foreground"
                                >
                                    {t('search.button')}
                                </button>
                            </form>

                            <select
                                aria-label={t('tips.difficulty_aria')}
                                value={filters.difficulty}
                                onChange={(e) =>
                                    applyFilters({ difficulty: e.target.value })
                                }
                                className="min-h-[44px] rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                            >
                                <option value="">
                                    {t('tips.all_difficulties')}
                                </option>
                                {difficulties.map((d) => (
                                    <option key={d.value} value={d.value}>
                                        {d.label ?? d.label_bn}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label={t('tips.tag_aria')}
                                value={filters.tag}
                                onChange={(e) =>
                                    applyFilters({ tag: e.target.value })
                                }
                                className="min-h-[44px] rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                            >
                                <option value="">{t('tips.all_tags')}</option>
                                {tags.map((tag) => (
                                    <option key={tag.slug} value={tag.slug}>
                                        #{tag.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Category chips */}
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => applyFilters({ category: '' })}
                                className={`min-h-[36px] rounded-md border px-3 py-1 text-xs font-semibold transition-colors ${
                                    filters.category === ''
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-background text-foreground hover:border-primary'
                                }`}
                            >
                                {t('tips.all_categories', {
                                    count: formatNumber(totalVerifiedCount),
                                })}
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.key}
                                    type="button"
                                    onClick={() =>
                                        applyFilters({
                                            category:
                                                filters.category === cat.key
                                                    ? ''
                                                    : cat.key,
                                        })
                                    }
                                    className={`min-h-[36px] rounded-md border px-3 py-1 text-xs font-semibold transition-colors ${
                                        filters.category === cat.key
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-background text-foreground hover:border-primary'
                                    }`}
                                >
                                    {cat.label} ({formatNumber(cat.count)})
                                </button>
                            ))}

                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchText('');
                                        router.get(
                                            tipsBaseUrl,
                                            {},
                                            { replace: true },
                                        );
                                    }}
                                    className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                                >
                                    <X className="size-3.5" />
                                    {t('tips.clear_filters')}
                                </button>
                            )}
                        </div>
                    </section>

                    {/* Results grid */}
                    <section className="mt-8">
                        {tips.length === 0 ? (
                            <div className="rounded-xl border border-zinc-200 bg-white p-8 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                                <p className="text-base font-medium text-foreground">
                                    {t('tips.empty')}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchText('');
                                        router.get(tipsBaseUrl);
                                    }}
                                    className="mt-4 inline-flex min-h-[40px] items-center rounded-md border border-border px-4 py-2 text-sm font-semibold text-primary hover:border-primary"
                                >
                                    {t('tips.show_all')}
                                </button>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-12 gap-4 lg:gap-6">
                                    {paginatedTips.map((tip) => (
                                    <Link
                                        key={tip.slug}
                                        href={tip.url}
                                        className="group col-span-12 flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-zinc-300 sm:col-span-6 lg:col-span-4 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                                <span className="rounded border border-border bg-secondary px-2 py-0.5 font-mono font-medium text-foreground">
                                                    {tip.category_label}
                                                </span>
                                                <div className="flex items-center gap-2">
                                                    {tip.is_fallback && (
                                                        <span className="font-mono text-[10px] text-zinc-400">
                                                            {t(
                                                                'sidebar.bangla_badge',
                                                            )}
                                                        </span>
                                                    )}
                                                    {tip.framework_version && (
                                                        <span className="font-mono">
                                                            v
                                                            {
                                                                tip.framework_version
                                                            }
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <h2 className="mt-3 text-base leading-snug font-semibold text-foreground group-hover:text-primary">
                                                {tip.title ?? tip.title_bn}
                                            </h2>
                                            <p className="mt-2 line-clamp-2 text-sm leading-[1.7] text-muted-foreground">
                                                {tip.summary_bn}
                                            </p>
                                        </div>

                                        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                                            <span>
                                                {tip.difficulty_label ??
                                                    tip.difficulty_bn}
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <Clock className="size-3.5" />
                                                {t('article.min_only', {
                                                    minutes: formatNumber(
                                                        tip.read_time_min,
                                                    ),
                                                })}
                                            </span>
                                        </div>
                                    </Link>
                                ))}
                            </div>

                                {totalPages > 1 && (
                                    <nav
                                        aria-label={
                                            isEn
                                                ? 'Pagination'
                                                : 'পৃষ্ঠা নেভিগেশন'
                                        }
                                        className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-6 font-mono text-xs dark:border-zinc-800"
                                    >
                                        <span className="text-zinc-500">
                                            {isEn
                                                ? `Page ${safePage} of ${totalPages} (${tips.length} tips)`
                                                : `পৃষ্ঠা ${formatNumber(safePage)} / ${formatNumber(totalPages)} (মোট ${formatNumber(tips.length)}টি)`}
                                        </span>

                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <button
                                                type="button"
                                                disabled={safePage <= 1}
                                                onClick={() =>
                                                    setCurrentPage((p) =>
                                                        Math.max(1, p - 1),
                                                    )
                                                }
                                                className="rounded-md border border-zinc-200 px-3 py-1.5 hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-800 dark:hover:bg-zinc-900"
                                            >
                                                {isEn
                                                    ? 'Previous'
                                                    : 'পূর্ববর্তী'}
                                            </button>

                                            {Array.from(
                                                { length: totalPages },
                                                (_, idx) => idx + 1,
                                            ).map((num) => (
                                                <button
                                                    key={num}
                                                    type="button"
                                                    onClick={() =>
                                                        setCurrentPage(num)
                                                    }
                                                    aria-current={
                                                        num === safePage
                                                            ? 'page'
                                                            : undefined
                                                    }
                                                    className={`rounded-md border px-3 py-1.5 ${
                                                        num === safePage
                                                            ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                                                            : 'border-zinc-200 hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900'
                                                    }`}
                                                >
                                                    {num}
                                                </button>
                                            ))}

                                            <button
                                                type="button"
                                                disabled={
                                                    safePage >= totalPages
                                                }
                                                onClick={() =>
                                                    setCurrentPage((p) =>
                                                        Math.min(
                                                            totalPages,
                                                            p + 1,
                                                        ),
                                                    )
                                                }
                                                className="rounded-md border border-zinc-200 px-3 py-1.5 hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-800 dark:hover:bg-zinc-900"
                                            >
                                                {isEn ? 'Next' : 'পরবর্তী'}
                                            </button>
                                        </div>
                                    </nav>
                                )}
                            </>
                        )}
                    </section>

                    {/* Planned tip groups */}
                    {plannedGroups.length > 0 && (
                        <section className="mt-12 rounded-xl border border-zinc-200 bg-white p-6 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                            <h2 className="font-sans text-xl font-semibold tracking-[-0.03em] text-foreground">
                                {t('tips.planned_heading')}
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                {t('tips.planned_subtitle')}
                            </p>
                            <div className="mt-4 grid grid-cols-12 gap-3">
                                {plannedGroups.map((group) => (
                                    <div
                                        key={group.group_key}
                                        aria-disabled="true"
                                        className="col-span-12 flex items-center justify-between rounded-md border border-border bg-secondary/40 px-4 py-3 text-sm sm:col-span-6 lg:col-span-4"
                                    >
                                        <span className="font-medium text-foreground">
                                            {group.title_bn}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                            <Lock className="size-3" />
                                            {t('tips.planned_count', {
                                                count: formatNumber(
                                                    group.planned_count,
                                                ),
                                            })}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}
                </Container>
            </main>
        </>
    );
}
