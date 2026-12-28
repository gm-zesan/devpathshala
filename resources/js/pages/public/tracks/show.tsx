import { Link } from '@inertiajs/react';
import { ArrowRight, Clock, Lock } from 'lucide-react';
import { CurriculumSidebar } from '@/components/kb/curriculum-sidebar';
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

            <div className="mx-auto flex w-full max-w-[1440px] flex-col lg:flex-row">
                <CurriculumSidebar track={track} />

                <main className="min-w-0 flex-1 px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
                    <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-none sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span className="font-mono uppercase">
                                {track.slug}
                            </span>
                            <span className="font-mono">
                                {toBanglaDigits(track.verified_count)} /{' '}
                                {toBanglaDigits(track.total_count)} লেসন প্রস্তুত (
                                {toBanglaDigits(percent)}%)
                            </span>
                        </div>

                        <h1 className="mt-3 text-3xl leading-[1.25] font-semibold text-foreground">
                            {track.title_bn}
                        </h1>
                        {track.description_bn && (
                            <p className="mt-3 max-w-[70ch] text-base leading-[1.8] text-muted-foreground">
                                {track.description_bn}
                            </p>
                        )}

                        <div className="mt-5 h-2 w-full max-w-md overflow-hidden rounded-full bg-secondary">
                            <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${percent}%` }}
                            />
                        </div>
                    </div>

                    <div className="mt-8 space-y-6">
                        {track.modules.map((mod, modIndex) => (
                            <section
                                key={mod.module_key}
                                id={mod.slug}
                                className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none sm:p-6 dark:border-zinc-800 dark:bg-zinc-900"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                                    <div>
                                        <span className="font-mono text-xs text-muted-foreground">
                                            মডিউল {toBanglaDigits(modIndex + 1)}
                                        </span>
                                        <h2 className="text-xl font-semibold text-foreground">
                                            {mod.title_bn}
                                        </h2>
                                    </div>
                                    <span className="font-mono text-xs text-muted-foreground">
                                        {toBanglaDigits(mod.verified_count)}/
                                        {toBanglaDigits(mod.total_count)} প্রস্তুত
                                    </span>
                                </div>

                                <ul className="mt-4 divide-y divide-border">
                                    {mod.lessons.map((lesson) => {
                                        if (
                                            lesson.status === 'verified' &&
                                            lesson.url
                                        ) {
                                            return (
                                                <li
                                                    key={lesson.lesson_key}
                                                    className="py-3 first:pt-1 last:pb-1"
                                                >
                                                    <Link
                                                        href={lesson.url}
                                                        className="group flex flex-col justify-between gap-2 rounded-md p-2 transition-colors hover:bg-secondary/60 sm:flex-row sm:items-center"
                                                    >
                                                        <div>
                                                            <p className="font-semibold text-foreground group-hover:text-primary">
                                                                {
                                                                    lesson.title_bn
                                                                }
                                                            </p>
                                                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                                                {lesson.difficulty_bn && (
                                                                    <span>
                                                                        {
                                                                            lesson.difficulty_bn
                                                                        }
                                                                    </span>
                                                                )}
                                                                {lesson.framework_version && (
                                                                    <>
                                                                        <span>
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
                                                                        <span>
                                                                            ·
                                                                        </span>
                                                                        <span className="inline-flex items-center gap-1">
                                                                            <Clock className="size-3" />
                                                                            {toBanglaDigits(
                                                                                lesson.read_time_min,
                                                                            )}{' '}
                                                                            মিনিট
                                                                        </span>
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>

                                                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">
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
                                                className="flex flex-col justify-between gap-2 p-2 py-3 text-muted-foreground sm:flex-row sm:items-center"
                                            >
                                                <span>{lesson.title_bn}</span>
                                                <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded border border-border bg-secondary px-2 py-0.5 text-xs font-medium">
                                                    <Lock className="size-3" />
                                                    শীঘ্রই আসছে
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>
                        ))}
                    </div>
                </main>
            </div>
        </>
    );
}
