import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Container } from '@/components/kb/container';
import { useDecodeText } from '@/hooks/use-decode-text';
import { useLocale } from '@/hooks/use-locale';

const LazyDotGlobe = lazy(() => import('@/components/kb/dot-globe'));

export type HeroTopicItem = {
    slug: string;
    category?: string;
    title: string;
    track_tag: 'RUST' | 'GO';
    note?: string;
    note_bn: string;
    note_en?: string;
    guides_count?: number;
    subtopics?: string[];
    url: string;
};

export type HeroStats = {
    guidesCount: number;
    quickTipsCount: number;
    frameworkVersion: string;
};

const ROTATING_WORDS = [
    'Laravel Rust',
    'Laravel Go',
    'Queues',
    'Authentication',
    'Deployment',
] as const;

const STACK_NAMES = [
    'Laravel',
    'Rust',
    'Go',
    'Axum',
    'Tokio',
    'PostgreSQL',
    'Inertia',
    'Docker',
    'Redis',
] as const;

type GlassCardInstance = {
    uid: number;
    side: 'left' | 'right';
    topClass: string;
    title: string;
    detail: string;
    status: string;
};

function GlobePlaceholder() {
    return (
        <div
            aria-hidden="true"
            className="mx-auto h-full w-[460px] max-w-full overflow-hidden text-zinc-950/30 sm:w-[680px] lg:w-[900px] dark:text-white/40"
        >
            <div
                className="mx-auto mt-4 aspect-square w-[420px] rounded-full opacity-55 sm:w-[580px] lg:w-[780px]"
                style={{
                    backgroundImage:
                        'radial-gradient(currentColor 1px, transparent 1px)',
                    backgroundSize: '12px 12px',
                    maskImage:
                        'radial-gradient(circle at 50% 50%, black 20%, transparent 72%)',
                    WebkitMaskImage:
                        'radial-gradient(circle at 50% 50%, black 20%, transparent 72%)',
                }}
            />
        </div>
    );
}

export function HeroEditorial({
    globeSeeds = [],
}: {
    topics?: HeroTopicItem[];
    stats?: HeroStats;
    globeSeeds?: string[];
}) {
    const { locale, t, localeUrl } = useLocale();
    const [mounted, setMounted] = useState(false);
    const [wordWidths, setWordWidths] = useState<number[]>([]);
    const [glassCards, setGlassCards] = useState<GlassCardInstance[]>([]);

    const measureRefs = useRef<Array<HTMLSpanElement | null>>([]);
    const cardCounterRef = useRef(0);

    const { segments, currentIndex, reducedMotion } = useDecodeText(
        ROTATING_WORDS,
        3000,
        locale,
    );

    const glassPresets = useMemo(
        () => [
            {
                title: t('hero.glass_route_title'),
                detail: t('hero.glass_route_detail'),
                status: t('hero.glass_route_status'),
            },
            {
                title: t('hero.glass_tests_title'),
                detail: t('hero.glass_tests_detail'),
                status: t('hero.glass_tests_status'),
            },
            {
                title: t('hero.glass_build_title'),
                detail: t('hero.glass_build_detail'),
                status: t('hero.glass_build_status'),
            },
            {
                title: t('hero.glass_queue_title'),
                detail: t('hero.glass_queue_detail'),
                status: t('hero.glass_queue_status'),
            },
        ],
        [t],
    );

    useEffect(() => {
        setMounted(true);

        const updateMeasurements = () => {
            const measured = measureRefs.current.map((el) =>
                el ? Math.ceil(el.getBoundingClientRect().width + 4) : 0,
            );
            if (measured.some((w) => w > 0)) {
                setWordWidths(measured);
            }
        };

        updateMeasurements();
        if (document.fonts && document.fonts.ready) {
            void document.fonts.ready.then(updateMeasurements);
        }
        window.addEventListener('resize', updateMeasurements);

        return () => window.removeEventListener('resize', updateMeasurements);
    }, [locale]);

    useEffect(() => {
        if (!mounted || reducedMotion) {
            return;
        }

        const spawnCard = () => {
            const idx = cardCounterRef.current;
            cardCounterRef.current += 1;

            const preset = glassPresets[idx % glassPresets.length];
            const side: 'left' | 'right' = idx % 2 === 0 ? 'left' : 'right';
            const topVariants = [
                'bottom-[95px] sm:bottom-[135px]',
                'bottom-[155px] sm:bottom-[200px]',
            ];
            const topClass = topVariants[idx % topVariants.length];

            const uid = idx + 1;
            const instance: GlassCardInstance = {
                uid,
                side,
                topClass,
                ...preset,
            };

            setGlassCards((prev) => [...prev.slice(-1), instance]);

            window.setTimeout(() => {
                setGlassCards((prev) => prev.filter((c) => c.uid !== uid));
            }, 3000);
        };

        const initialDelay = window.setTimeout(spawnCard, 700);
        const interval = window.setInterval(spawnCard, 3500);

        return () => {
            window.clearTimeout(initialDelay);
            window.clearInterval(interval);
        };
    }, [mounted, reducedMotion, glassPresets]);

    const startHref = localeUrl(
        '/laravel-rust/getting-started-with-laravel-rust',
    );
    const allGuidesHref = localeUrl('/tracks/laravel-rust');

    const line1 = t('hero.line1');
    const line2Suffix = t('hero.line2_suffix');

    return (
        <section
            id="hero-section"
            className="relative flex h-[calc(100svh-4rem)] min-h-[600px] max-h-[860px] flex-col justify-between overflow-hidden bg-white text-zinc-950 dark:bg-[#09090B] dark:text-white"
        >
            {/* Hidden reference spans for smooth SSR-safe width transitions */}
            <div
                aria-hidden="true"
                className="pointer-events-none invisible fixed -top-[9999px] -left-[9999px] font-sans text-[32px] leading-[1.2] font-medium tracking-[-0.03em] whitespace-nowrap sm:text-[42px] lg:text-[54px]"
            >
                {ROTATING_WORDS.map((word, idx) => (
                    <span
                        key={word}
                        ref={(el) => {
                            measureRefs.current[idx] = el;
                        }}
                        className="inline-block"
                    >
                        {word}
                    </span>
                ))}
            </div>

            {/* Centered Hero Headline + Copy + CTA */}
            <Container className="relative z-10 shrink-0 pt-8 pb-2 text-center sm:pt-10 lg:pt-12">
                <h1 className="mx-auto grid max-w-5xl grid-cols-1 items-start font-sans text-[clamp(1.65rem,6.2vw,3.375rem)] leading-[1.2] font-medium tracking-[-0.03em] text-zinc-950 dark:text-white">
                    <span className="sr-only">{t('hero.sr_only')}</span>

                    {/* Invisible sizers stacked in the same grid cell so height stays constant across all words & widths */}
                    {ROTATING_WORDS.map((word) => (
                        <span
                            key={`sizer-${word}`}
                            aria-hidden="true"
                            className="pointer-events-none invisible col-start-1 row-start-1 select-none"
                        >
                            <span className="block sm:whitespace-nowrap">
                                {locale === 'en' ? (
                                    <>
                                        {line1}{' '}
                                        <span className="inline-block whitespace-nowrap">
                                            {word}
                                        </span>
                                    </>
                                ) : (
                                    line1
                                )}
                            </span>
                            <span className="mt-0.5 block sm:whitespace-nowrap">
                                {locale === 'en' ? (
                                    line2Suffix
                                ) : (
                                    <>
                                        <span className="inline-block whitespace-nowrap">
                                            {word}
                                        </span>{' '}
                                        {line2Suffix}
                                    </>
                                )}
                            </span>
                        </span>
                    ))}

                    {/* Visible animated headline */}
                    <span
                        aria-hidden="true"
                        className="col-start-1 row-start-1"
                    >
                        <span className="block sm:whitespace-nowrap">
                            {locale === 'en' ? (
                                <>
                                    {line1}{' '}
                                    <span
                                        aria-live="off"
                                        className="inline-flex items-baseline justify-start whitespace-nowrap"
                                    >
                                        {segments.map((seg, i) => (
                                            <span
                                                key={i}
                                                style={{ opacity: seg.opacity }}
                                                className={`inline-block ${
                                                    seg.isScrambling
                                                        ? 'font-mono text-[0.86em] font-normal text-zinc-400 dark:text-zinc-500'
                                                        : ''
                                                }`}
                                            >
                                                {seg.char === ' '
                                                    ? '\u00A0'
                                                    : seg.char}
                                            </span>
                                        ))}
                                    </span>
                                </>
                            ) : (
                                line1
                            )}
                        </span>

                        <span className="mt-0.5 block sm:whitespace-nowrap">
                            {locale === 'en' ? (
                                line2Suffix
                            ) : (
                                <>
                                    <span
                                        aria-live="off"
                                        className="inline-flex items-baseline justify-start whitespace-nowrap"
                                    >
                                        {segments.map((seg, i) => (
                                            <span
                                                key={i}
                                                style={{ opacity: seg.opacity }}
                                                className={`inline-block ${
                                                    seg.isScrambling
                                                        ? 'font-mono text-[0.86em] font-normal text-zinc-400 dark:text-zinc-500'
                                                        : ''
                                                }`}
                                            >
                                                {seg.char === ' '
                                                    ? '\u00A0'
                                                    : seg.char}
                                            </span>
                                        ))}
                                    </span>{' '}
                                    {line2Suffix}
                                </>
                            )}
                        </span>
                    </span>
                </h1>

                <p className="mx-auto mt-4 max-w-[520px] text-[15.5px] leading-[1.6] text-zinc-600 sm:text-[16px] dark:text-zinc-400">
                    {t('hero.subtitle')}
                </p>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-5 sm:mt-7">
                    <Link
                        href={startHref}
                        className="group inline-flex h-10 items-center gap-2 rounded-full bg-zinc-950 px-5 text-sm font-medium text-white transition-opacity duration-150 hover:opacity-90 dark:bg-white dark:text-zinc-950"
                    >
                        <span>{t('hero.cta_primary')}</span>
                        <ArrowRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </Link>

                    <Link
                        href={allGuidesHref}
                        className="group inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                    >
                        <span>{t('hero.cta_secondary')}</span>
                        <ArrowRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </Link>
                </div>
            </Container>

            {/* Horizon Rotating Dot Globe */}
            <div className="relative flex min-h-0 flex-1 items-end justify-center overflow-hidden">
                <div className="relative flex h-full w-full max-w-[1120px] justify-center">
                    {mounted ? (
                        <Suspense fallback={<GlobePlaceholder />}>
                            <LazyDotGlobe
                                seeds={globeSeeds}
                                reducedMotion={reducedMotion}
                            />
                        </Suspense>
                    ) : (
                        <GlobePlaceholder />
                    )}
                </div>
            </div>

            {/* Floating Glass Cards (max 2 visible, alternating left/right) */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 bottom-12 z-20 mx-auto max-w-[1120px] px-4"
            >
                {glassCards.map((card) => (
                    <div
                        key={card.uid}
                        style={{
                            animation:
                                'dpGlassIn 400ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                        }}
                        className={`hidden sm:absolute sm:block ${card.topClass} ${
                            card.side === 'left'
                                ? 'left-4 lg:left-8'
                                : 'right-4 lg:right-8'
                        } w-[240px] rounded-xl border border-zinc-200 bg-white/70 px-4 py-3 text-left text-[12px] backdrop-blur-md dark:border-white/10 dark:bg-white/[0.04]`}
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-medium text-zinc-900 dark:text-zinc-200">
                                {card.title}
                            </span>
                            <span className="shrink-0 rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-900 dark:bg-white/10 dark:text-white">
                                {card.status}
                            </span>
                        </div>
                        <p className="mt-1.5 truncate font-mono text-[11.5px] text-zinc-500 dark:text-zinc-400">
                            {card.detail}
                        </p>
                    </div>
                ))}
            </div>

            {/* Bottom Stack Marquee */}
            <div className="relative z-20 shrink-0 border-t border-zinc-200/80 bg-zinc-50 dark:border-zinc-800 dark:bg-[#111113]">
                <Container className="py-3.5">
                    <div className="hero-marquee-wrap overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
                        <div className="animate-hero-marquee flex w-max items-center gap-12 font-mono text-[13px] text-zinc-600 dark:text-zinc-400">
                            {[...STACK_NAMES, ...STACK_NAMES].map((item, i) => (
                                <span
                                    key={`${item}-${i}`}
                                    className="shrink-0 tracking-wide"
                                >
                                    {item}
                                </span>
                            ))}
                        </div>
                    </div>
                </Container>
            </div>

            <style>{`
                @keyframes dpGlassIn {
                    from {
                        opacity: 0;
                        transform: translateY(6px) scale(0.98);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0) scale(1);
                    }
                }
            `}</style>
        </section>
    );
}
