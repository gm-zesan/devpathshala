import { Link, router } from '@inertiajs/react';
import { Clock, Search } from 'lucide-react';
import { useState } from 'react';
import { SafeHighlightSnippet } from '@/components/kb/command-palette';
import { SeoHead } from '@/components/kb/seo-head';
import { toBanglaDigits } from '@/components/kb/track-accent';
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
    const [text, setText] = useState(query);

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

        router.get('/search', params, {
            preserveState: true,
            replace: true,
        });
    };

    return (
        <>
            <SeoHead seo={seo} />

            <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
                <header className="border-b border-border pb-6">
                    <h1 className="text-3xl font-semibold text-foreground">
                        কনটেন্ট অনুসন্ধান
                    </h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        বাংলা অথবা ইংরেজি কীওয়ার্ড লিখে গাইড, চিট শিট এবং Quick Tips
                        খুঁজে নাও।
                    </p>
                </header>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        submitSearch();
                    }}
                    className="mt-6 space-y-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-none sm:p-5 dark:border-zinc-800 dark:bg-zinc-900"
                >
                    <div className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                            <input
                                type="search"
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                placeholder="যেমন: routing, মাইগ্রেশন, middleware, FormRequest..."
                                className="min-h-[44px] w-full rounded-md border border-input bg-background py-2 pr-4 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                            />
                        </div>
                        <button
                            type="submit"
                            className="min-h-[44px] rounded-md bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                        >
                            খুঁজুন
                        </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                        <select
                            aria-label="ট্র্যাক ফিল্টার"
                            value={filters.track}
                            onChange={(e) =>
                                submitSearch({ track: e.target.value })
                            }
                            className="min-h-[44px] rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                        >
                            <option value="">সব ট্র্যাক</option>
                            {filterOptions.tracks.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="ধরন ফিল্টার"
                            value={filters.content_type}
                            onChange={(e) =>
                                submitSearch({ content_type: e.target.value })
                            }
                            className="min-h-[44px] rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                        >
                            <option value="">সব ধরন</option>
                            {filterOptions.contentTypes.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="স্তর ফিল্টার"
                            value={filters.difficulty}
                            onChange={(e) =>
                                submitSearch({ difficulty: e.target.value })
                            }
                            className="min-h-[44px] rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                        >
                            <option value="">সব স্তর</option>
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
                                পাওয়া গেছে{' '}
                                <span className="font-mono font-semibold text-foreground">
                                    {toBanglaDigits(results.length)}
                                </span>
                                টি ফলাফল
                            </p>

                            {results.length === 0 ? (
                                <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                                    <p className="font-medium text-foreground">
                                        কোনো মিল খুঁজে পাওয়া যায়নি।
                                    </p>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        বানান পরীক্ষা করো অথবা অন্য কীওয়ার্ড দিয়ে চেষ্টা
                                        করো।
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
                                                    {item.content_type_bn}
                                                </span>
                                                <span>{item.track_bn}</span>
                                                <span>·</span>
                                                <span>
                                                    {item.difficulty_bn}
                                                </span>
                                                <span className="ml-auto inline-flex items-center gap-1">
                                                    <Clock className="size-3.5" />
                                                    {toBanglaDigits(
                                                        item.read_time_min,
                                                    )}{' '}
                                                    মিনিট
                                                </span>
                                            </div>
                                            <h2 className="mt-2.5 text-lg font-semibold text-foreground hover:text-primary">
                                                {item.title_bn}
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
                        <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center text-sm text-muted-foreground shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                            খোঁজা শুরু করতে উপরের বক্সে বাংলা বা ইংরেজি শব্দ লিখে Enter
                            চাপো।
                        </div>
                    )}
                </section>
            </main>
        </>
    );
}
