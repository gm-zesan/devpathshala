import { Table as TableIcon, BarChart3 } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';
import {
    DURATION,
    EASE_ENTER,
    EASE_PREMIUM_ENTER,
    useSafeReducedMotion,
} from '@/components/motion';
import type { Locale, Stack } from '@/types/data';

export interface GroupedBarItem {
    id: string;
    label: string;
    sublabel?: string;
    values: {
        stack: Stack;
        label: string;
        value: number | null;
        displayValue: string;
        isMinimum?: boolean;
    }[];
}

export function stackLegend(_locale: Locale) {
    return [
        {
            stack: 'laravel-rust' as const,
            label: 'Laravel Rust',
            swatchClass: 'bg-zinc-950 dark:bg-white',
        },
        {
            stack: 'laravel-go' as const,
            label: 'Laravel Go',
            swatchClass: 'bg-zinc-500 dark:bg-zinc-400',
        },
        {
            stack: 'laravel-php' as const,
            label: 'Laravel PHP',
            swatchClass:
                'border border-zinc-400 bg-zinc-200 bg-[repeating-linear-gradient(-45deg,transparent,transparent_3px,rgba(9,9,11,0.22)_3px,rgba(9,9,11,0.22)_5px)] dark:border-zinc-600 dark:bg-zinc-800',
        },
    ];
}

export function MonoGroupedBarChart({
    title,
    ariaLabel,
    items,
    unit,
    locale,
    lowerIsBetter = false,
}: {
    title: string;
    ariaLabel: string;
    items: GroupedBarItem[];
    unit: string;
    locale: Locale;
    lowerIsBetter?: boolean;
}) {
    const [mounted, setMounted] = useState(false);
    const [showTable, setShowTable] = useState(false);
    const [focusedBar, setFocusedBar] = useState<string | null>(null);
    const patternId = useId().replace(/:/g, '');

    useEffect(() => {
        setMounted(true);
    }, []);

    const maxVal = Math.max(
        1,
        ...items.flatMap((it) =>
            it.values.map((v) => (v.value !== null ? v.value : 0)),
        ),
    );

    const legend = stackLegend(locale);

    return (
        <figure
            aria-label={ariaLabel}
            className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
        >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <figcaption className="text-sm font-semibold text-zinc-950 dark:text-white">
                        {title}
                    </figcaption>
                    <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        {unit}
                        {lowerIsBetter
                            ? locale === 'en'
                                ? ' · lower is better'
                                : ' · কম হলে ভালো'
                            : ''}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-700 dark:text-zinc-300">
                        {legend.map((l) => (
                            <span
                                key={l.stack}
                                className="inline-flex items-center gap-1.5"
                            >
                                <span
                                    aria-hidden="true"
                                    className={`inline-block size-3 rounded-[2px] ${l.swatchClass}`}
                                />
                                <span>{l.label}</span>
                            </span>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowTable((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 px-2.5 py-1 font-mono text-xs text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
                    >
                        {showTable ? (
                            <>
                                <BarChart3 className="size-3.5" />
                                <span>
                                    {locale === 'en'
                                        ? 'View as chart'
                                        : 'চার্ট দেখো'}
                                </span>
                            </>
                        ) : (
                            <>
                                <TableIcon className="size-3.5" />
                                <span>
                                    {locale === 'en'
                                        ? 'View as table'
                                        : 'টেবিল দেখো'}
                                </span>
                            </>
                        )}
                    </button>
                </div>
            </div>

            {mounted && !showTable && (
                <div className="space-y-4">
                    <svg width="0" height="0" className="absolute">
                        <defs>
                            <pattern
                                id={`php-hatch-${patternId}`}
                                width="6"
                                height="6"
                                patternTransform="rotate(45 0 0)"
                                patternUnits="userSpaceOnUse"
                            >
                                <rect
                                    width="6"
                                    height="6"
                                    fill="currentColor"
                                    className="text-zinc-200 dark:text-zinc-800"
                                />
                                <line
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="6"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    className="text-zinc-400 dark:text-zinc-600"
                                />
                            </pattern>
                        </defs>
                    </svg>

                    {items.map((item) => (
                        <div
                            key={item.id}
                            className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-900"
                        >
                            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                                <span className="text-sm font-medium text-zinc-950 dark:text-white">
                                    {item.label}
                                </span>
                                {item.sublabel && (
                                    <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                                        {item.sublabel}
                                    </span>
                                )}
                            </div>
                            <div className="space-y-1.5">
                                {item.values.map((v) => {
                                    const barKey = `${item.id}-${v.stack}`;
                                    const pct =
                                        v.value !== null
                                            ? Math.max(
                                                  2,
                                                  (v.value / maxVal) * 100,
                                              )
                                            : 0;
                                    const isFocused = focusedBar === barKey;

                                    return (
                                        <div
                                            key={v.stack}
                                            className="grid grid-cols-12 items-center gap-2 text-xs"
                                        >
                                            <span className="col-span-4 truncate font-mono text-zinc-600 sm:col-span-3 dark:text-zinc-400">
                                                {v.label}
                                            </span>
                                            <div className="col-span-5 sm:col-span-7">
                                                {v.value !== null ? (
                                                    <div
                                                        role="img"
                                                        tabIndex={0}
                                                        aria-label={`${item.label} — ${v.label}: ${v.displayValue}`}
                                                        onFocus={() =>
                                                            setFocusedBar(
                                                                barKey,
                                                            )
                                                        }
                                                        onBlur={() =>
                                                            setFocusedBar(null)
                                                        }
                                                        className="relative h-5 w-full rounded bg-zinc-100 focus:ring-2 focus:ring-zinc-950 focus:outline-none dark:bg-zinc-900 dark:focus:ring-white"
                                                    >
                                                        <svg
                                                            className="h-5 w-full rounded"
                                                            preserveAspectRatio="none"
                                                        >
                                                            <rect
                                                                x="0"
                                                                y="0"
                                                                width={`${pct}%`}
                                                                height="20"
                                                                rx="3"
                                                                fill={
                                                                    v.stack ===
                                                                    'laravel-php'
                                                                        ? `url(#php-hatch-${patternId})`
                                                                        : undefined
                                                                }
                                                                className={
                                                                    v.stack ===
                                                                    'laravel-rust'
                                                                        ? 'fill-zinc-950 transition-all duration-300 motion-reduce:transition-none dark:fill-white'
                                                                        : v.stack ===
                                                                            'laravel-go'
                                                                          ? 'fill-zinc-500 transition-all duration-300 motion-reduce:transition-none dark:fill-zinc-400'
                                                                          : 'stroke-zinc-400 dark:stroke-zinc-600'
                                                                }
                                                            />
                                                        </svg>
                                                        {isFocused && (
                                                            <span className="absolute -top-7 left-2 z-10 rounded bg-zinc-950 px-2 py-0.5 font-mono text-[11px] text-white dark:bg-white dark:text-zinc-950">
                                                                {v.displayValue}
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                                                        {v.displayValue}
                                                    </span>
                                                )}
                                            </div>
                                            <span className="col-span-3 text-right font-mono text-zinc-900 tabular-nums sm:col-span-2 dark:text-zinc-100">
                                                {v.displayValue}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Always server-rendered when !mounted or when showTable is toggled */}
            <div
                className={
                    !mounted || showTable ? 'overflow-x-auto' : 'sr-only'
                }
                role="region"
                aria-label={ariaLabel}
            >
                <table className="w-full border-collapse text-left text-sm">
                    <thead>
                        <tr className="border-b border-zinc-200 font-mono text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                            <th className="py-2 pr-4">
                                {locale === 'en' ? 'Test' : 'টেস্ট'}
                            </th>
                            <th className="px-3 py-2">Laravel Rust</th>
                            <th className="px-3 py-2">Laravel Go</th>
                            <th className="py-2 pl-3">Laravel PHP</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
                        {items.map((item) => {
                            const rust = item.values.find(
                                (v) => v.stack === 'laravel-rust',
                            );
                            const go = item.values.find(
                                (v) => v.stack === 'laravel-go',
                            );
                            const php = item.values.find(
                                (v) => v.stack === 'laravel-php',
                            );
                            return (
                                <tr key={item.id}>
                                    <td className="py-2 pr-4 font-medium text-zinc-950 dark:text-white">
                                        {item.label}
                                    </td>
                                    <td className="px-3 py-2 font-mono tabular-nums">
                                        {rust?.displayValue ?? '-'}
                                    </td>
                                    <td className="px-3 py-2 font-mono tabular-nums">
                                        {go?.displayValue ?? '-'}
                                    </td>
                                    <td className="py-2 pl-3 font-mono tabular-nums">
                                        {php?.displayValue ?? '-'}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </figure>
    );
}

export function MonoDailyLineChart({
    title,
    ariaLabel,
    points,
    locale,
}: {
    title: string;
    ariaLabel: string;
    points: {
        date: string;
        downloads: number;
        partialDay: boolean;
        releases: string[];
    }[];
    locale: Locale;
}) {
    const reducedMotion = useSafeReducedMotion();
    const [mounted, setMounted] = useState(false);
    const [showTable, setShowTable] = useState(false);
    const [activeIdx, setActiveIdx] = useState<number | null>(null);
    const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
    const [inView, setInView] = useState(false);
    const [lineDrawn, setLineDrawn] = useState(false);
    const chartContainerRef = useRef<HTMLDivElement | null>(null);
    const svgRef = useRef<SVGSVGElement | null>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mounted || showTable) {
            return;
        }
        if (reducedMotion) {
            setInView(true);
            setLineDrawn(true);
            return;
        }
        if (lineDrawn) {
            setInView(true);
            return;
        }

        const el = chartContainerRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
            setInView(true);
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    setInView(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.2 },
        );
        observer.observe(el);

        return () => observer.disconnect();
    }, [mounted, showTable, reducedMotion, lineDrawn]);

    const maxVal = Math.max(1, ...points.map((p) => p.downloads));
    const width = 760;
    const height = 220;
    const padX = 28;
    const padY = 24;
    const plotW = width - padX * 2;
    const plotH = height - padY * 2;

    const coords = points.map((p, idx) => {
        const x =
            points.length > 1
                ? padX + (idx / (points.length - 1)) * plotW
                : padX + plotW / 2;
        const y = padY + plotH - (p.downloads / maxVal) * plotH;
        return { x, y, ...p };
    });

    const linePath = coords
        .map(
            (c, idx) =>
                `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`,
        )
        .join(' ');

    const selectNearestFromPointer = (clientX: number, clientY: number) => {
        const svg = svgRef.current;
        if (!svg || coords.length === 0) {
            return;
        }

        const ctm = svg.getScreenCTM();
        if (!ctm) {
            return;
        }

        const pt = svg.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        const svgPoint = pt.matrixTransform(ctm.inverse());

        let nearestIdx = 0;
        let minDist = Infinity;
        for (let i = 0; i < coords.length; i += 1) {
            const d = Math.abs(coords[i].x - svgPoint.x);
            if (d < minDist) {
                minDist = d;
                nearestIdx = i;
            }
        }
        setActiveIdx(nearestIdx);
    };

    const shouldAnimateLine = inView && !lineDrawn && !reducedMotion;

    return (
        <figure
            aria-label={ariaLabel}
            className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
        >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <figcaption className="text-sm font-semibold text-zinc-950 dark:text-white">
                    {title}
                </figcaption>

                <button
                    type="button"
                    onClick={() => setShowTable((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 px-2.5 py-1 font-mono text-xs text-zinc-700 transition-colors duration-150 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
                >
                    {showTable ? (
                        <>
                            <BarChart3 className="size-3.5" />
                            <span>
                                {locale === 'en' ? 'View as chart' : 'চার্ট দেখো'}
                            </span>
                        </>
                    ) : (
                        <>
                            <TableIcon className="size-3.5" />
                            <span>
                                {locale === 'en'
                                    ? 'View as table'
                                    : 'টেবিল দেখো'}
                            </span>
                        </>
                    )}
                </button>
            </div>

            {mounted && !showTable && points.length > 0 && (
                <motion.div
                    ref={chartContainerRef}
                    key="chart-view"
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                    animate={{
                        opacity: 1,
                        transition: reducedMotion
                            ? { duration: 0 }
                            : { duration: DURATION.color, ease: EASE_ENTER },
                    }}
                    className="relative overflow-x-auto"
                >
                    <svg
                        ref={svgRef}
                        viewBox={`0 0 ${width} ${height}`}
                        onPointerDown={(e) =>
                            selectNearestFromPointer(e.clientX, e.clientY)
                        }
                        onPointerMove={(e) =>
                            selectNearestFromPointer(e.clientX, e.clientY)
                        }
                        onPointerLeave={() => {
                            if (focusedIdx === null) {
                                setActiveIdx(null);
                            }
                        }}
                        className="h-56 w-full min-w-[540px] touch-pan-y text-zinc-950 dark:text-white"
                    >
                        <line
                            x1={padX}
                            y1={padY + plotH}
                            x2={width - padX}
                            y2={padY + plotH}
                            stroke="currentColor"
                            strokeOpacity={0.15}
                        />
                        {activeIdx !== null && coords[activeIdx] && (
                            <line
                                x1={coords[activeIdx].x}
                                y1={padY}
                                x2={coords[activeIdx].x}
                                y2={padY + plotH}
                                stroke="currentColor"
                                strokeWidth="1"
                                strokeOpacity={0.25}
                                pointerEvents="none"
                            />
                        )}
                        {linePath &&
                            (shouldAnimateLine ? (
                                <motion.path
                                    d={linePath}
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    initial={{ pathLength: 0 }}
                                    animate={{ pathLength: 1 }}
                                    transition={{
                                        duration: 1.0,
                                        ease: EASE_PREMIUM_ENTER,
                                    }}
                                    onAnimationComplete={() =>
                                        setLineDrawn(true)
                                    }
                                />
                            ) : (
                                <path
                                    d={linePath}
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    opacity={inView || reducedMotion ? 1 : 0}
                                />
                            ))}
                        <motion.g
                            initial={
                                lineDrawn || reducedMotion
                                    ? { opacity: 1 }
                                    : { opacity: 0 }
                            }
                            animate={{
                                opacity: inView || reducedMotion ? 1 : 0,
                            }}
                            transition={
                                lineDrawn || reducedMotion
                                    ? { duration: 0 }
                                    : {
                                          duration: 0.25,
                                          delay: 0.7,
                                          ease: EASE_ENTER,
                                      }
                            }
                        >
                            {coords.map((c, idx) => (
                                <g key={c.date}>
                                    {c.releases.length > 0 && (
                                        <line
                                            x1={c.x}
                                            y1={padY}
                                            x2={c.x}
                                            y2={padY + plotH}
                                            stroke="currentColor"
                                            strokeDasharray="3 3"
                                            strokeOpacity={0.35}
                                        />
                                    )}
                                    {focusedIdx === idx && (
                                        <circle
                                            cx={c.x}
                                            cy={c.y}
                                            r={c.releases.length > 0 ? 7.5 : 6}
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                            pointerEvents="none"
                                        />
                                    )}
                                    <circle
                                        cx={c.x}
                                        cy={c.y}
                                        r={c.releases.length > 0 ? 4.5 : 3}
                                        tabIndex={0}
                                        role="img"
                                        aria-label={`${c.date}: ${c.downloads.toLocaleString('en-US')}${c.partialDay ? (locale === 'en' ? ' (today is still counting)' : ' (আজকের দিন এখনো চলছে)') : ''}`}
                                        onFocus={() => {
                                            setFocusedIdx(idx);
                                            setActiveIdx(idx);
                                        }}
                                        onBlur={() => {
                                            setFocusedIdx(null);
                                            setActiveIdx(null);
                                        }}
                                        className={`cursor-pointer focus:outline-none ${
                                            c.partialDay
                                                ? 'fill-white stroke-zinc-950 stroke-2 dark:fill-zinc-950 dark:stroke-white'
                                                : 'fill-current'
                                        }`}
                                    />
                                </g>
                            ))}
                        </motion.g>
                    </svg>

                    <div className="mt-2 min-h-[34px]">
                        <div
                            className={`inline-flex flex-wrap items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1 font-mono text-xs text-zinc-900 transition-opacity duration-[120ms] ease-[cubic-bezier(0,0,0.2,1)] motion-reduce:transition-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 ${
                                activeIdx !== null && coords[activeIdx]
                                    ? 'opacity-100'
                                    : 'pointer-events-none opacity-0'
                            }`}
                            aria-hidden={
                                activeIdx === null || !coords[activeIdx]
                            }
                        >
                            {activeIdx !== null && coords[activeIdx] ? (
                                <>
                                    <span>{coords[activeIdx].date}</span>
                                    <span>
                                        {coords[
                                            activeIdx
                                        ].downloads.toLocaleString('en-US')}
                                    </span>
                                    {coords[activeIdx].partialDay && (
                                        <span className="text-zinc-500">
                                            {locale === 'en'
                                                ? '(today is still counting)'
                                                : '(আজকের দিন এখনো চলছে)'}
                                        </span>
                                    )}
                                    {coords[activeIdx].releases.length > 0 && (
                                        <span className="rounded bg-zinc-950 px-1.5 py-0.5 text-[10px] text-white dark:bg-white dark:text-zinc-950">
                                            v
                                            {coords[activeIdx].releases.join(
                                                ', v',
                                            )}
                                        </span>
                                    )}
                                </>
                            ) : (
                                <span>&nbsp;</span>
                            )}
                        </div>
                    </div>
                </motion.div>
            )}

            <div
                className={
                    !mounted || showTable
                        ? 'max-h-72 overflow-auto transition-opacity duration-150'
                        : 'sr-only'
                }
                role="region"
                aria-label={ariaLabel}
            >
                <table className="w-full border-collapse text-left text-sm">
                    <thead>
                        <tr className="border-b border-zinc-200 font-mono text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                            <th className="py-2 pr-4">Date (UTC)</th>
                            <th className="px-3 py-2">Downloads</th>
                            <th className="py-2 pl-3">Releases</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
                        {points.map((p) => (
                            <tr key={p.date}>
                                <td className="py-1.5 pr-4 font-mono tabular-nums">
                                    {p.date}
                                    {p.partialDay
                                        ? locale === 'en'
                                            ? ' (partial)'
                                            : ' (চলমান)'
                                        : ''}
                                </td>
                                <td className="px-3 py-1.5 font-mono tabular-nums">
                                    {p.downloads.toLocaleString('en-US')}
                                </td>
                                <td className="py-1.5 pl-3 font-mono text-xs text-zinc-500">
                                    {p.releases.length > 0
                                        ? p.releases
                                              .map((r) => `v${r}`)
                                              .join(', ')
                                        : '-'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </figure>
    );
}
