import { router } from '@inertiajs/react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
    formatDhakaDateTime,
    LastUpdatedBadge,
} from '@/components/data/LastUpdatedBadge';
import { Container } from '@/components/kb/container';
import { SeoHead } from '@/components/kb/seo-head';
import {
    DURATION,
    EASE_ENTER,
    SlidingIndicator,
    SmoothCollapse,
    StaggerGroup,
    StaggerItem,
    useSafeReducedMotion,
} from '@/components/motion';
import { useLocale } from '@/hooks/use-locale';
import type { ReleasesPageProps } from '@/types/data';

export default function ReleasesPage({
    locale,
    seo,
    lastUpdated,
    framework,
    current,
    releases,
}: ReleasesPageProps) {
    const isEn = locale === 'en';
    const { localeUrl } = useLocale();
    const reducedMotion = useSafeReducedMotion();
    const [onlyBreaking, setOnlyBreaking] = useState(false);
    const [openBreaking, setOpenBreaking] = useState<Record<string, boolean>>(
        {},
    );
    const filterKey = `${framework}-${onlyBreaking}`;
    const initialFilterKeyRef = useRef(filterKey);
    const [hasFilterChanged, setHasFilterChanged] = useState(false);

    useEffect(() => {
        if (filterKey !== initialFilterKeyRef.current) {
            setHasFilterChanged(true);
        }
    }, [filterKey]);

    const setFramework = (fw: ReleasesPageProps['framework']) => {
        router.get(
            localeUrl('/releases'),
            fw === 'all' ? {} : { framework: fw },
            { preserveScroll: true, preserveState: true },
        );
    };

    const filteredReleases = onlyBreaking
        ? releases.filter((r) => r.breakingChanges.length > 0)
        : releases;

    const groupedByMonth: Record<string, typeof filteredReleases> = {};
    for (const rel of filteredReleases) {
        const monthKey = rel.releasedAt.slice(0, 7);
        if (!groupedByMonth[monthKey]) {
            groupedByMonth[monthKey] = [];
        }
        groupedByMonth[monthKey].push(rel);
    }

    return (
        <>
            <SeoHead seo={seo} />
            <Container className="py-10 sm:py-12">
                <header className="mb-8 space-y-4">
                    <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
                        {isEn
                            ? 'Releases timeline: every Laravel Rust and Laravel Go version'
                            : 'রিলিজ টাইমলাইন: Laravel Rust আর Laravel Go-র প্রতিটি version'}
                    </h1>
                    <p className="max-w-3xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {isEn
                            ? 'See when each version came out, what changed, and what to check before upgrading. Before 1.0, a new minor version may change the API, so read the upgrade guide.'
                            : 'কোন version কবে এসেছে, তাতে কী বদলেছে, আর upgrade করার আগে কী দেখতে হবে, সব এক জায়গায়। 1.0-এর আগে নতুন minor version-এ API বদলাতে পারে, তাই upgrade guide দেখে নাও।'}
                    </p>
                    <LastUpdatedBadge
                        lastUpdated={lastUpdated}
                        locale={locale}
                    />
                </header>

                {releases.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200 p-8 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                        {isEn
                            ? 'Release data has not been added yet.'
                            : 'রিলিজের তথ্য এখনো যোগ করা হয়নি।'}
                    </div>
                ) : (
                    <div className="space-y-10">
                        {/* Current versions */}
                        <StaggerGroup
                            as="section"
                            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
                        >
                            {(['laravel-rust', 'laravel-go'] as const).map(
                                (fw, idx) => {
                                    const entry = current[fw];
                                    if (!entry) return null;
                                    return (
                                        <StaggerItem
                                            key={fw}
                                            index={idx}
                                            className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="font-mono text-xs text-zinc-500">
                                                    {fw === 'laravel-rust'
                                                        ? 'Laravel Rust'
                                                        : 'Laravel Go'}
                                                </span>
                                                <span className="rounded border border-zinc-950 px-2 py-0.5 font-mono text-[10px] font-medium uppercase dark:border-white">
                                                    {entry.channel} · latest
                                                </span>
                                            </div>
                                            <div className="mt-2 font-mono text-2xl font-bold text-zinc-950 dark:text-white">
                                                v{entry.version}
                                            </div>
                                            <div className="mt-1 font-mono text-xs text-zinc-500">
                                                {formatDhakaDateTime(
                                                    entry.releasedAt,
                                                    locale,
                                                )}
                                            </div>
                                            {entry.links.upgradeGuide && (
                                                <a
                                                    href={
                                                        entry.links.upgradeGuide
                                                    }
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="mt-3 inline-flex items-center gap-1 font-mono text-xs underline"
                                                >
                                                    <span>Upgrade guide</span>
                                                    <ExternalLink className="size-3" />
                                                </a>
                                            )}
                                        </StaggerItem>
                                    );
                                },
                            )}
                        </StaggerGroup>

                        {/* Filters */}
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="inline-flex rounded-lg border border-zinc-200 p-0.5 dark:border-zinc-800">
                                {(
                                    [
                                        ['all', isEn ? 'All' : 'সব'],
                                        ['laravel-rust', 'Laravel Rust'],
                                        ['laravel-go', 'Laravel Go'],
                                    ] as const
                                ).map(([key, label]) => {
                                    const isActive = framework === key;
                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            aria-pressed={isActive}
                                            onClick={() => setFramework(key)}
                                            className={`relative isolate rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${
                                                isActive
                                                    ? 'text-white dark:text-zinc-950'
                                                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                            }`}
                                        >
                                            {isActive && (
                                                <SlidingIndicator layoutId="releases-framework" />
                                            )}
                                            <span className="relative z-10">
                                                {label}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            <label className="inline-flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                                <input
                                    type="checkbox"
                                    checked={onlyBreaking}
                                    onChange={(e) =>
                                        setOnlyBreaking(e.target.checked)
                                    }
                                />
                                <span>
                                    {isEn
                                        ? 'Has breaking changes'
                                        : 'শুধু breaking changes'}
                                </span>
                            </label>
                        </div>

                        {/* Timeline */}
                        <motion.div
                            key={hasFilterChanged ? filterKey : 'initial-list'}
                            initial={
                                hasFilterChanged && !reducedMotion
                                    ? { opacity: 0, y: 12 }
                                    : { opacity: 1, y: 0 }
                            }
                            animate={{
                                opacity: 1,
                                y: 0,
                                transition: reducedMotion
                                    ? { duration: 0 }
                                    : {
                                          duration: DURATION.listChange,
                                          ease: EASE_ENTER,
                                      },
                            }}
                            className="space-y-8"
                        >
                            {(() => {
                                let visualIndex = 0;
                                return Object.entries(groupedByMonth).map(
                                    ([month, entries]) => (
                                        <section
                                            key={month}
                                            className="space-y-4"
                                        >
                                            <h2 className="border-b border-zinc-200 pb-2 font-mono text-sm font-semibold text-zinc-500 dark:border-zinc-800">
                                                {month}
                                            </h2>
                                            <StaggerGroup className="space-y-4">
                                                {entries.map((rel) => {
                                                    const key = `${rel.framework}-${rel.version}`;
                                                    const isBreakingOpen =
                                                        Boolean(
                                                            openBreaking[key],
                                                        );
                                                    const panelId = `breaking-${key}`;
                                                    const itemIdx = visualIndex;
                                                    visualIndex += 1;

                                                    return (
                                                        <StaggerItem
                                                            as="article"
                                                            key={key}
                                                            index={
                                                                hasFilterChanged
                                                                    ? 0
                                                                    : itemIdx
                                                            }
                                                            className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800"
                                                        >
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <span className="font-mono text-lg font-bold text-zinc-950 dark:text-white">
                                                                        v
                                                                        {
                                                                            rel.version
                                                                        }
                                                                    </span>
                                                                    <span className="rounded border border-zinc-300 px-2 py-0.5 font-mono text-xs dark:border-zinc-700">
                                                                        {rel.framework ===
                                                                        'laravel-rust'
                                                                            ? 'Laravel Rust'
                                                                            : 'Laravel Go'}
                                                                    </span>
                                                                    <span className="rounded border border-zinc-200 px-2 py-0.5 font-mono text-[11px] text-zinc-500 dark:border-zinc-800">
                                                                        {
                                                                            rel.channel
                                                                        }
                                                                    </span>
                                                                    {rel.isLatest && (
                                                                        <span className="rounded bg-zinc-950 px-2 py-0.5 font-mono text-[10px] font-medium text-white uppercase dark:bg-white dark:text-zinc-950">
                                                                            latest
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <span className="font-mono text-xs text-zinc-500">
                                                                    {formatDhakaDateTime(
                                                                        rel.releasedAt,
                                                                        locale,
                                                                    )}
                                                                </span>
                                                            </div>

                                                            {!rel.changesVerified && (
                                                                <p className="mt-2 font-mono text-xs text-zinc-500">
                                                                    {isEn
                                                                        ? 'Note: Published on crates.io without a matching git tag; changes are not verified from source.'
                                                                        : 'নোট: crates.io-তে প্রকাশিত হলেও এর বিপরীতে git tag নেই; পরিবর্তন source থেকে যাচাই করা যায়নি।'}
                                                                </p>
                                                            )}

                                                            {rel.needsSummary ||
                                                            rel.highlights
                                                                .length ===
                                                                0 ? (
                                                                <p className="mt-3 text-sm text-zinc-500">
                                                                    {isEn
                                                                        ? 'Change summary coming soon.'
                                                                        : 'পরিবর্তনের সারাংশ শিগগিরই যোগ হবে।'}
                                                                </p>
                                                            ) : (
                                                                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
                                                                    {rel.highlights.map(
                                                                        (
                                                                            h,
                                                                            i,
                                                                        ) => (
                                                                            <li
                                                                                key={
                                                                                    i
                                                                                }
                                                                            >
                                                                                {
                                                                                    h
                                                                                }
                                                                            </li>
                                                                        ),
                                                                    )}
                                                                </ul>
                                                            )}

                                                            {rel.breakingChanges
                                                                .length > 0 && (
                                                                <div className="mt-4">
                                                                    <button
                                                                        type="button"
                                                                        aria-expanded={
                                                                            isBreakingOpen
                                                                        }
                                                                        aria-controls={
                                                                            panelId
                                                                        }
                                                                        onClick={() =>
                                                                            setOpenBreaking(
                                                                                (
                                                                                    prev,
                                                                                ) => ({
                                                                                    ...prev,
                                                                                    [key]: !prev[
                                                                                        key
                                                                                    ],
                                                                                }),
                                                                            )
                                                                        }
                                                                        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 px-2.5 py-1 font-mono text-xs font-medium transition-colors duration-150 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
                                                                    >
                                                                        <span>
                                                                            Breaking
                                                                            changes
                                                                            (
                                                                            {
                                                                                rel
                                                                                    .breakingChanges
                                                                                    .length
                                                                            }
                                                                            )
                                                                        </span>
                                                                        <ChevronDown
                                                                            className={`size-3.5 transition-transform duration-200 ${
                                                                                isBreakingOpen
                                                                                    ? 'rotate-180'
                                                                                    : ''
                                                                            }`}
                                                                        />
                                                                    </button>

                                                                    <SmoothCollapse
                                                                        open={
                                                                            isBreakingOpen
                                                                        }
                                                                        id={
                                                                            panelId
                                                                        }
                                                                    >
                                                                        <div className="pt-2">
                                                                            <ul className="list-disc space-y-1 rounded-lg border border-zinc-200 bg-zinc-50 p-3 pl-7 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                                                                                {rel.breakingChanges.map(
                                                                                    (
                                                                                        b,
                                                                                        i,
                                                                                    ) => (
                                                                                        <li
                                                                                            key={
                                                                                                i
                                                                                            }
                                                                                        >
                                                                                            {
                                                                                                b
                                                                                            }
                                                                                        </li>
                                                                                    ),
                                                                                )}
                                                                            </ul>
                                                                        </div>
                                                                    </SmoothCollapse>
                                                                </div>
                                                            )}

                                                            <div className="mt-4 flex flex-wrap gap-4 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                                                                {rel.links
                                                                    .source && (
                                                                    <a
                                                                        href={
                                                                            rel
                                                                                .links
                                                                                .source
                                                                        }
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="inline-flex items-center gap-1 underline"
                                                                    >
                                                                        <span>
                                                                            Source
                                                                        </span>
                                                                        <ExternalLink className="size-3" />
                                                                    </a>
                                                                )}
                                                                {rel.links
                                                                    .compare && (
                                                                    <a
                                                                        href={
                                                                            rel
                                                                                .links
                                                                                .compare
                                                                        }
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="inline-flex items-center gap-1 underline"
                                                                    >
                                                                        <span>
                                                                            Compare
                                                                        </span>
                                                                        <ExternalLink className="size-3" />
                                                                    </a>
                                                                )}
                                                                {rel.links
                                                                    .changelog && (
                                                                    <a
                                                                        href={
                                                                            rel
                                                                                .links
                                                                                .changelog
                                                                        }
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="inline-flex items-center gap-1 underline"
                                                                    >
                                                                        <span>
                                                                            CHANGELOG
                                                                        </span>
                                                                        <ExternalLink className="size-3" />
                                                                    </a>
                                                                )}
                                                                {rel.links
                                                                    .package && (
                                                                    <a
                                                                        href={
                                                                            rel
                                                                                .links
                                                                                .package
                                                                        }
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="inline-flex items-center gap-1 underline"
                                                                    >
                                                                        <span>
                                                                            {rel.framework ===
                                                                            'laravel-rust'
                                                                                ? 'crates.io'
                                                                                : 'pkg.go.dev'}
                                                                        </span>
                                                                        <ExternalLink className="size-3" />
                                                                    </a>
                                                                )}
                                                            </div>
                                                        </StaggerItem>
                                                    );
                                                })}
                                            </StaggerGroup>
                                        </section>
                                    ),
                                );
                            })()}
                        </motion.div>
                    </div>
                )}
            </Container>
        </>
    );
}
