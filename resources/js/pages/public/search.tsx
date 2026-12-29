import { Link, router } from '@inertiajs/react';
import { Clock, Search } from 'lucide-react';
import { useState } from 'react';
import { SafeHighlightSnippet } from '@/components/kb/command-palette';
import { Container } from '@/components/kb/container';
import { SeoHead } from '@/components/kb/seo-head';
import { useLocale } from '@/hooks/use-locale';
import type { SearchResultItem, SeoProps } from '@/types/kb';

type FilterOption = { value: string; label: string };

export default function SearchPage({
    query = '',
    filters = { track: '', content_type: '', difficulty: '' },
    results = [],
    filterOptions = { tracks: [], contentTypes: [], difficulties: [] },
    seo,
}: {
    query?: string;
    filters?: { track: string; content_type: string; difficulty: string };
    results?: SearchResultItem[];
    filterOptions?: {
        tracks: FilterOption[];
        contentTypes: FilterOption[];
        difficulties: FilterOption[];
    };
    seo?: SeoProps;
}) {
    const { t, formatNumber, localeUrl } = useLocale();
    const [text, setText] = useState(query);
    const searchUrl = localeUrl('/search');

    const submitSearch = (nextFilters: Partial<typeof filters> = {}) => {
        const merged = { ...filters, ...nextFilters };
        const params: Record<string, string> = {};
        if (text.trim()) {
            params.q = text.trim();
        }
        if (merged.track) {
            params.track = merged.track;
        }
        if (merged.content_type) {
            params.content_type = merged.content_type;
        }
        if (merged.difficulty) {
            params.difficulty = merged.difficulty;
        }

        router.get(searchUrl, params, {
            preserveState: true,
            replace: true,
        });
    };

    return (
        <>
            <SeoHead seo={seo} />

            <main>
                <Container className="py-16 lg:py-24">
                    <header className="max-w-3xl border-b border-border pb-6">
                        <h1 className="font-sans text-[36px] leading-[1.2] font-semibold tracking-[-0.03em] text-foreground sm:text-[40px]">
                            {t('search.title')}
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            {t('search.subtitle')}
                        </p>
                    </header>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            submitSearch();
                        }}
                        className="mt-8 space-y-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-none sm:p-5 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                        <div className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    type="search"
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    placeholder={t('search.placeholder')}
                                    className="min-h-[44px] w-full rounded-md border border-input bg-background py-2 pr-4 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                                />
                            </div>
                            <button
                                type="submit"
                                className="min-h-[44px] rounded-md bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                            >
                                {t('search.button')}
                            </button>
                        </div>

                        <div className="grid grid-cols-12 gap-3">
                            <select
                                aria-label={t('search.track_aria')}
                                value={filters.track}
                                onChange={(e) =>
                                    submitSearch({ track: e.target.value })
                                }
                                className="col-span-12 min-h-[44px] rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none sm:col-span-4"
                            >
                                <option value="">
                                    {t('search.all_tracks')}
                                </option>
                                {filterOptions.tracks.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label={t('search.type_aria')}
                                value={filters.content_type}
                                onChange={(e) =>
                                    submitSearch({
                                        content_type: e.target.value,
                                    })
                                }
                                className="col-span-12 min-h-[44px] rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none sm:col-span-4"
                            >
                                <option value="">
                                    {t('search.all_types')}
                                </option>
                                {filterOptions.contentTypes.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label={t('search.difficulty_aria')}
                                value={filters.difficulty}
                                onChange={(e) =>
                                    submitSearch({ difficulty: e.target.value })
                                }
                                className="col-span-12 min-h-[44px] rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none sm:col-span-4"
                            >
                                <option value="">
                                    {t('search.all_difficulties')}
                                </option>
                                {filterOptions.difficulties.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </form>

                    <section className="mt-8">
                        {query ||
                        filters.track ||
                        filters.content_type ||
                        filters.difficulty ? (
                            <>
                                <p className="mb-4 text-sm text-muted-foreground">
                                    {t('search.results_count', {
                                        count: formatNumber(results.length),
                                    })}
                                </p>

                                {results.length === 0 ? (
                                    <div className="rounded-xl border border-zinc-200 bg-white p-8 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                                        <p className="font-medium text-foreground">
                                            {t('search.empty_title')}
                                        </p>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {t('search.empty_hint')}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {results.map((item) => (
                                            <Link
                                                key={item.slug}
                                                href={item.url}
                                                className="block rounded-xl border border-zinc-200 bg-white p-5 shadow-none transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                                            >
                                                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                                    <span className="rounded border border-border bg-secondary px-2 py-0.5 font-medium text-foreground">
                                                        {item.content_type_label ??
                                                            item.content_type_bn}
                                                    </span>
                                                    <span>
                                                        {item.track_label ??
                                                            item.track_bn}
                                                    </span>
                                                    <span>·</span>
                                                    <span>
                                                        {item.difficulty_label ??
                                                            item.difficulty_bn}
                                                    </span>
                                                    {item.is_fallback && (
                                                        <span className="font-mono text-[10px] text-zinc-400">
                                                            ·{' '}
                                                            {t(
                                                                'sidebar.bangla_badge',
                                                            )}
                                                        </span>
                                                    )}
                                                    <span className="ml-auto inline-flex items-center gap-1">
                                                        <Clock className="size-3.5" />
                                                        {t('article.min_only', {
                                                            minutes:
                                                                formatNumber(
                                                                    item.read_time_min,
                                                                ),
                                                        })}
                                                    </span>
                                                </div>
                                                <h2 className="mt-2.5 text-lg font-semibold text-foreground hover:text-primary">
                                                    {item.title ??
                                                        item.title_bn}
                                                </h2>
                                                <p className="mt-1.5 text-sm leading-[1.7] text-muted-foreground">
                                                    <SafeHighlightSnippet
                                                        text={item.snippet}
                                                    />
                                                </p>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="rounded-xl border border-zinc-200 bg-white p-8 text-sm text-muted-foreground shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                                {t('search.initial_prompt')}
                            </div>
                        )}
                    </section>
                </Container>
            </main>
        </>
    );
}
