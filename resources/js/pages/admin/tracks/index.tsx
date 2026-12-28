import { Head, router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, Lock } from 'lucide-react';
import { useState } from 'react';
import { toBanglaDigits } from '@/components/kb/track-accent';

type AdminLesson = {
    id: number;
    lesson_key: string;
    title_bn: string;
    curriculum_status: string;
    sort_order: number;
    article_id: number | null;
};

type AdminModule = {
    id: number;
    module_key: string;
    title_bn: string;
    sort_order: number;
    lessons: AdminLesson[];
};

type AdminTrack = {
    id: number;
    slug: string;
    title_bn: string;
    title_en: string;
    is_visible: boolean;
    modules: AdminModule[];
};

export default function AdminTracksIndex({
    tracks = [],
}: {
    tracks?: AdminTrack[];
}) {
    const [expandedModule, setExpandedModule] = useState<number | null>(null);

    const moveModule = (modules: AdminModule[], index: number, dir: -1 | 1) => {
        const target = index + dir;
        if (target < 0 || target >= modules.length) {
            return;
        }
        const reordered = [...modules];
        const [item] = reordered.splice(index, 1);
        if (!item) return;
        reordered.splice(target, 0, item);

        router.patch(
            '/admin/modules/reorder',
            { ids: reordered.map((m) => m.id) },
            { preserveScroll: true },
        );
    };

    const moveLesson = (lessons: AdminLesson[], index: number, dir: -1 | 1) => {
        const target = index + dir;
        if (target < 0 || target >= lessons.length) {
            return;
        }
        const reordered = [...lessons];
        const [item] = reordered.splice(index, 1);
        if (!item) return;
        reordered.splice(target, 0, item);

        router.patch(
            '/admin/lessons/reorder',
            { ids: reordered.map((l) => l.id) },
            { preserveScroll: true },
        );
    };

    return (
        <>
            <Head title="ট্র্যাক ও মডিউল | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-8">
                <header className="border-b border-border pb-4">
                    <h1 className="text-2xl font-semibold text-foreground">
                        ট্র্যাক, মডিউল ও লেসন অর্ডারিং
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        উপর/নিচ বাটন দিয়ে মডিউল ও লেসনের ক্রম সাজাও। এই ক্রম পরবর্তী
                        kb:sync-এও সংরক্ষিত থাকে।
                    </p>
                </header>

                {tracks.map((track) => (
                    <section
                        key={track.id}
                        className="rounded-xl border border-zinc-200 bg-white shadow-none dark:border-zinc-800 dark:bg-zinc-900"
                    >
                        <div className="flex items-center justify-between border-b border-border bg-secondary/40 px-5 py-4">
                            <div>
                                <h2 className="text-lg font-semibold text-foreground">
                                    {track.title_bn}
                                </h2>
                                <p className="font-mono text-xs text-muted-foreground">
                                    {track.slug} ·{' '}
                                    {toBanglaDigits(track.modules.length)} মডিউল
                                </p>
                            </div>
                        </div>

                        <ul className="divide-y divide-border">
                            {track.modules.map((mod, mIdx) => {
                                const isOpen = expandedModule === mod.id;

                                return (
                                    <li key={mod.id} className="p-4">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setExpandedModule(
                                                        isOpen ? null : mod.id,
                                                    )
                                                }
                                                className="text-left font-semibold text-foreground hover:text-primary"
                                            >
                                                {toBanglaDigits(mIdx + 1)}.{' '}
                                                {mod.title_bn}{' '}
                                                <span className="font-mono text-xs text-muted-foreground">
                                                    (
                                                    {toBanglaDigits(
                                                        mod.lessons.length,
                                                    )}{' '}
                                                    লেসন)
                                                </span>
                                            </button>

                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    disabled={mIdx === 0}
                                                    onClick={() =>
                                                        moveModule(
                                                            track.modules,
                                                            mIdx,
                                                            -1,
                                                        )
                                                    }
                                                    aria-label={`${mod.title_bn} উপরে নাও`}
                                                    className="inline-flex size-8 items-center justify-center rounded border border-border bg-background hover:border-primary disabled:opacity-40"
                                                >
                                                    <ArrowUp className="size-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={
                                                        mIdx ===
                                                        track.modules.length - 1
                                                    }
                                                    onClick={() =>
                                                        moveModule(
                                                            track.modules,
                                                            mIdx,
                                                            1,
                                                        )
                                                    }
                                                    aria-label={`${mod.title_bn} নিচে নাও`}
                                                    className="inline-flex size-8 items-center justify-center rounded border border-border bg-background hover:border-primary disabled:opacity-40"
                                                >
                                                    <ArrowDown className="size-3.5" />
                                                </button>
                                            </div>
                                        </div>

                                        {isOpen && (
                                            <ul className="mt-3 space-y-1.5 border-l border-border pl-4">
                                                {mod.lessons.map(
                                                    (lesson, lIdx) => (
                                                        <li
                                                            key={lesson.id}
                                                            className="flex items-center justify-between gap-2 rounded border border-border bg-background px-3 py-2 text-xs"
                                                        >
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-mono text-muted-foreground">
                                                                    {lIdx + 1}.
                                                                </span>
                                                                <span className="font-medium text-foreground">
                                                                    {
                                                                        lesson.title_bn
                                                                    }
                                                                </span>
                                                                {lesson.curriculum_status ===
                                                                    'planned' && (
                                                                    <span className="inline-flex items-center gap-1 rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px]">
                                                                        <Lock className="size-2.5" />
                                                                        শীঘ্রই
                                                                        আসছে
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-1">
                                                                <button
                                                                    type="button"
                                                                    disabled={
                                                                        lIdx ===
                                                                        0
                                                                    }
                                                                    onClick={() =>
                                                                        moveLesson(
                                                                            mod.lessons,
                                                                            lIdx,
                                                                            -1,
                                                                        )
                                                                    }
                                                                    aria-label={`${lesson.title_bn} উপরে নাও`}
                                                                    className="inline-flex size-7 items-center justify-center rounded border border-border hover:border-primary disabled:opacity-40"
                                                                >
                                                                    <ArrowUp className="size-3" />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    disabled={
                                                                        lIdx ===
                                                                        mod
                                                                            .lessons
                                                                            .length -
                                                                            1
                                                                    }
                                                                    onClick={() =>
                                                                        moveLesson(
                                                                            mod.lessons,
                                                                            lIdx,
                                                                            1,
                                                                        )
                                                                    }
                                                                    aria-label={`${lesson.title_bn} নিচে নাও`}
                                                                    className="inline-flex size-7 items-center justify-center rounded border border-border hover:border-primary disabled:opacity-40"
                                                                >
                                                                    <ArrowDown className="size-3" />
                                                                </button>
                                                            </div>
                                                        </li>
                                                    ),
                                                )}
                                            </ul>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                ))}
            </div>
        </>
    );
}
