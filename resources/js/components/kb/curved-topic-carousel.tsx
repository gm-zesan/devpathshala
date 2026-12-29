import { Link, router } from '@inertiajs/react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Container } from '@/components/kb/container';
import type { HeroTopicItem } from '@/components/kb/hero-editorial';
import { useLocale } from '@/hooks/use-locale';

function TopicAbstractPattern({ index }: { index: number }) {
    const variant = index % 5;

    if (variant === 0) {
        return (
            <svg
                viewBox="0 0 180 120"
                className="h-full w-full text-zinc-400 dark:text-zinc-600"
                fill="none"
                aria-hidden="true"
            >
                <circle
                    cx="90"
                    cy="60"
                    r="42"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                />
                <circle
                    cx="90"
                    cy="60"
                    r="24"
                    stroke="currentColor"
                    strokeWidth="1"
                />
                <line
                    x1="20"
                    y1="60"
                    x2="160"
                    y2="60"
                    stroke="currentColor"
                    strokeWidth="1"
                />
                <circle cx="90" cy="60" r="3" fill="currentColor" />
            </svg>
        );
    }

    if (variant === 1) {
        return (
            <svg
                viewBox="0 0 180 120"
                className="h-full w-full text-zinc-400 dark:text-zinc-600"
                fill="none"
                aria-hidden="true"
            >
                <rect
                    x="32"
                    y="24"
                    width="116"
                    height="72"
                    rx="8"
                    stroke="currentColor"
                    strokeWidth="1"
                />
                <line
                    x1="32"
                    y1="48"
                    x2="148"
                    y2="48"
                    stroke="currentColor"
                    strokeWidth="1"
                />
                <line
                    x1="76"
                    y1="48"
                    x2="76"
                    y2="96"
                    stroke="currentColor"
                    strokeWidth="1"
                />
                <circle cx="52" cy="36" r="2.5" fill="currentColor" />
                <circle cx="62" cy="36" r="2.5" fill="currentColor" />
            </svg>
        );
    }

    if (variant === 2) {
        return (
            <svg
                viewBox="0 0 180 120"
                className="h-full w-full text-zinc-400 dark:text-zinc-600"
                fill="none"
                aria-hidden="true"
            >
                <path
                    d="M24 88 C58 28, 122 92, 156 32"
                    stroke="currentColor"
                    strokeWidth="1.25"
                />
                <path
                    d="M24 72 C58 12, 122 76, 156 16"
                    stroke="currentColor"
                    strokeWidth="0.75"
                    strokeDasharray="4 4"
                />
                <circle cx="58" cy="58" r="3" fill="currentColor" />
                <circle cx="122" cy="62" r="3" fill="currentColor" />
            </svg>
        );
    }

    if (variant === 3) {
        return (
            <svg
                viewBox="0 0 180 120"
                className="h-full w-full text-zinc-400 dark:text-zinc-600"
                fill="none"
                aria-hidden="true"
            >
                {Array.from({ length: 5 }).map((_, r) =>
                    Array.from({ length: 7 }).map((__, c) => (
                        <circle
                            key={`${r}-${c}`}
                            cx={36 + c * 18}
                            cy={26 + r * 17}
                            r={r === 2 && c === 3 ? 3 : 1.3}
                            fill="currentColor"
                            opacity={r === 2 && c === 3 ? 1 : 0.6}
                        />
                    )),
                )}
            </svg>
        );
    }

    return (
        <svg
            viewBox="0 0 180 120"
            className="h-full w-full text-zinc-400 dark:text-zinc-600"
            fill="none"
            aria-hidden="true"
        >
            <polygon
                points="90,18 148,50 148,88 90,104 32,88 32,50"
                stroke="currentColor"
                strokeWidth="1"
            />
            <polygon
                points="90,34 128,54 128,80 90,92 52,80 52,54"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="3 3"
            />
            <circle cx="90" cy="62" r="3" fill="currentColor" />
        </svg>
    );
}

export function CurvedTopicCarousel({
    topics,
}: {
    topics: HeroTopicItem[];
}) {
    const { t, formatNumber } = useLocale();
    const [activeIndex, setActiveIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(false);
    const dragStartXRef = useRef<number | null>(null);

    const count = topics.length;

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        setReducedMotion(media.matches);
        const onChange = (e: MediaQueryListEvent) =>
            setReducedMotion(e.matches);
        media.addEventListener('change', onChange);
        return () => media.removeEventListener('change', onChange);
    }, []);

    useEffect(() => {
        if (count <= 1 || paused || reducedMotion) {
            return;
        }

        const timer = window.setInterval(() => {
            setActiveIndex((prev) => (prev + 1) % count);
        }, 4000);

        return () => window.clearInterval(timer);
    }, [count, paused, reducedMotion]);

    if (count === 0) {
        return null;
    }

    const activeTopic = topics[activeIndex] ?? topics[0];

    const step = (delta: number) => {
        setActiveIndex((prev) => (prev + delta + count) % count);
    };

    const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
        dragStartXRef.current = e.clientX;
    };

    const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
        if (dragStartXRef.current === null) {
            return;
        }
        const dx = e.clientX - dragStartXRef.current;
        dragStartXRef.current = null;
        if (Math.abs(dx) > 40) {
            step(dx < 0 ? 1 : -1);
        }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            step(1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            step(-1);
        }
    };

    const getWrappedOffset = (index: number) => {
        let diff = index - activeIndex;
        if (diff > count / 2) {
            diff -= count;
        }
        if (diff < -count / 2) {
            diff += count;
        }
        return diff;
    };

    return (
        <section className="overflow-hidden border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#09090B]">
            <Container className="py-16 lg:py-24">
                <h2 className="text-center font-sans text-[32px] leading-[1.2] font-medium tracking-[-0.03em] text-zinc-950 lg:text-[40px] dark:text-white">
                    {t('carousel.title')}
                </h2>

                {/* 3D Curved Arc Stage */}
                <div
                    tabIndex={0}
                    role="region"
                    aria-label={t('carousel.title')}
                    onMouseEnter={() => setPaused(true)}
                    onMouseLeave={() => setPaused(false)}
                    onFocus={() => setPaused(true)}
                    onBlur={() => setPaused(false)}
                    onPointerDown={handlePointerDown}
                    onPointerUp={handlePointerUp}
                    onKeyDown={handleKeyDown}
                    style={{ perspective: '1200px' }}
                    className="relative mt-12 h-[320px] select-none outline-none"
                >
                    <div className="relative flex h-full w-full items-center justify-center">
                        {topics.map((topic, index) => {
                            const offset = getWrappedOffset(index);
                            const absOffset = Math.abs(offset);

                            if (absOffset > 3) {
                                return null;
                            }

                            const isCenter = offset === 0;
                            const translateX = offset * 195;
                            const translateY = absOffset * absOffset * 10;
                            const rotateY = Math.max(
                                -12,
                                Math.min(12, offset * -5),
                            );
                            const rotateZ = Math.max(
                                -12,
                                Math.min(12, offset * 3.5),
                            );
                            const scale =
                                absOffset === 0
                                    ? 1
                                    : absOffset === 1
                                      ? 0.9
                                      : absOffset === 2
                                        ? 0.8
                                        : 0.72;
                            const zIndex = 20 - absOffset;
                            const opacity =
                                absOffset === 0
                                    ? 1
                                    : absOffset === 1
                                      ? 0.92
                                      : absOffset === 2
                                        ? 0.68
                                        : 0.35;

                            return (
                                <button
                                    key={topic.slug}
                                    type="button"
                                    onClick={() => {
                                        if (isCenter) {
                                            router.visit(topic.url);
                                        } else {
                                            setActiveIndex(index);
                                        }
                                    }}
                                    style={{
                                        transform: `translate3d(${translateX}px, ${translateY}px, 0) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) scale(${scale})`,
                                        zIndex,
                                        opacity,
                                    }}
                                    className={`group absolute flex h-[280px] w-[220px] flex-col justify-between overflow-hidden rounded-xl border bg-white p-5 text-left transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] dark:bg-zinc-900 ${
                                        isCenter
                                            ? 'border-zinc-300 shadow-[0_12px_32px_-12px_rgba(9,9,11,0.12)] dark:border-zinc-700 dark:shadow-[0_16px_40px_-12px_rgba(0,0,0,0.6)]'
                                            : 'border-zinc-200 dark:border-zinc-800'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-mono text-[11px] font-medium tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                                            {topic.track_tag}
                                        </span>
                                        {topic.guides_count !== undefined && (
                                            <span className="font-mono text-[11px] text-zinc-400 tabular-nums dark:text-zinc-500">
                                                {t('carousel.guides_count', {
                                                    count: formatNumber(
                                                        topic.guides_count,
                                                    ),
                                                })}
                                            </span>
                                        )}
                                    </div>

                                    <div className="my-2 h-[120px] w-full rounded-lg border border-zinc-100 bg-zinc-50/70 p-2 dark:border-zinc-800/80 dark:bg-zinc-950/50">
                                        <TopicAbstractPattern index={index} />
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <h3 className="font-sans text-lg font-semibold tracking-tight text-zinc-950 dark:text-white">
                                                {topic.title}
                                            </h3>
                                            {isCenter && (
                                                <ArrowRight className="size-4 text-zinc-950 transition-transform duration-150 group-hover:translate-x-0.5 dark:text-white" />
                                            )}
                                        </div>
                                        <p className="mt-1 line-clamp-1 text-xs text-zinc-500 dark:text-zinc-400">
                                            {topic.note ?? topic.note_bn}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Sub-topic chips for active centered card */}
                {activeTopic.subtopics && activeTopic.subtopics.length > 0 && (
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                        {activeTopic.subtopics.map((sub) => (
                            <Link
                                key={sub}
                                href={activeTopic.url}
                                className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-xs text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-white"
                            >
                                {sub}
                            </Link>
                        ))}
                    </div>
                )}

                {/* Tick-style dial pager + prev/next buttons */}
                <div className="mt-6 flex items-center justify-center gap-4">
                    <button
                        type="button"
                        onClick={() => step(-1)}
                        aria-label={t('carousel.prev_aria')}
                        className="inline-flex size-8 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-white"
                    >
                        <ChevronLeft className="size-4" />
                    </button>

                    <div
                        role="tablist"
                        aria-label={t('carousel.pager_aria')}
                        className="flex h-6 items-end gap-2"
                    >
                        {topics.map((topic, idx) => {
                            const active = idx === activeIndex;
                            return (
                                <button
                                    key={topic.slug}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    aria-label={topic.title}
                                    onClick={() => setActiveIndex(idx)}
                                    className="flex h-6 items-end px-0.5 focus:outline-none"
                                >
                                    <span
                                        className={`block w-[1.5px] rounded-full transition-all duration-200 ${
                                            active
                                                ? 'h-5 bg-zinc-950 dark:bg-white'
                                                : 'h-2.5 bg-zinc-300 hover:bg-zinc-400 dark:bg-zinc-700 dark:hover:bg-zinc-500'
                                        }`}
                                    />
                                </button>
                            );
                        })}
                    </div>

                    <button
                        type="button"
                        onClick={() => step(1)}
                        aria-label={t('carousel.next_aria')}
                        className="inline-flex size-8 items-center justify-center rounded-full border border-zinc-200 text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-white"
                    >
                        <ChevronRight className="size-4" />
                    </button>
                </div>
            </Container>
        </section>
    );
}
