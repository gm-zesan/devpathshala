import { Link } from '@inertiajs/react';
import { ChevronDown, ChevronRight, Lock, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useLocale } from '@/hooks/use-locale';
import type { NavigationTrack } from '@/types/kb';

function SidebarModuleList({
    track,
    currentSlug,
    onNavigate,
}: {
    track: NavigationTrack;
    currentSlug?: string;
    onNavigate?: () => void;
}) {
    const { t } = useLocale();

    const initialOpen = new Set<string>();
    for (const mod of track.modules) {
        if (mod.lessons.some((l) => l.slug === currentSlug)) {
            initialOpen.add(mod.module_key);
        }
    }
    if (initialOpen.size === 0 && track.modules[0]) {
        initialOpen.add(track.modules[0].module_key);
    }

    const [openModules, setOpenModules] = useState<Set<string>>(initialOpen);

    const toggleModule = (key: string) => {
        setOpenModules((prev) => {
            const next = new Set(prev);
            if (next.has(key)) {
                next.delete(key);
            } else {
                next.add(key);
            }
            return next;
        });
    };

    const trackTitle = track.title ?? track.title_bn;

    return (
        <nav aria-label={t('sidebar.curriculum_aria', { track: trackTitle })}>
            <div className="space-y-1.5">
                {track.modules.map((mod) => {
                    const isOpen = openModules.has(mod.module_key);
                    const verifiedLessons = mod.lessons.filter(
                        (l) => l.status === 'verified' && l.url,
                    );
                    const plannedLessons = mod.lessons.filter(
                        (l) => l.status !== 'verified' || !l.url,
                    );
                    const modTitle = mod.title ?? mod.title_bn;

                    return (
                        <div key={mod.module_key}>
                            <button
                                type="button"
                                onClick={() => toggleModule(mod.module_key)}
                                aria-expanded={isOpen}
                                className="flex w-full items-center justify-between gap-2 rounded-md py-1.5 text-left text-[13px] font-medium text-zinc-900 transition-colors hover:text-zinc-950 dark:text-zinc-100 dark:hover:text-white"
                            >
                                <span className="truncate">{modTitle}</span>
                                {isOpen ? (
                                    <ChevronDown className="size-3.5 shrink-0 text-zinc-400" />
                                ) : (
                                    <ChevronRight className="size-3.5 shrink-0 text-zinc-400" />
                                )}
                            </button>

                            {isOpen && (
                                <ul className="mt-1 mb-3 space-y-0.5 pl-2.5">
                                    {verifiedLessons.map((lesson) => {
                                        const isActive =
                                            currentSlug === lesson.slug;
                                        const lessonTitle =
                                            lesson.title ?? lesson.title_bn;

                                        return (
                                            <li key={lesson.lesson_key}>
                                                <Link
                                                    href={lesson.url!}
                                                    onClick={onNavigate}
                                                    aria-current={
                                                        isActive
                                                            ? 'page'
                                                            : undefined
                                                    }
                                                    title={lessonTitle}
                                                    className={`flex items-baseline justify-between gap-2 rounded-md px-2 py-1 text-[13px] leading-snug transition-colors ${
                                                        isActive
                                                            ? 'font-medium text-zinc-950 dark:text-white'
                                                            : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
                                                    }`}
                                                >
                                                    <span className="line-clamp-1">
                                                        {lessonTitle}
                                                    </span>
                                                    {lesson.is_fallback && (
                                                        <span className="shrink-0 font-mono text-[10px] font-normal text-zinc-400 dark:text-zinc-500">
                                                            {t(
                                                                'sidebar.bangla_badge',
                                                            )}
                                                        </span>
                                                    )}
                                                </Link>
                                            </li>
                                        );
                                    })}

                                    {plannedLessons.map((lesson) => {
                                        const lessonTitle =
                                            lesson.title ?? lesson.title_bn;

                                        return (
                                            <li key={lesson.lesson_key}>
                                                <span
                                                    aria-disabled="true"
                                                    title={`${lessonTitle} (${t('lesson.coming_soon')})`}
                                                    className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12.5px] leading-snug text-zinc-400 dark:text-zinc-600"
                                                >
                                                    <Lock
                                                        className="size-3 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                    <span className="line-clamp-1">
                                                        {lessonTitle}
                                                    </span>
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>
                    );
                })}
            </div>
        </nav>
    );
}

export function CurriculumSidebar({
    track,
    currentSlug,
}: {
    track?: NavigationTrack;
    currentSlug?: string;
}) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const { t } = useLocale();

    if (!track) {
        return null;
    }

    const trackTitle = track.title ?? track.title_bn;

    return (
        <>
            {/* Mobile curriculum drawer button */}
            <div className="pt-4 lg:hidden">
                <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-sm font-medium text-zinc-900 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-700"
                >
                    <Menu className="size-4" />
                    <span>
                        {t('sidebar.curriculum')} ({trackTitle})
                    </span>
                </button>
            </div>

            {mobileOpen && (
                <div
                    className="fixed inset-0 z-50 flex lg:hidden"
                    role="dialog"
                    aria-modal="true"
                    aria-label={t('sidebar.curriculum')}
                >
                    <div
                        className="fixed inset-0 bg-black/50"
                        onClick={() => setMobileOpen(false)}
                    />
                    <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col overflow-hidden border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
                        <div className="flex shrink-0 items-center justify-between border-b border-zinc-200/80 px-5 py-3.5 dark:border-zinc-800">
                            <span className="text-sm font-semibold">
                                {t('sidebar.curriculum')}
                            </span>
                            <button
                                type="button"
                                onClick={() => setMobileOpen(false)}
                                aria-label={t('sidebar.close')}
                                className="inline-flex size-10 items-center justify-center rounded-md border border-zinc-200 text-zinc-900 dark:border-zinc-800 dark:text-zinc-100"
                            >
                                <X className="size-4" />
                            </button>
                        </div>
                        <div className="docs-scrollbar flex-1 overflow-y-auto px-5 py-4">
                            <SidebarModuleList
                                track={track}
                                currentSlug={currentSlug}
                                onNavigate={() => setMobileOpen(false)}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Desktop sticky sidebar */}
            <aside className="hidden lg:block lg:w-[248px] lg:shrink-0 lg:border-r lg:border-zinc-200/80 dark:lg:border-zinc-800">
                <div className="docs-scrollbar sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto py-8 pr-4">
                    <SidebarModuleList
                        track={track}
                        currentSlug={currentSlug}
                    />
                </div>
            </aside>
        </>
    );
}
