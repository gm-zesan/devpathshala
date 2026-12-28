import { Link } from '@inertiajs/react';
import { ArrowRight, BookOpen, Clock, Terminal } from 'lucide-react';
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
    return (
        <>
            <SeoHead seo={seo} />

            {/* Editorial Hero */}
            <section className="border-b border-border bg-card">
                <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
                    <div className="max-w-3xl">
                        <p className="inline-flex items-center gap-2 rounded border border-border bg-secondary px-2.5 py-1 font-mono text-xs text-muted-foreground">
                            <span>Laravel v0.7.0 Verified</span>
                            <span>·</span>
                            <span>
                                {toBanglaDigits(publicCount)}টি যাচাইকৃত বাংলা রিসোর্স
                            </span>
                        </p>

                        <h1 className="mt-5 text-3xl leading-[1.25] font-semibold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                            Laravel PHP-এর অভিজ্ঞতা থেকে সরাসরি{' '}
                            <span className="text-primary">Laravel Rust</span> ও{' '}
                            <span className="text-primary">Laravel Go</span>{' '}
                            শেখো
                        </h1>

                        <p className="mt-5 max-w-[68ch] text-base leading-[1.8] text-muted-foreground sm:text-lg">
                            তোমার চেনা রাউটিং, মডেল, মাইগ্রেশন আর অথেনটিকেশন ধারণাগুলোর
                            সাথে মিলিয়ে বাংলায় সাজানো হ্যান্ডবুক। প্রতিটি কোড স্নিপেট
                            অফিসিয়াল ডকস থেকে যাচাই করা।
                        </p>

                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Link
                                href="/laravel-rust/getting-started-with-laravel-rust"
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                            >
                                <span>Laravel Rust শুরু করো</span>
                                <ArrowRight className="size-4" />
                            </Link>
                            <Link
                                href="/tips"
                                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary"
                            >
                                <Terminal className="size-4 text-primary" />
                                <span>Quick Tips দেখো</span>
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Tracks Overview */}
            <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                    <div>
                        <h2 className="text-2xl leading-[1.25] font-semibold text-foreground">
                            লার্নিং ট্র্যাকসমূহ
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            ধাপে ধাপে সাজানো মডিউল, যেখানে প্রতিটি লেসনের অগ্রগতি
                            স্পষ্টভাবে দেখা যায়।
                        </p>
                    </div>
                    <Link
                        href="/search"
                        className="text-sm font-semibold text-primary hover:underline"
                    >
                        সব কনটেন্ট খুঁজুন →
                    </Link>
                </div>

                <div className="grid gap-5 md:grid-cols-3">
                    {tracks.map((track) => {
                        const percent =
                            track.total_count > 0
                                ? Math.round(
                                      (track.verified_count /
                                          track.total_count) *
                                          100,
                                  )
                                : 0;

                        return (
                            <Link
                                key={track.slug}
                                href={track.url}
                                className="group flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6 shadow-none transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                                            {toBanglaDigits(track.module_count)}{' '}
                                            মডিউল
                                        </span>
                                        <span className="font-mono text-xs font-medium text-foreground">
                                            {toBanglaDigits(
                                                track.verified_count,
                                            )}{' '}
                                            /{' '}
                                            {toBanglaDigits(track.total_count)}{' '}
                                            প্রস্তুত
                                        </span>
                                    </div>
                                    <h3 className="mt-3 text-xl font-semibold text-foreground group-hover:text-primary">
                                        {track.title_bn}
                                    </h3>
                                    <p className="mt-2 text-sm leading-[1.7] text-muted-foreground">
                                        {track.description_bn}
                                    </p>
                                </div>

                                <div className="mt-6">
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                                        <div
                                            className="h-full rounded-full bg-primary transition-all"
                                            style={{ width: `${percent}%` }}
                                        />
                                    </div>
                                    <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                                        <span>কারিকুলাম দেখো</span>
                                        <ArrowRight className="size-3.5" />
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </section>

            {/* Latest Verified Guides */}
            <section className="border-t border-border bg-card/50">
                <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                    <div className="mb-8 flex items-end justify-between gap-4">
                        <div>
                            <h2 className="text-2xl leading-[1.25] font-semibold text-foreground">
                                নতুন ভেরিফায়েড গাইড
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                PHP ও Rust তুলনামূলক কোড এবং প্রোডাকশন নোটসহ পূর্ণাঙ্গ
                                গাইড।
                            </p>
                        </div>
                        <Link
                            href="/tracks/laravel-rust"
                            className="shrink-0 text-sm font-semibold text-primary hover:underline"
                        >
                            সব গাইড →
                        </Link>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {latestArticles.map((article) => (
                            <Link
                                key={article.slug}
                                href={article.url}
                                className="group flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 shadow-none transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                            >
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                        <span className="rounded border border-border bg-secondary px-2 py-0.5 font-medium text-foreground">
                                            {article.content_type_bn}
                                        </span>
                                        {article.framework_version && (
                                            <span className="font-mono">
                                                v{article.framework_version}
                                            </span>
                                        )}
                                    </div>
                                    <h3 className="mt-3 text-lg leading-snug font-semibold text-foreground group-hover:text-primary">
                                        {article.title_bn}
                                    </h3>
                                    <p className="mt-2 line-clamp-2 text-sm leading-[1.7] text-muted-foreground">
                                        {article.summary_bn}
                                    </p>
                                </div>

                                <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                                    <span>{article.difficulty_bn}</span>
                                    <span className="inline-flex items-center gap-1">
                                        <Clock className="size-3.5" />
                                        {toBanglaDigits(
                                            article.read_time_min,
                                        )}{' '}
                                        মিনিট
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>

            {/* Quick Tips Preview */}
            <section className="border-t border-border">
                <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                    <div className="mb-8 flex items-end justify-between gap-4">
                        <div>
                            <h2 className="text-2xl leading-[1.25] font-semibold text-foreground">
                                Quick Tips: ২ মিনিটে কার্যকর সমাধান
                            </h2>
                            <p className="mt-1 text-sm text-muted-foreground">
                                দৈনন্দিন কোডিং, মাইগ্রেশন, রাউটিং ও টেস্টিংয়ের সাধারণ
                                ভুল এড়ানোর শর্ট নোট।
                            </p>
                        </div>
                        <Link
                            href="/tips"
                            className="shrink-0 text-sm font-semibold text-primary hover:underline"
                        >
                            সব টিপস দেখো →
                        </Link>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {featuredTips.map((tip) => (
                            <Link
                                key={tip.slug}
                                href={tip.url}
                                className="group rounded-xl border border-zinc-200 bg-white p-5 shadow-none transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                            >
                                <div className="flex items-center justify-between gap-2 font-mono text-xs text-muted-foreground">
                                    <span className="uppercase">
                                        {tip.category}
                                    </span>
                                    <span className="inline-flex items-center gap-1 font-sans">
                                        <BookOpen className="size-3.5" />
                                        {toBanglaDigits(tip.read_time_min)} মি.
                                    </span>
                                </div>
                                <h3 className="mt-2.5 text-base leading-snug font-semibold text-foreground group-hover:text-primary">
                                    {tip.title_bn}
                                </h3>
                                <p className="mt-2 line-clamp-2 text-sm leading-[1.7] text-muted-foreground">
                                    {tip.summary_bn}
                                </p>
                            </Link>
                        ))}
                    </div>
                </div>
            </section>
        </>
    );
}
