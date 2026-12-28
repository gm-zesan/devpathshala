import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { SeoHead } from '@/components/kb/seo-head';
import { toBanglaDigits } from '@/components/kb/track-accent';
import type { NavigationTrack, SeoProps } from '@/types/kb';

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

    return (
        <>
            <SeoHead seo={seo} />

            <main className="mx-auto w-full max-w-4xl px-6 py-12 lg:py-16">
                <header>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <span className="font-mono uppercase">
                            {track.slug}
                        </span>
                        <span className="font-mono">
                            {toBanglaDigits(track.verified_count)} /{' '}
                            {toBanglaDigits(track.total_count)} লেসন প্রস্তুত (
                            {toBanglaDigits(percent)}%)
                        </span>
                    </div>

                    <h1 className="mt-3 text-3xl leading-[1.25] font-semibold tracking-tight text-zinc-950 sm:text-[34px] dark:text-white">
                        {track.title_bn}
                    </h1>
                    {track.description_bn && (
                        <p className="mt-3 max-w-[70ch] text-base leading-[1.8] text-zinc-600 dark:text-zinc-400">
                            {track.description_bn}
                        </p>
                    )}

                    <div className="mt-6 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                        <div
                            className="h-full rounded-full bg-teal-600 transition-all dark:bg-teal-400"
                            style={{ width: `${percent}%` }}
                        />
                    </div>
                </header>

                <div className="mt-12 space-y-10">
                    {track.modules.map((mod, modIndex) => {
                        const moduleNumber = toBanglaDigits(
                            String(modIndex + 1).padStart(2, '0'),
                        );

                        return (
                            <section key={mod.module_key} id={mod.slug}>
                                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                                    <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
                                        <span className="font-mono text-sm font-medium text-zinc-400 dark:text-zinc-500">
                                            {moduleNumber} ·{' '}
                                        </span>
                                        {mod.title_bn}
                                    </h2>
                                    <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                                        {toBanglaDigits(mod.verified_count)}/
                                        {toBanglaDigits(mod.total_count)} প্রস্তুত
                                    </span>
                                </div>

                                <ul className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
                                    {mod.lessons.map((lesson) => {
                                        if (
                                            lesson.status === 'verified' &&
                                            lesson.url
                                        ) {
                                            return (
                                                <li key={lesson.lesson_key}>
                                                    <Link
                                                        href={lesson.url}
                                                        className="group flex flex-col justify-between gap-2 px-5 py-4 transition-colors hover:bg-zinc-50/80 sm:flex-row sm:items-center dark:hover:bg-zinc-800/40"
                                                    >
                                                        <div className="min-w-0">
                                                            <p className="text-[15px] font-medium text-zinc-900 transition-colors group-hover:text-primary dark:text-zinc-100">
                                                                {
                                                                    lesson.title_bn
                                                                }
                                                            </p>
                                                            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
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
                                                                {lesson.read_time_min && (
                                                                    <>
                                                                        <span aria-hidden="true">
                                                                            ·
                                                                        </span>
                                                                        <span>
                                                                            {toBanglaDigits(
                                                                                lesson.read_time_min,
                                                                            )}{' '}
                                                                            মিনিট
                                                                        </span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
                                                            <span>পড়ো</span>
                                                            <ArrowRight className="size-3.5" />
                                                        </span>
                                                    </Link>
                                                </li>
                                            );
                                        }

                                        return (
                                            <li
                                                key={lesson.lesson_key}
                                                aria-disabled="true"
                                                className="flex flex-col justify-between gap-2 px-5 py-4 text-zinc-400 sm:flex-row sm:items-center dark:text-zinc-500"
                                            >
                                                <span className="text-[15px]">
                                                    {lesson.title_bn}
                                                </span>
                                                <span className="shrink-0 text-xs text-zinc-400 dark:text-zinc-500">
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
