import { Head, router } from '@inertiajs/react';
import { ChevronDown, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
    AnimatedNumber,
    DURATION,
    EASE_ENTER,
    SmoothCollapse,
    StaggerGroup,
    StaggerItem,
    useSafeReducedMotion,
} from '@/components/motion';

interface TargetSummary {
    target: 'stats' | 'releases' | 'news' | 'links';
    latestStatus: string | null;
    latestAt: string | null;
    lastSuccessAt: string | null;
    errorCount: number;
    message: string | null;
}

interface RefreshRunRow {
    id: number;
    target: string;
    trigger: string;
    status: string;
    startedAt: string;
    finishedAt: string | null;
    itemsCreated: number;
    itemsUpdated: number;
    requestsMade: number;
    rateLimitRemaining: number | null;
    message: string | null;
    errors: string[];
    triggeredBy: string | null;
}

export default function AdminDataOverview({
    targets,
    runs,
}: {
    targets: TargetSummary[];
    runs: RefreshRunRow[];
}) {
    const reducedMotion = useSafeReducedMotion();
    const [runningTarget, setRunningTarget] = useState<string | null>(null);
    const [expandedRun, setExpandedRun] = useState<Record<number, boolean>>({});
    const seenRunIdsRef = useRef<Set<number> | null>(null);
    const [newRunIds, setNewRunIds] = useState<Set<number>>(() => new Set());

    useEffect(() => {
        if (seenRunIdsRef.current === null) {
            seenRunIdsRef.current = new Set(runs.map((r) => r.id));
            return;
        }

        const newlyAdded = runs
            .filter((r) => !seenRunIdsRef.current?.has(r.id))
            .map((r) => r.id);

        if (newlyAdded.length > 0) {
            setNewRunIds(new Set(newlyAdded));
            for (const id of newlyAdded) {
                seenRunIdsRef.current.add(id);
            }
        }
    }, [runs]);

    const triggerRefresh = (target: string) => {
        setRunningTarget(target);
        router.post(
            `/admin/data/refresh/${target}`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setRunningTarget(null),
            },
        );
    };

    const plainInt = (n: number) => String(Math.round(n));

    return (
        <>
            <Head title="Data Pages Overview">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-8">
                <header>
                    <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                        Data Pages & Refresh Runs
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        Manage live API refreshes for Stats, Releases, News, and
                        Resource links.
                    </p>
                </header>

                <StaggerGroup
                    as="section"
                    className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                    {targets.map((item, idx) => {
                        const isRunning = runningTarget === item.target;
                        const statusKey = `${item.latestStatus ?? 'never-run'}-${item.latestAt ?? 'none'}`;
                        return (
                            <StaggerItem
                                key={item.target}
                                index={idx}
                                className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
                            >
                                <div>
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-xs font-semibold text-zinc-950 uppercase dark:text-white">
                                            {item.target}
                                        </span>
                                        <AnimatePresence
                                            mode="wait"
                                            initial={false}
                                        >
                                            <motion.span
                                                key={statusKey}
                                                initial={
                                                    reducedMotion
                                                        ? {
                                                              opacity: 1,
                                                              scale: 1,
                                                          }
                                                        : {
                                                              opacity: 0,
                                                              scale: 0.96,
                                                          }
                                                }
                                                animate={{
                                                    opacity: 1,
                                                    scale: 1,
                                                    transition: reducedMotion
                                                        ? { duration: 0 }
                                                        : {
                                                              duration:
                                                                  DURATION.color,
                                                              ease: EASE_ENTER,
                                                          },
                                                }}
                                                exit={
                                                    reducedMotion
                                                        ? {
                                                              opacity: 0,
                                                              transition: {
                                                                  duration: 0,
                                                              },
                                                          }
                                                        : {
                                                              opacity: 0,
                                                              scale: 0.96,
                                                              transition: {
                                                                  duration: 0.1,
                                                              },
                                                          }
                                                }
                                                className="rounded border border-zinc-200 px-2 py-0.5 font-mono text-[11px] text-zinc-600 dark:border-zinc-800 dark:text-zinc-400"
                                            >
                                                {item.latestStatus ??
                                                    'never run'}
                                            </motion.span>
                                        </AnimatePresence>
                                    </div>
                                    <p className="mt-2 text-xs text-zinc-500">
                                        Last success:{' '}
                                        <span className="font-mono">
                                            {item.lastSuccessAt
                                                ? item.lastSuccessAt.slice(
                                                      0,
                                                      19,
                                                  )
                                                : '-'}
                                        </span>
                                    </p>
                                    {item.errorCount > 0 && (
                                        <p className="mt-1 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                                            Errors:{' '}
                                            <AnimatedNumber
                                                value={item.errorCount}
                                                format={plainInt}
                                            />
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    disabled={runningTarget !== null}
                                    aria-busy={isRunning ? 'true' : undefined}
                                    onClick={() => triggerRefresh(item.target)}
                                    className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-900 transition-colors duration-150 hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
                                >
                                    <RefreshCw
                                        className={`size-3.5 ${
                                            isRunning
                                                ? 'animate-spin motion-reduce:animate-none'
                                                : ''
                                        }`}
                                    />
                                    <span>Refresh now</span>
                                </button>
                            </StaggerItem>
                        );
                    })}
                </StaggerGroup>

                <section className="space-y-3">
                    <h2 className="text-base font-semibold text-zinc-950 dark:text-white">
                        Recent Refresh Runs
                    </h2>

                    <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
                        <table className="w-full border-collapse text-left text-sm">
                            <thead>
                                <tr className="border-b border-zinc-200 font-mono text-xs text-zinc-500 dark:border-zinc-800">
                                    <th className="p-3">Target</th>
                                    <th className="p-3">Trigger</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Created / Updated</th>
                                    <th className="p-3">Started (UTC)</th>
                                    <th className="p-3">Errors</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-100 font-mono text-xs dark:divide-zinc-900">
                                {runs.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="p-6 text-center font-sans text-zinc-500"
                                        >
                                            No refresh runs recorded yet.
                                        </td>
                                    </tr>
                                ) : (
                                    runs.map((run) => {
                                        const isOpen = Boolean(
                                            expandedRun[run.id],
                                        );
                                        const isNew = newRunIds.has(run.id);
                                        const errorPanelId = `run-errors-${run.id}`;

                                        return (
                                            <motion.tr
                                                key={run.id}
                                                initial={
                                                    isNew && !reducedMotion
                                                        ? { opacity: 0, y: -4 }
                                                        : false
                                                }
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={
                                                    reducedMotion
                                                        ? { duration: 0 }
                                                        : {
                                                              duration:
                                                                  DURATION.listChange,
                                                              ease: EASE_ENTER,
                                                          }
                                                }
                                                className="transition-colors duration-150 focus-within:bg-zinc-50 hover:bg-zinc-50 dark:focus-within:bg-zinc-900/60 dark:hover:bg-zinc-900/60"
                                            >
                                                <td className="p-3 font-medium text-zinc-950 dark:text-white">
                                                    {run.target}
                                                </td>
                                                <td className="p-3 text-zinc-500">
                                                    {run.trigger}
                                                    {run.triggeredBy
                                                        ? ` (${run.triggeredBy})`
                                                        : ''}
                                                </td>
                                                <td className="p-3">
                                                    {run.status}
                                                </td>
                                                <td className="p-3 tabular-nums">
                                                    +{run.itemsCreated} / ~
                                                    {run.itemsUpdated}
                                                </td>
                                                <td className="p-3 text-zinc-500">
                                                    {run.startedAt.slice(0, 19)}
                                                </td>
                                                <td className="p-3">
                                                    {run.errors.length > 0 ? (
                                                        <div>
                                                            <button
                                                                type="button"
                                                                aria-expanded={
                                                                    isOpen
                                                                }
                                                                aria-controls={
                                                                    errorPanelId
                                                                }
                                                                onClick={() =>
                                                                    setExpandedRun(
                                                                        (
                                                                            prev,
                                                                        ) => ({
                                                                            ...prev,
                                                                            [run.id]:
                                                                                !prev[
                                                                                    run
                                                                                        .id
                                                                                ],
                                                                        }),
                                                                    )
                                                                }
                                                                className="inline-flex items-center gap-1 underline"
                                                            >
                                                                <span>
                                                                    {
                                                                        run
                                                                            .errors
                                                                            .length
                                                                    }{' '}
                                                                    error(s)
                                                                </span>
                                                                <ChevronDown
                                                                    className={`size-3 transition-transform duration-200 ${
                                                                        isOpen
                                                                            ? 'rotate-180'
                                                                            : ''
                                                                    }`}
                                                                />
                                                            </button>
                                                            <SmoothCollapse
                                                                open={isOpen}
                                                                id={
                                                                    errorPanelId
                                                                }
                                                            >
                                                                <div className="pt-2">
                                                                    <ul className="list-disc space-y-1 pl-4 text-[11px] text-zinc-600 dark:text-zinc-400">
                                                                        {run.errors.map(
                                                                            (
                                                                                e,
                                                                                idx,
                                                                            ) => (
                                                                                <li
                                                                                    key={
                                                                                        idx
                                                                                    }
                                                                                >
                                                                                    {
                                                                                        e
                                                                                    }
                                                                                </li>
                                                                            ),
                                                                        )}
                                                                    </ul>
                                                                </div>
                                                            </SmoothCollapse>
                                                        </div>
                                                    ) : (
                                                        <span className="text-zinc-400">
                                                            0
                                                        </span>
                                                    )}
                                                </td>
                                            </motion.tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </>
    );
}
