import { Link } from '@inertiajs/react';
import { ArrowRight, Cpu, GitCompare, Search, Terminal } from 'lucide-react';
import { HeroCodePreview } from '@/components/kb/hero-code-preview';
import { SeoHead } from '@/components/kb/seo-head';
import { toBanglaDigits } from '@/components/kb/track-accent';
import type { SeoProps, TrackSummary } from '@/types/kb';

type LatestArticleItem = {
    slug: string;
    track: string;
    track_bn: string;
    content_type: string;
    content_type_bn: string;
    category: string;
    title_bn: string;
    summary_bn: string;
    difficulty: string;
    difficulty_bn: string;
    framework_version: string | null;
    read_time_min: number;
    url: string;
};

type FeaturedTipItem = {
    slug: string;
    category: string;
    title_bn: string;
    summary_bn: string;
    difficulty_bn: string;
    framework_version: string | null;
    read_time_min: number;
    url: string;
};

function TrackIcon({ slug }: { slug: string }) {
    if (slug === 'laravel-rust') {
        return <Terminal className="size-4" />;
    }
    if (slug === 'laravel-go') {
        return <Cpu className="size-4" />;
    }

    return <GitCompare className="size-4" />;
}

function trackVersionLabel(slug: string): string {
    if (slug === 'laravel-rust') {
        return 'v0.7.0 ভেরিফায়েড';
    }
    if (slug === 'laravel-go') {
        return 'Go 1.24 · Gin/GORM';
    }

    return 'ক্রস-স্ট্যাক তুলনা';
}

export default function Home({
    tracks = [],
    latestArticles = [],
    featuredTips = [],
    publicCount = 0,
    seo,
}: {
    tracks?: TrackSummary[];
    latestArticles?: LatestArticleItem[];
    featuredTips?: FeaturedTipItem[];
    publicCount?: number;
    seo?: SeoProps;
}) {
    const openSearchModal = () => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('devpathshala:open-search'));
        }
    };

    return (
        <>
            <SeoHead seo={seo} />

            {/* Editorial + Interactive Hero */}
            <section className="relative overflow-hidden border-b border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-950">
                {/* Subtle architectural dot grid with radial fade mask */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_40%,#000_40%,transparent_100%)] opacity-[0.04] dark:opacity-[0.06]"
                    style={{
                        backgroundImage:
                            'radial-gradient(currentColor 1px, transparent 1px)',
                        backgroundSize: '20px 20px',
                    }}
                />

                <div className="relative mx-auto grid max-w-[1280px] items-center gap-12 px-6 py-20 lg:grid-cols-12 lg:py-24">
                    {/* Left 6 cols */}
                    <div className="lg:col-span-6">
                        <p className="inline-flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                            <span
                                className="inline-block size-1.5 rounded-full bg-teal-600 dark:bg-teal-400"
                                aria-hidden="true"
                            />
                            <span>বাংলা ডেভেলপার নলেজবেস</span>
                            <span className="text-zinc-300 dark:text-zinc-700">
                                ·
                            </span>
                            <span className="font-mono tabular-nums">
                                {toBanglaDigits(publicCount)}টি গাইড
                            </span>
                        </p>

                        <h1 className="mt-4 text-4xl leading-[1.18] font-bold tracking-[-0.025em] text-zinc-950 lg:text-[46px] dark:text-white">
                            Laravel PHP-এর অভিজ্ঞতায়{' '}
                            <span className="text-teal-700 dark:text-teal-400">
                                Rust
                            </span>{' '}
                            ও{' '}
                            <span className="text-teal-700 dark:text-teal-400">
                                Go
                            </span>{' '}
                            ব্যাকএন্ড শেখো
                        </h1>

                        <p className="mt-5 max-w-[54ch] text-[17px] leading-[1.7] text-zinc-600 dark:text-zinc-400">
                            তোমার চেনা রাউটিং, মডেল, মাইগ্রেশন আর অথেনটিকেশনের সাথে
                            তুলনা করে বাংলায় সাজানো হ্যান্ডবুক। প্রতিটি কোড অফিসিয়াল ডকস
                            থেকে যাচাই করা।
                        </p>

                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Link
                                href="/laravel-rust/getting-started-with-laravel-rust"
                                className="inline-flex h-11 items-center gap-2 rounded-lg bg-zinc-950 px-5 text-sm font-medium text-white shadow-xs transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:opacity-90 dark:bg-white dark:text-zinc-950"
                            >
                                <span>শেখা শুরু করো</span>
                                <ArrowRight className="size-4" />
                            </Link>
                            <a
                                href="#tracks-showcase"
                                className="inline-flex h-11 items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors duration-150 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white"
                            >
                                সব ট্র্যাক দেখো
                            </a>
                            <button
                                type="button"
                                onClick={openSearchModal}
                                aria-label="কুইক সার্চ খুলুন"
                                className="inline-flex h-11 items-center gap-2 rounded-lg border border-zinc-200/80 bg-zinc-50 px-3.5 text-sm text-zinc-500 transition-colors duration-150 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
                            >
                                <Search className="size-3.5" />
                                <kbd className="font-mono text-xs text-zinc-600 dark:text-zinc-300">
                                    ⌘K
                                </kbd>
                            </button>
                        </div>
                    </div>

                    {/* Right 6 cols: Interactive DeshCourier Code Preview Card */}
                    <div className="min-w-0 lg:col-span-6">
                        <HeroCodePreview />
                    </div>
                </div>
            </section>

            {/* Tracks Showcase (2-Column Bento with Double-Bezel Framing) */}
            <section
                id="tracks-showcase"
                className="mx-auto max-w-[1280px] px-6 pt-16 pb-20 lg:pt-20"
            >
                <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                    <div>
                        <h2 className="text-2xl leading-[1.25] font-semibold tracking-tight text-zinc-950 dark:text-white">
                            লার্নিং ট্র্যাকসমূহ
                        </h2>
                        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                            ধাপে ধাপে সাজানো কারিকুলাম, প্রতিটি মডিউলের অগ্রগতি ও তুলনামূলক
                            উদাহরণসহ।
                        </p>
                    </div>
                    <Link
                        href="/search"
                        className="group inline-flex items-center gap-1 text-sm font-medium text-teal-700 transition-colors hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
                    >
                        <span>সব কনটেন্ট খুঁজুন</span>
                        <ArrowRight className="size-3.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5" />
                    </Link>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    {tracks.map((track, idx) => {
                        const percent =
                            track.total_count > 0
                                ? Math.round(
                                      (track.verified_count /
                                          track.total_count) *
                                          100,
                                  )
                                : 0;
                        const spanWide =
                            tracks.length === 3 && idx === tracks.length - 1;

                        return (
                            <Link
                                key={track.slug}
                                href={track.url}
                                className={`group block rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-1.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700 ${
                                    spanWide ? 'md:col-span-2' : ''
                                }`}
                            >
                                <div className="flex h-full flex-col justify-between rounded-xl border border-zinc-200/90 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
                                    <div>
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex size-10 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100">
                                                <TrackIcon slug={track.slug} />
                                            </div>

                                            <div className="text-right font-mono text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                                <span>
                                                    {trackVersionLabel(
                                                        track.slug,
                                                    )}
                                                </span>
                                                <span className="mx-1.5 text-zinc-300 dark:text-zinc-700">
                                                    ·
                                                </span>
                                                <span>
                                                    {toBanglaDigits(
                                                        track.module_count,
                                                    )}{' '}
                                                    মডিউল
                                                </span>
                                            </div>
                                        </div>

                                        <h3 className="mt-4 text-xl font-semibold tracking-tight text-zinc-950 transition-colors group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-400">
                                            {track.title_bn}
                                        </h3>
                                        <p className="mt-2 max-w-[60ch] text-sm leading-[1.7] text-zinc-600 dark:text-zinc-400">
                                            {track.description_bn}
                                        </p>
                                    </div>

                                    <div className="mt-6">
                                        <div className="mb-2 flex items-center justify-between text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                            <span>অগ্রগতি</span>
                                            <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200">
                                                {toBanglaDigits(
                                                    track.verified_count,
                                                )}
                                                /
                                                {toBanglaDigits(
                                                    track.total_count,
                                                )}{' '}
                                                গাইড
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                                            <div
                                                className="h-full rounded-full bg-teal-600 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] dark:bg-teal-400"
                                                style={{
                                                    width: `${percent}%`,
                                                }}
                                            />
                                        </div>
                                        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 dark:text-teal-400">
                                            <span>কারিকুলাম দেখো</span>
                                            <ArrowRight className="size-3.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5" />
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </section>

            {/* Latest Verified Guides (Editorial Index List) */}
            <section className="border-t border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-950">
                <div className="mx-auto max-w-[1280px] px-6 py-16 lg:py-20">
                    <div className="mb-6 flex items-end justify-between gap-4">
                        <div>
                            <h2 className="text-2xl leading-[1.25] font-semibold tracking-tight text-zinc-950 dark:text-white">
                                নতুন ভেরিফায়েড গাইড
                            </h2>
                            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                                PHP, Rust ও Go তুলনামূলক কোড এবং প্রোডাকশন নোটসহ
                                পূর্ণাঙ্গ গাইড।
                            </p>
                        </div>
                        <Link
                            href="/tracks/laravel-rust"
                            className="group inline-flex shrink-0 items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
                        >
                            <span>সব গাইড</span>
                            <ArrowRight className="size-3.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5" />
                        </Link>
                    </div>

                    <div className="divide-y divide-zinc-200/70 border-y border-zinc-200/70 dark:divide-zinc-800 dark:border-zinc-800">
                        {latestArticles.map((article) => (
                            <Link
                                key={article.slug}
                                href={article.url}
                                className="group -mx-3 flex flex-col gap-2 rounded-lg px-3 py-4 transition-colors duration-150 hover:bg-zinc-50/90 sm:flex-row sm:items-center sm:justify-between sm:gap-6 dark:hover:bg-zinc-900/50"
                            >
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-base leading-snug font-semibold text-zinc-950 transition-colors group-hover:text-teal-700 dark:text-zinc-100 dark:group-hover:text-teal-400">
                                        {article.title_bn}
                                    </h3>
                                    <p className="mt-1 line-clamp-1 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                                        {article.summary_bn}
                                    </p>
                                </div>

                                <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                    <span>{article.content_type_bn}</span>
                                    {article.framework_version && (
                                        <span className="font-mono">
                                            v{article.framework_version}
                                        </span>
                                    )}
                                    <span>{article.difficulty_bn}</span>
                                    <span className="font-mono">
                                        {toBanglaDigits(article.read_time_min)}{' '}
                                        মিনিট
                                    </span>
                                    <ArrowRight className="hidden size-3.5 text-zinc-400 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:text-teal-700 sm:inline dark:group-hover:text-teal-400" />
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Quick Tips Preview (Editorial Index List) */}
            <section className="border-t border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-950">
                <div className="mx-auto max-w-[1280px] px-6 py-16 lg:py-20">
                    <div className="mb-6 flex items-end justify-between gap-4">
                        <div>
                            <h2 className="text-2xl leading-[1.25] font-semibold tracking-tight text-zinc-950 dark:text-white">
                                Quick Tips: ২ মিনিটে কার্যকর সমাধান
                            </h2>
                            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                                দৈনন্দিন কোডিং, মাইগ্রেশন, রাউটিং ও টেস্টিংয়ের সাধারণ
                                ভুল এড়ানোর শর্ট নোট।
                            </p>
                        </div>
                        <Link
                            href="/tips"
                            className="group inline-flex shrink-0 items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
                        >
                            <span>সব টিপস দেখো</span>
                            <ArrowRight className="size-3.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5" />
                        </Link>
                    </div>

                    <div className="divide-y divide-zinc-200/70 border-y border-zinc-200/70 dark:divide-zinc-800 dark:border-zinc-800">
                        {featuredTips.map((tip) => (
                            <Link
                                key={tip.slug}
                                href={tip.url}
                                className="group -mx-3 flex flex-col gap-1.5 rounded-lg px-3 py-4 transition-colors duration-150 hover:bg-zinc-50/90 sm:flex-row sm:items-center sm:justify-between sm:gap-6 dark:hover:bg-zinc-900/50"
                            >
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-base leading-snug font-semibold text-zinc-950 transition-colors group-hover:text-teal-700 dark:text-zinc-100 dark:group-hover:text-teal-400">
                                        {tip.title_bn}
                                    </h3>
                                    <p className="mt-1 line-clamp-1 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                                        {tip.summary_bn}
                                    </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-3 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                    <span className="font-mono uppercase">
                                        {tip.category}
                                    </span>
                                    <span className="font-mono">
                                        {toBanglaDigits(tip.read_time_min)} মি.
                                    </span>
                                    <ArrowRight className="hidden size-3.5 text-zinc-400 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:text-teal-700 sm:inline dark:group-hover:text-teal-400" />
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>
        </>
    );
}
