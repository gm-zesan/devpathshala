import { Head, router } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowUp,
    ChevronDown,
    Eye,
    EyeOff,
    FolderTree,
    Lock,
    Search,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { SlidingIndicator } from '@/components/motion';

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

type TrackTab = {
    id: number;
    slug: string;
    title_bn: string;
    title_en: string;
    is_visible: boolean;
    modules_count: number;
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
    trackTabs = [],
    activeTrack = null,
}: {
    trackTabs?: TrackTab[];
    activeTrack?: AdminTrack | null;
}) {
    const [expandedModule, setExpandedModule] = useState<number | null>(null);
    const [query, setQuery] = useState('');

    const visibleModules = useMemo(() => {
        if (!activeTrack) {
            return [];
        }

        const needle = query.trim().toLowerCase();
        if (!needle) {
            return activeTrack.modules;
        }

        return activeTrack.modules.filter(
            (mod) =>
                mod.title_bn.toLowerCase().includes(needle) ||
                mod.lessons.some((l) =>
                    l.title_bn.toLowerCase().includes(needle),
                ),
        );
    }, [activeTrack, query]);

    const selectTrackTab = (slug: string) => {
        setExpandedModule(null);
        setQuery('');
        router.get(
            '/admin/tracks',
            { track: slug },
            { preserveState: true, replace: true },
        );
    };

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
            <Head title="Tracks & Modules | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header>
                    <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                        Tracks, Modules & Lesson Ordering
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        Switch between tracks using tabs and reorder modules or
                        lessons. Order is preserved across kb:sync runs.
                    </p>
                </header>

                {/* Track Tabs + Search Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                        role="tablist"
                        aria-label="Tracks"
                        className="inline-flex flex-wrap items-center rounded-lg bg-zinc-100/80 p-1 dark:bg-zinc-900"
                    >
                        {trackTabs.map((tab) => {
                            const active = activeTrack?.slug === tab.slug;

                            return (
                                <button
                                    key={tab.slug}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => selectTrackTab(tab.slug)}
                                    className={`relative isolate inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                                        active
                                            ? 'text-zinc-950 dark:text-white'
                                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    {active && (
                                        <SlidingIndicator
                                            layoutId="admin-tracks-tab"
                                            variant="surface"
                                        />
                                    )}
                                    <span className="relative z-10">
                                        {tab.title_en || tab.title_bn}
                                    </span>
                                    <span className="relative z-10 font-mono text-[11px] text-zinc-400 tabular-nums dark:text-zinc-500">
                                        {tab.modules_count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-zinc-400" />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search modules or lessons..."
                            className="h-9 w-60 rounded-lg border border-zinc-200 bg-white pr-3 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-950 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-white"
                        />
                    </div>
                </div>

                {!activeTrack || visibleModules.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200/80 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900/40">
                        <FolderTree className="mx-auto size-6 text-zinc-400" />
                        <p className="mt-3 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            No modules found for this track.
                        </p>
                        {query && (
                            <button
                                type="button"
                                onClick={() => setQuery('')}
                                className="mt-4 inline-flex h-9 items-center rounded-lg bg-zinc-950 px-4 text-xs font-medium text-white hover:opacity-90 dark:bg-white dark:text-zinc-950"
                            >
                                Clear search
                            </button>
                        )}
                    </div>
                ) : (
                    <section className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/40">
                        <div className="flex items-center justify-between border-b border-zinc-200/80 bg-zinc-50/70 px-5 py-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
                            <div>
                                <h2 className="text-sm font-semibold text-zinc-950 dark:text-white">
                                    {activeTrack.title_bn}
                                </h2>
                                <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                                    {activeTrack.slug} · {visibleModules.length}{' '}
                                    modules
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    router.patch(
                                        `/admin/tracks/${activeTrack.id}/visibility`,
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-600"
                            >
                                {activeTrack.is_visible ? (
                                    <>
                                        <Eye className="size-3.5 text-[#16A34A]" />
                                        <span>Visible</span>
                                    </>
                                ) : (
                                    <>
                                        <EyeOff className="size-3.5 text-zinc-400" />
                                        <span>Hidden</span>
                                    </>
                                )}
                            </button>
                        </div>

                        <ul className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
                            {visibleModules.map((mod, mIdx) => {
                                const isOpen = expandedModule === mod.id;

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
                                                        isOpen ? null : mod.id,
                                                    )
                                                }
                                                className="flex items-center gap-2.5 text-left text-sm font-medium text-zinc-900 hover:underline dark:text-zinc-100"
                                            >
                                                <ChevronDown
                                                    className={`size-4 text-zinc-400 transition-transform duration-150 ${
                                                        isOpen
                                                            ? 'rotate-180'
                                                            : ''
                                                    }`}
                                                />
                                                <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600 tabular-nums dark:bg-zinc-800 dark:text-zinc-400">
                                                    {String(mIdx + 1).padStart(
                                                        2,
                                                        '0',
                                                    )}
                                                </span>
                                                <span>{mod.title_bn}</span>
                                                <span className="font-mono text-xs text-zinc-500 tabular-nums">
                                                    ({mod.lessons.length})
                                                </span>
                                            </button>

                                            <div className="flex items-center gap-1 opacity-60 transition-opacity group-hover:opacity-100">
                                                <button
                                                    type="button"
                                                    disabled={mIdx === 0}
                                                    onClick={() =>
                                                        moveModule(
                                                            activeTrack.modules,
                                                            mIdx,
                                                            -1,
                                                        )
                                                    }
                                                    aria-label={`Move ${mod.title_bn} up`}
                                                    className="inline-flex size-7 items-center justify-center rounded-md border border-zinc-200 bg-white hover:border-zinc-300 disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                                                >
                                                    <ArrowUp className="size-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={
                                                        mIdx ===
                                                        activeTrack.modules
                                                            .length -
                                                            1
                                                    }
                                                    onClick={() =>
                                                        moveModule(
                                                            activeTrack.modules,
                                                            mIdx,
                                                            1,
                                                        )
                                                    }
                                                    aria-label={`Move ${mod.title_bn} down`}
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
                                                        (lesson, lIdx) => (
                                                            <li
                                                                key={lesson.id}
                                                                className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                                                            >
                                                                <div className="flex min-w-0 items-center gap-2.5">
                                                                    <span
                                                                        className={`inline-block size-1.5 shrink-0 rounded-full ${
                                                                            lesson.curriculum_status ===
                                                                            'planned'
                                                                                ? 'bg-[#A1A1AA]'
                                                                                : 'bg-[#16A34A]'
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
                                                                            aria-label="Coming soon"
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
                                                                        aria-label={`Move ${lesson.title_bn} up`}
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
                                                                        aria-label={`Move ${lesson.title_bn} down`}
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
                )}
            </div>
        </>
    );
}
