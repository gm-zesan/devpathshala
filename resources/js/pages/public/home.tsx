import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/kb/container';
import { CurvedTopicCarousel } from '@/components/kb/curved-topic-carousel';
import {
    HeroEditorial,
    type HeroStats,
    type HeroTopicItem,
} from '@/components/kb/hero-editorial';
import { SeoHead } from '@/components/kb/seo-head';
import { useLocale } from '@/hooks/use-locale';
import type { SeoProps, TrackSummary } from '@/types/kb';

type LatestArticleItem = {
    slug: string;
    locale?: 'bn' | 'en';
    is_fallback?: boolean;
    track: string;
    track_bn: string;
    track_label?: string;
    content_type: string;
    content_type_bn: string;
    content_type_label?: string;
    category: string;
    title?: string;
    title_bn: string;
    summary_bn: string;
    difficulty: string;
    difficulty_bn: string;
    difficulty_label?: string;
    framework_version: string | null;
    read_time_min: number;
    url: string;
};

type FeaturedTipItem = {
    slug: string;
    locale?: 'bn' | 'en';
    is_fallback?: boolean;
    category: string;
    title?: string;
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
    heroStats,
    heroTopics = [],
    globeSeeds = [],
    seo,
}: {
    tracks?: TrackSummary[];
    latestArticles?: LatestArticleItem[];
    featuredTips?: FeaturedTipItem[];
    publicCount?: number;
    heroStats?: HeroStats;
    heroTopics?: HeroTopicItem[];
    globeSeeds?: string[];
    seo?: SeoProps;
}) {
    const { t, formatNumber, localeUrl } = useLocale();
    const displayedArticles = latestArticles.slice(0, 6);
    const resolvedStats: HeroStats = heroStats ?? {
        guidesCount: publicCount,
        quickTipsCount: featuredTips.length,
        frameworkVersion: '0.7.0',
    };

    return (
        <>
            <SeoHead seo={seo} />

            <HeroEditorial
                topics={heroTopics}
                stats={resolvedStats}
                globeSeeds={globeSeeds}
            />

            <CurvedTopicCarousel topics={heroTopics} />

            {/* Tracks Overview */}
            <section className="border-t border-zinc-200 dark:border-zinc-800">
                <Container className="py-16 lg:py-24">
                    <div className="mb-10 grid grid-cols-12 items-end gap-x-6 gap-y-4 lg:gap-x-8">
                        <div className="col-span-12 sm:col-span-8">
                            <h2 className="font-sans text-[28px] leading-[1.25] font-semibold tracking-[-0.03em] text-foreground">
                                {t('tracks.section_title')}
                            </h2>
                            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                                {t('tracks.section_subtitle')}
                            </p>
                        </div>
                        <div className="col-span-12 sm:col-span-4 sm:text-right">
                            <Link
                                href={localeUrl('/search')}
                                className="text-sm font-medium text-primary hover:underline"
                            >
                                {t('tracks.search_all')} →
                            </Link>
                        </div>
                    </div>

                    <div className="grid grid-cols-12 gap-6 lg:gap-8">
                        {tracks.map((track) => {
                            const percent =
                                track.total_count > 0
                                    ? Math.round(
                                          (track.verified_count /
                                              track.total_count) *
                                              100,
                                      )
                                    : 0;
                            const trackTitle = track.title ?? track.title_bn;
                            const trackDesc =
                                track.description ?? track.description_bn;

                            return (
                                <Link
                                    key={track.slug}
                                    href={track.url}
                                    className="group col-span-12 flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6 shadow-none transition-colors hover:border-zinc-300 md:col-span-4 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                                                {t('tracks.modules_count', {
                                                    count: formatNumber(
                                                        track.module_count,
                                                    ),
                                                })}
                                            </span>
                                            <span className="font-mono text-xs font-medium text-foreground tabular-nums">
                                                {t('tracks.ready_ratio', {
                                                    verified: formatNumber(
                                                        track.verified_count,
                                                    ),
                                                    total: formatNumber(
                                                        track.total_count,
                                                    ),
                                                })}
                                            </span>
                                        </div>
                                        <h3 className="mt-4 text-xl font-semibold text-foreground group-hover:text-primary">
                                            {trackTitle}
                                        </h3>
                                        {trackDesc && (
                                            <p className="mt-2 text-sm leading-[1.7] text-muted-foreground">
                                                {trackDesc}
                                            </p>
                                        )}
                                    </div>

                                    <div className="mt-6">
                                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                                            <div
                                                className="h-full rounded-full bg-zinc-950 transition-all dark:bg-white"
                                                style={{ width: `${percent}%` }}
                                            />
                                        </div>
                                        <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                                            <span>
                                                {t('tracks.view_curriculum')}
                                            </span>
                                            <ArrowRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                                        </span>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </Container>
            </section>

            {/* Latest Verified Guides */}
            <section className="border-t border-border bg-white dark:bg-zinc-950">
                <Container className="py-16 lg:py-24">
                    <div className="mb-10 grid grid-cols-12 items-end gap-x-6 gap-y-4 lg:gap-x-8">
                        <div className="col-span-12 sm:col-span-8">
                            <h2 className="font-sans text-[28px] leading-[1.25] font-semibold tracking-[-0.03em] text-foreground">
                                {t('guides.section_title')}
                            </h2>
                            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                                {t('guides.section_subtitle')}
                            </p>
                        </div>
                        <div className="col-span-12 sm:col-span-4 sm:text-right">
                            <Link
                                href={localeUrl('/tracks/laravel-rust')}
                                className="shrink-0 text-sm font-medium text-primary hover:underline"
                            >
                                {t('guides.all_guides')} →
                            </Link>
                        </div>
                    </div>

                    <div className="divide-y divide-zinc-200/70 border-y border-zinc-200/70 dark:divide-zinc-800 dark:border-zinc-800">
                        {displayedArticles.map((article) => (
                            <Link
                                key={article.slug}
                                href={article.url}
                                className="group flex flex-col gap-2 py-4 transition-colors sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-baseline gap-2">
                                        <h3 className="text-base leading-snug font-semibold text-zinc-950 transition-colors group-hover:text-primary dark:text-zinc-100">
                                            {article.title ?? article.title_bn}
                                        </h3>
                                        {article.is_fallback && (
                                            <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                                                {t('sidebar.bangla_badge')}
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-1 line-clamp-1 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                                        {article.summary_bn}
                                    </p>
                                </div>

                                <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                    <span>
                                        {article.track_label ??
                                            article.track_bn}
                                    </span>
                                    <span>
                                        {article.content_type_label ??
                                            article.content_type_bn}
                                    </span>
                                    {article.framework_version && (
                                        <span className="font-mono">
                                            v{article.framework_version}
                                        </span>
                                    )}
                                    <span>
                                        {article.difficulty_label ??
                                            article.difficulty_bn}
                                    </span>
                                    <span className="font-mono">
                                        {t('article.min_short', {
                                            minutes: formatNumber(
                                                article.read_time_min,
                                            ),
                                        })}
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </Container>
            </section>

            {/* Single Quiet Mono Contrast Feature Block */}
            <section className="border-t border-zinc-200 bg-zinc-950 text-white dark:border-zinc-800 dark:bg-zinc-900">
                <Container className="py-16 lg:py-24">
                    <div className="grid grid-cols-12 items-center gap-x-6 gap-y-8 lg:gap-x-8">
                        <div className="col-span-12 lg:col-span-8">
                            <p className="font-mono text-xs tracking-wider text-zinc-400 uppercase">
                                {t('feature.eyebrow')}
                            </p>
                            <h2 className="mt-3 font-sans text-3xl leading-[1.2] font-semibold tracking-[-0.03em] text-white sm:text-4xl">
                                {t('feature.title')}
                            </h2>
                            <p className="mt-3 max-w-2xl text-[15.5px] leading-[1.75] text-zinc-300">
                                {t('feature.body')}
                            </p>
                        </div>
                        <div className="col-span-12 lg:col-span-4 lg:flex lg:justify-end">
                            <Link
                                href={localeUrl('/tracks/laravel-rust')}
                                className="group inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-medium text-zinc-950 transition-opacity hover:opacity-90"
                            >
                                <span>{t('feature.cta')}</span>
                                <ArrowRight className="size-4 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5" />
                            </Link>
                        </div>
                    </div>
                </Container>
            </section>

            {/* Quick Tips Preview */}
            <section className="border-t border-border bg-white dark:bg-zinc-950">
                <Container className="py-16 lg:py-24">
                    <div className="mb-10 grid grid-cols-12 items-end gap-x-6 gap-y-4 lg:gap-x-8">
                        <div className="col-span-12 sm:col-span-8">
                            <h2 className="font-sans text-[28px] leading-[1.25] font-semibold tracking-[-0.03em] text-foreground">
                                {t('tips.section_title')}
                            </h2>
                            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                                {t('tips.section_subtitle')}
                            </p>
                        </div>
                        <div className="col-span-12 sm:col-span-4 sm:text-right">
                            <Link
                                href={localeUrl('/tips')}
                                className="shrink-0 text-sm font-medium text-primary hover:underline"
                            >
                                {t('tips.all_tips')} →
                            </Link>
                        </div>
                    </div>

                    <div className="divide-y divide-zinc-200/70 border-y border-zinc-200/70 dark:divide-zinc-800 dark:border-zinc-800">
                        {featuredTips.map((tip) => (
                            <Link
                                key={tip.slug}
                                href={tip.url}
                                className="group flex flex-col gap-1.5 py-4 transition-colors sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-baseline gap-2">
                                        <h3 className="text-base leading-snug font-semibold text-zinc-950 transition-colors group-hover:text-primary dark:text-zinc-100">
                                            {tip.title ?? tip.title_bn}
                                        </h3>
                                        {tip.is_fallback && (
                                            <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                                                {t('sidebar.bangla_badge')}
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-1 line-clamp-1 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                                        {tip.summary_bn}
                                    </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-3 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                    <span className="font-mono uppercase">
                                        {tip.category}
                                    </span>
                                    <span className="font-mono">
                                        {t('article.min_short', {
                                            minutes: formatNumber(
                                                tip.read_time_min,
                                            ),
                                        })}
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </Container>
            </section>
        </>
    );
}
