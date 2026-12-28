import { Link, router } from '@inertiajs/react';
import { Clock, Lock, Search, X } from 'lucide-react';
import { useState } from 'react';
import { SeoHead } from '@/components/kb/seo-head';
import { toBanglaDigits } from '@/components/kb/track-accent';
import type { SeoProps } from '@/types/kb';

type TipCardItem = {
    slug: string;
    category: string;
    category_label: string;
    difficulty: string;
    difficulty_bn: string;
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
    const [searchText, setSearchText] = useState(filters.q);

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

        router.get('/tips', clean, {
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

            <main className="mx-auto max-w-[1280px] px-6 py-10 lg:py-14">
                <header className="max-w-3xl border-b border-border pb-6">
                    <p className="font-mono text-xs text-primary">
                        {toBanglaDigits(totalVerifiedCount)}টি ভেরিফায়েড Quick
                        Tips
                    </p>
                    <h1 className="mt-2 text-3xl leading-[1.25] font-semibold text-foreground">
                        Quick Tips হাব
                    </h1>
                    <p className="mt-2 text-base leading-[1.75] text-muted-foreground">
                        Laravel Rust ডেভেলপমেন্টের বাস্তব সমস্যার দ্রুত সমাধান, কমান্ড ও
                        গটচা নোট। ক্যাটাগরি, স্তর বা ট্যাগ দিয়ে ফিল্টার করো।
                    </p>
                </header>

                {/* Filters */}
                <section
                    aria-label="Quick Tips ফিল্টার"
                    className="mt-6 space-y-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-none sm:p-5 dark:border-zinc-800 dark:bg-zinc-900"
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
                                onChange={(e) => setSearchText(e.target.value)}
                                placeholder="টিপসের শিরোনাম বা বিষয় লিখে ফিল্টার করো..."
                                className="min-h-[44px] w-full rounded-md border border-input bg-background py-2 pr-20 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                            />
                            <button
                                type="submit"
                                className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-primary hover:text-primary-foreground"
                            >
                                খুঁজুন
                            </button>
                        </form>

                        <select
                            aria-label="কঠিনতার স্তর"
                            value={filters.difficulty}
                            onChange={(e) =>
                                applyFilters({ difficulty: e.target.value })
                            }
                            className="min-h-[44px] rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                        >
                            <option value="">সব স্তর</option>
                            {difficulties.map((d) => (
                                <option key={d.value} value={d.value}>
                                    {d.label_bn}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="ট্যাগ ফিল্টার"
                            value={filters.tag}
                            onChange={(e) =>
                                applyFilters({ tag: e.target.value })
                            }
                            className="min-h-[44px] rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none"
                        >
                            <option value="">সব ট্যাগ</option>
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
                            সব ({toBanglaDigits(totalVerifiedCount)})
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
                                {cat.label} ({toBanglaDigits(cat.count)})
                            </button>
                        ))}

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchText('');
                                    router.get('/tips', {}, { replace: true });
                                }}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                            >
                                <X className="size-3.5" />
                                ফিল্টার মুছো
                            </button>
                        )}
                    </div>
                </section>

                {/* Results grid */}
                <section className="mt-8">
                    {tips.length === 0 ? (
                        <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                            <p className="text-base font-medium text-foreground">
                                এই ফিল্টারে কোনো Quick Tip পাওয়া যায়নি।
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchText('');
                                    router.get('/tips');
                                }}
                                className="mt-4 inline-flex min-h-[40px] items-center rounded-md border border-border px-4 py-2 text-sm font-semibold text-primary hover:border-primary"
                            >
                                সব টিপস দেখাও
                            </button>
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {tips.map((tip) => (
                                <Link
                                    key={tip.slug}
                                    href={tip.url}
                                    className="group flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                            <span className="rounded border border-border bg-secondary px-2 py-0.5 font-mono font-medium text-foreground">
                                                {tip.category_label}
                                            </span>
                                            {tip.framework_version && (
                                                <span className="font-mono">
                                                    v{tip.framework_version}
                                                </span>
                                            )}
                                        </div>
                                        <h2 className="mt-3 text-base leading-snug font-semibold text-foreground group-hover:text-primary">
                                            {tip.title_bn}
                                        </h2>
                                        <p className="mt-2 line-clamp-2 text-sm leading-[1.7] text-muted-foreground">
                                            {tip.summary_bn}
                                        </p>
                                    </div>

                                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                                        <span>{tip.difficulty_bn}</span>
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="size-3.5" />
                                            {toBanglaDigits(
                                                tip.read_time_min,
                                            )}{' '}
                                            মিনিট
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>

                {/* Planned tip groups */}
                {plannedGroups.length > 0 && (
                    <section className="mt-12 rounded-xl border border-zinc-200 bg-white p-6 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <h2 className="text-lg font-semibold text-foreground">
                            আরও টিপস আসছে (পরিকল্পিত ক্যাটাগরি)
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            নিচের গ্রুপগুলোর টিপসগুলো যাচাইয়ের কাজ চলছে।
                        </p>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {plannedGroups.map((group) => (
                                <div
                                    key={group.group_key}
                                    aria-disabled="true"
                                    className="flex items-center justify-between rounded-md border border-border bg-secondary/40 px-4 py-3 text-sm"
                                >
                                    <span className="font-medium text-foreground">
                                        {group.title_bn}
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <Lock className="size-3" />
                                        {toBanglaDigits(group.planned_count)}টি
                                        আরও শীঘ্রই আসছে
                                    </span>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </main>
        </>
    );
}
