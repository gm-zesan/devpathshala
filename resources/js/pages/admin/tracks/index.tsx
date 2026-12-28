import { Head, router } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    ChevronDown,
    FolderTree,
    Lock,
    Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toBanglaDigits } from '@/components/kb/track-accent';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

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
    const [selectedTrack, setSelectedTrack] = useState<string>('__all__');
    const [query, setQuery] = useState('');

    const filteredTracks = useMemo(() => {
        const needle = query.trim().toLowerCase();

        return tracks
            .filter(
                (t) => selectedTrack === '__all__' || t.slug === selectedTrack,
            )
            .map((track) => {
                if (!needle) {
                    return track;
                }

                return {
                    ...track,
                    modules: track.modules.filter(
                        (mod) =>
                            mod.title_bn.toLowerCase().includes(needle) ||
                            mod.lessons.some((l) =>
                                l.title_bn.toLowerCase().includes(needle),
                            ),
                    ),
                };
            })
            .filter((t) => t.modules.length > 0 || !needle);
    }, [tracks, selectedTrack, query]);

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

            <div className="space-y-6">
                <header>
                    <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                        ট্র্যাক, মডিউল ও লেসন অর্ডারিং
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        মডিউল ও লেসনের ক্রম সাজাও। এই ক্রম পরবর্তী kb:sync-এও সংরক্ষিত
                        থাকে।
                    </p>
                </header>

                {/* Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-zinc-400" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="মডিউল বা লেসন খুঁজুন..."
                            className="h-9 w-60 rounded-lg border border-zinc-200 bg-white pr-3 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-teal-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-teal-400"
                        />
                    </div>

                    <Select
                        value={selectedTrack}
                        onValueChange={setSelectedTrack}
                    >
                        <SelectTrigger className="h-9 w-44 rounded-lg border-zinc-200 bg-white text-xs dark:border-zinc-800 dark:bg-zinc-900">
                            <SelectValue placeholder="সব ট্র্যাক" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="__all__">সব ট্র্যাক</SelectItem>
                            {tracks.map((track) => (
                                <SelectItem key={track.slug} value={track.slug}>
                                    {track.title_bn}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {filteredTracks.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200/80 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
                        <FolderTree className="mx-auto size-6 text-zinc-400" />
                        <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            এই সার্চে কোনো মডিউল পাওয়া যায়নি।
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setQuery('');
                                setSelectedTrack('__all__');
                            }}
                            className="mt-4 inline-flex h-9 items-center rounded-lg bg-zinc-950 px-4 text-xs font-medium text-white hover:opacity-90 dark:bg-white dark:text-zinc-950"
                        >
                            ফিল্টার রিসেট করো
                        </button>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {filteredTracks.map((track) => (
                            <section
                                key={track.id}
                                className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/40"
                            >
                                <div className="flex items-center justify-between border-b border-zinc-200/80 bg-zinc-50/70 px-5 py-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
                                    <div>
                                        <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
                                            {track.title_bn}
                                        </h2>
                                        <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                                            {track.slug} ·{' '}
                                            {toBanglaDigits(
                                                track.modules.length,
                                            )}{' '}
                                            মডিউল
                                        </p>
                                    </div>
                                </div>

                                <ul className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                                    {track.modules.map((mod, mIdx) => {
                                        const isOpen =
                                            expandedModule === mod.id;

                                        return (
                                            <li
                                                key={mod.id}
                                                className="group px-5 py-3.5 transition-colors hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30"
                                            >
                                                <div className="flex flex-wrap items-center justify-between gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExpandedModule(
                                                                isOpen
                                                                    ? null
                                                                    : mod.id,
                                                            )
                                                        }
                                                        className="flex items-center gap-2.5 text-left text-sm font-medium text-zinc-900 hover:text-teal-700 dark:text-zinc-100 dark:hover:text-teal-400"
                                                    >
                                                        <ChevronDown
                                                            className={`size-4 text-zinc-400 transition-transform duration-150 ${
                                                                isOpen
                                                                    ? 'rotate-180'
                                                                    : ''
                                                            }`}
                                                        />
                                                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 tabular-nums dark:bg-zinc-800 dark:text-zinc-400">
                                                            {String(
                                                                mIdx + 1,
                                                            ).padStart(2, '0')}
                                                        </span>
                                                        <span>
                                                            {mod.title_bn}
                                                        </span>
                                                        <span className="font-mono text-xs text-zinc-500 tabular-nums">
                                                            (
                                                            {toBanglaDigits(
                                                                mod.lessons
                                                                    .length,
                                                            )}
                                                            )
                                                        </span>
                                                    </button>

                                                    <div className="flex items-center gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                mIdx === 0
                                                            }
                                                            onClick={() =>
                                                                moveModule(
                                                                    track.modules,
                                                                    mIdx,
                                                                    -1,
                                                                )
                                                            }
                                                            aria-label={`${mod.title_bn} উপরে নাও`}
                                                            className="inline-flex size-7 items-center justify-center rounded-md border border-zinc-200 bg-white hover:border-zinc-300 disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                                                        >
                                                            <ArrowUp className="size-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                mIdx ===
                                                                track.modules
                                                                    .length -
                                                                    1
                                                            }
                                                            onClick={() =>
                                                                moveModule(
                                                                    track.modules,
                                                                    mIdx,
                                                                    1,
                                                                )
                                                            }
                                                            aria-label={`${mod.title_bn} নিচে নাও`}
                                                            className="inline-flex size-7 items-center justify-center rounded-md border border-zinc-200 bg-white hover:border-zinc-300 disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                                                        >
                                                            <ArrowDown className="size-3.5" />
                                                        </button>
                                                    </div>
                                                </div>

                                                {isOpen && (
                                                    <div className="mt-3 overflow-hidden rounded-lg border border-zinc-200/80 bg-zinc-50/40 dark:border-zinc-800 dark:bg-zinc-950/40">
                                                        <ul className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                                                            {mod.lessons.map(
                                                                (
                                                                    lesson,
                                                                    lIdx,
                                                                ) => (
                                                                    <li
                                                                        key={
                                                                            lesson.id
                                                                        }
                                                                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                                                                    >
                                                                        <div className="flex min-w-0 items-center gap-2.5">
                                                                            <span
                                                                                className={`inline-block size-1.5 shrink-0 rounded-full ${
                                                                                    lesson.curriculum_status ===
                                                                                    'planned'
                                                                                        ? 'bg-zinc-400'
                                                                                        : 'bg-emerald-500'
                                                                                }`}
                                                                            />
                                                                            <span className="font-mono text-zinc-400 tabular-nums">
                                                                                {lIdx +
                                                                                    1}
                                                                                .
                                                                            </span>
                                                                            <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">
                                                                                {
                                                                                    lesson.title_bn
                                                                                }
                                                                            </span>
                                                                            {lesson.curriculum_status ===
                                                                                'planned' && (
                                                                                <Lock
                                                                                    className="size-3 shrink-0 text-zinc-400"
                                                                                    aria-label="শীঘ্রই আসছে"
                                                                                />
                                                                            )}
                                                                        </div>
                                                                        <div className="flex shrink-0 items-center gap-1">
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
                                                                                className="inline-flex size-6 items-center justify-center rounded border border-zinc-200 bg-white hover:border-zinc-300 disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900"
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
                                                                                className="inline-flex size-6 items-center justify-center rounded border border-zinc-200 bg-white hover:border-zinc-300 disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900"
                                                                            >
                                                                                <ArrowDown className="size-3" />
                                                                            </button>
                                                                        </div>
                                                                    </li>
                                                                ),
                                                            )}
                                                        </ul>
                                                    </div>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}
