import { Link } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    Cpu,
    GitCompare,
    Lock,
    Terminal,
} from 'lucide-react';
import { SeoHead } from '@/components/kb/seo-head';
import { toBanglaDigits } from '@/components/kb/track-accent';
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
    const percent =
        track.total_count > 0
            ? Math.round((track.verified_count / track.total_count) * 100)
            : 0;

    const firstLessonUrl =
        track.modules
            .flatMap((mod) => mod.lessons)
            .find((lesson) => lesson.status === 'verified' && lesson.url)
            ?.url ?? null;

    return (
        <>
            <SeoHead seo={seo} />

            <main className="mx-auto w-full max-w-4xl px-6 pt-14 pb-20">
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

                    <h1 className="mt-5 text-3xl leading-[1.22] font-semibold tracking-tight text-zinc-950 sm:text-[38px] dark:text-white">
                        {track.title_bn}
                    </h1>
                    {track.description_bn && (
                        <p className="mt-3 max-w-[66ch] text-[16.5px] leading-[1.75] text-zinc-600 dark:text-zinc-400">
                            {track.description_bn}
                        </p>
                    )}

                    {/* Progress bar + tabular-nums counter */}
                    <div className="mt-6 max-w-md">
                        <div className="mb-2 flex items-center justify-between text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                            <span>ট্র্যাক অগ্রগতি</span>
                            <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
                                {toBanglaDigits(track.verified_count)}/
                                {toBanglaDigits(track.total_count)} সম্পূর্ণ (
                                {toBanglaDigits(percent)}%)
                            </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                            <div
                                className="h-full rounded-full bg-teal-600 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] dark:bg-teal-400"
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
                                <span>প্রথম গাইড থেকে শুরু করো</span>
                                <ArrowRight className="size-4" />
                            </Link>
                        </div>
                    )}
                </header>

                {/* Curriculum Roadmap */}
                <div className="space-y-10">
                    {track.modules.map((mod, modIndex) => {
                        const stepNum = String(modIndex + 1).padStart(2, '0');

                        return (
                            <section key={mod.module_key} id={mod.slug}>
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-2.5">
                                        <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-xs font-medium text-zinc-700 tabular-nums dark:bg-zinc-800 dark:text-zinc-300">
                                            {stepNum}
                                        </span>
                                        <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
                                            {mod.title_bn}
                                        </h2>
                                    </div>
                                    <span className="font-mono text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
                                        {toBanglaDigits(mod.verified_count)}/
                                        {toBanglaDigits(mod.total_count)}
                                    </span>
                                </div>

                                <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:divide-zinc-800/80 dark:border-zinc-800 dark:bg-zinc-900">
                                    {mod.lessons.map((lesson) => {
                                        if (
                                            lesson.status === 'verified' &&
                                            lesson.url
                                        ) {
                                            return (
                                                <li key={lesson.lesson_key}>
                                                    <Link
                                                        href={lesson.url}
                                                        className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors duration-150 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                                                    >
                                                        <div className="flex min-w-0 items-center gap-3">
                                                            <CheckCircle2
                                                                className="size-4 shrink-0 text-teal-600 dark:text-teal-400"
                                                                aria-hidden="true"
                                                            />
                                                            <div className="min-w-0">
                                                                <p className="truncate text-[15px] font-medium text-zinc-900 transition-colors group-hover:text-teal-700 dark:text-zinc-100 dark:group-hover:text-teal-400">
                                                                    {
                                                                        lesson.title_bn
                                                                    }
                                                                </p>
                                                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-zinc-500 dark:text-zinc-400">
                                                                    {lesson.difficulty_bn && (
                                                                        <span>
                                                                            {
                                                                                lesson.difficulty_bn
                                                                            }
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
                                                                    {toBanglaDigits(
                                                                        lesson.read_time_min,
                                                                    )}{' '}
                                                                    মি.
                                                                </span>
                                                            )}
                                                            <ArrowRight className="size-4 text-zinc-400 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:text-teal-700 dark:group-hover:text-teal-400" />
                                                        </div>
                                                    </Link>
                                                </li>
                                            );
                                        }

                                        return (
                                            <li
                                                key={lesson.lesson_key}
                                                aria-disabled="true"
                                                title="শীঘ্রই আসছে"
                                                className="flex items-center justify-between gap-4 px-5 py-4 text-zinc-400 dark:text-zinc-500"
                                            >
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <Lock
                                                        className="size-3 shrink-0 text-zinc-400 dark:text-zinc-600"
                                                        aria-hidden="true"
                                                    />
                                                    <span className="truncate text-[15px]">
                                                        {lesson.title_bn}
                                                    </span>
                                                </div>
                                                <span className="sr-only">
                                                    শীঘ্রই আসছে
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>
                        );
                    })}
                </div>
            </main>
        </>
    );
}
