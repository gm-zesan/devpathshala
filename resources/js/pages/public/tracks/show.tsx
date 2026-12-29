import { Link } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    Cpu,
    GitCompare,
    Lock,
    Terminal,
} from 'lucide-react';
import { Container } from '@/components/kb/container';
import { SeoHead } from '@/components/kb/seo-head';
import { useLocale } from '@/hooks/use-locale';
import type { NavigationTrack, SeoProps } from '@/types/kb';

function TrackBadgeIcon({ slug }: { slug: string }) {
    if (slug === 'laravel-rust') {
        return <Terminal className="size-5" />;
    }
    if (slug === 'laravel-go') {
        return <Cpu className="size-5" />;
    }

    return <GitCompare className="size-5" />;
}

export default function TrackShow({
    track,
    seo,
}: {
    track: NavigationTrack;
    seo?: SeoProps;
}) {
    const { t, formatNumber } = useLocale();
    const percent =
        track.total_count > 0
            ? Math.round((track.verified_count / track.total_count) * 100)
            : 0;

    const firstLessonUrl =
        track.modules
            .flatMap((mod) => mod.lessons)
            .find((lesson) => lesson.status === 'verified' && lesson.url)
            ?.url ?? null;

    const trackTitle = track.title ?? track.title_bn;
    const trackDesc = track.description ?? track.description_bn;

    return (
        <>
            <SeoHead seo={seo} />

            <main>
                <Container className="py-16 lg:py-24">
                    <div className="grid grid-cols-12 gap-x-6 lg:gap-x-8">
                        <div className="col-span-12 lg:col-span-9">
                            {/* Top Header */}
                            <header className="pb-10">
                                <div className="flex items-center gap-3">
                                    <div className="flex size-11 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100">
                                        <TrackBadgeIcon slug={track.slug} />
                                    </div>
                                    <span className="font-mono text-xs tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
                                        {track.slug}
                                    </span>
                                </div>

                                <h1 className="mt-5 font-sans text-[36px] leading-[1.2] font-semibold tracking-[-0.03em] text-zinc-950 sm:text-[40px] dark:text-white">
                                    {trackTitle}
                                </h1>
                                {trackDesc && (
                                    <p className="mt-3 max-w-[66ch] text-[16.5px] leading-[1.75] text-zinc-600 dark:text-zinc-400">
                                        {trackDesc}
                                    </p>
                                )}

                                <div className="mt-6 max-w-md">
                                    <div className="mb-2 flex items-center justify-between text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                        <span>
                                            {t('tracks.progress_label')}
                                        </span>
                                        <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
                                            {t('tracks.progress_ratio', {
                                                verified: formatNumber(
                                                    track.verified_count,
                                                ),
                                                total: formatNumber(
                                                    track.total_count,
                                                ),
                                                percent: formatNumber(percent),
                                            })}
                                        </span>
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                                        <div
                                            className="h-full rounded-full bg-zinc-950 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] dark:bg-white"
                                            style={{ width: `${percent}%` }}
                                        />
                                    </div>
                                </div>

                                {firstLessonUrl && (
                                    <div className="mt-7">
                                        <Link
                                            href={firstLessonUrl}
                                            className="inline-flex h-11 items-center gap-2 rounded-lg bg-zinc-950 px-5 text-sm font-medium text-white shadow-xs transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:opacity-90 dark:bg-white dark:text-zinc-950"
                                        >
                                            <span>
                                                {t('tracks.start_first')}
                                            </span>
                                            <ArrowRight className="size-4" />
                                        </Link>
                                    </div>
                                )}
                            </header>

                            {/* Curriculum Roadmap */}
                            <div className="space-y-10">
                                {track.modules.map((mod, modIndex) => {
                                    const stepNum = String(
                                        modIndex + 1,
                                    ).padStart(2, '0');
                                    const modTitle = mod.title ?? mod.title_bn;

                                    return (
                                        <section
                                            key={mod.module_key}
                                            id={mod.slug}
                                        >
                                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-2.5">
                                                    <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-xs font-medium text-zinc-700 tabular-nums dark:bg-zinc-800 dark:text-zinc-300">
                                                        {stepNum}
                                                    </span>
                                                    <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
                                                        {modTitle}
                                                    </h2>
                                                </div>
                                                <span className="font-mono text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                                    {formatNumber(
                                                        mod.verified_count,
                                                    )}
                                                    /
                                                    {formatNumber(
                                                        mod.total_count,
                                                    )}
                                                </span>
                                            </div>

                                            <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:divide-zinc-800/80 dark:border-zinc-800 dark:bg-zinc-900">
                                                {mod.lessons.map((lesson) => {
                                                    const lessonTitle =
                                                        lesson.title ??
                                                        lesson.title_bn;

                                                    if (
                                                        lesson.status ===
                                                            'verified' &&
                                                        lesson.url
                                                    ) {
                                                        return (
                                                            <li
                                                                key={
                                                                    lesson.lesson_key
                                                                }
                                                            >
                                                                <Link
                                                                    href={
                                                                        lesson.url
                                                                    }
                                                                    className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors duration-150 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                                                                >
                                                                    <div className="flex min-w-0 items-center gap-3">
                                                                        <CheckCircle2
                                                                            className="size-4 shrink-0 text-zinc-950 dark:text-zinc-100"
                                                                            aria-hidden="true"
                                                                        />
                                                                        <div className="min-w-0">
                                                                            <div className="flex items-baseline gap-2">
                                                                                <p className="truncate text-[15px] font-medium text-zinc-900 transition-colors group-hover:text-zinc-950 dark:text-zinc-100 dark:group-hover:text-white">
                                                                                    {
                                                                                        lessonTitle
                                                                                    }
                                                                                </p>
                                                                                {lesson.is_fallback && (
                                                                                    <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                                                                                        {t(
                                                                                            'sidebar.bangla_badge',
                                                                                        )}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500 dark:text-zinc-400">
                                                                                {(lesson.difficulty_label ??
                                                                                    lesson.difficulty_bn) && (
                                                                                    <span>
                                                                                        {lesson.difficulty_label ??
                                                                                            lesson.difficulty_bn}
                                                                                    </span>
                                                                                )}
                                                                                {lesson.framework_version && (
                                                                                    <>
                                                                                        <span aria-hidden="true">
                                                                                            ·
                                                                                        </span>
                                                                                        <span className="font-mono">
                                                                                            v
                                                                                            {
                                                                                                lesson.framework_version
                                                                                            }
                                                                                        </span>
                                                                                    </>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>

                                                                    <div className="flex shrink-0 items-center gap-3 text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                                                        {lesson.read_time_min && (
                                                                            <span className="hidden font-mono sm:inline">
                                                                                {t(
                                                                                    'article.min_short',
                                                                                    {
                                                                                        minutes:
                                                                                            formatNumber(
                                                                                                lesson.read_time_min,
                                                                                            ),
                                                                                    },
                                                                                )}
                                                                            </span>
                                                                        )}
                                                                        <ArrowRight className="size-4 text-zinc-400 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:text-zinc-950 dark:group-hover:text-white" />
                                                                    </div>
                                                                </Link>
                                                            </li>
                                                        );
                                                    }

                                                    return (
                                                        <li
                                                            key={
                                                                lesson.lesson_key
                                                            }
                                                            aria-disabled="true"
                                                            title={t(
                                                                'lesson.coming_soon',
                                                            )}
                                                            className="flex items-center justify-between gap-4 px-5 py-4 text-zinc-400 dark:text-zinc-500"
                                                        >
                                                            <div className="flex min-w-0 items-center gap-3">
                                                                <Lock
                                                                    className="size-3 shrink-0 text-zinc-400 dark:text-zinc-600"
                                                                    aria-hidden="true"
                                                                />
                                                                <span className="truncate text-[15px]">
                                                                    {
                                                                        lessonTitle
                                                                    }
                                                                </span>
                                                            </div>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </section>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </Container>
            </main>
        </>
    );
}
