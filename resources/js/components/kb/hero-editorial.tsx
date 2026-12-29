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
            className="mx-auto h-[260px] w-[460px] max-w-full overflow-hidden sm:h-[340px] sm:w-[680px] lg:h-[400px] lg:w-[900px]"
        >
            <div
                className="mx-auto mt-6 aspect-square w-[420px] rounded-full opacity-35 sm:w-[620px] lg:w-[820px]"
                style={{
                    backgroundImage:
                        'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)',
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

    // Floating glass cards: spawn every ~3.5s, stay ~3s, max 2 visible, alternating left/right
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
                'bottom-[110px] sm:bottom-[155px]',
                'bottom-[180px] sm:bottom-[230px]',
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

    const activeWidth = wordWidths[currentIndex];
    const startHref = localeUrl(
        '/laravel-rust/getting-started-with-laravel-rust',
    );
    const allGuidesHref = localeUrl('/tracks/laravel-rust');

    const line1 = t('hero.line1');
    const line2Suffix = t('hero.line2_suffix');

    return (
        <section
            id="hero-section"
            className="relative flex min-h-[640px] flex-col justify-between overflow-hidden bg-[#09090B] text-white lg:min-h-[760px]"
        >
            {/* Hidden reference spans for smooth SSR-safe width transitions */}
            <div
                aria-hidden="true"
                className="pointer-events-none invisible fixed -top-[9999px] -left-[9999px] font-sans text-[38px] leading-[1.2] font-medium tracking-[-0.03em] whitespace-nowrap sm:text-[52px] lg:text-[64px]"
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
            <Container className="relative z-10 pt-20 pb-8 text-center lg:pt-24">
                <h1 className="mx-auto max-w-4xl font-sans text-[38px] leading-[1.2] font-medium tracking-[-0.03em] text-white sm:text-[52px] lg:text-[64px]">
                    <span className="sr-only">{t('hero.sr_only')}</span>
                    <span aria-hidden="true" className="block">
                        {locale === 'en' ? (
                            <>
                                {line1}{' '}
                                <span
                                    aria-live="off"
                                    style={
                                        !reducedMotion &&
                                        activeWidth &&
                                        activeWidth > 0
                                            ? { width: `${activeWidth}px` }
                                            : undefined
                                    }
                                    className="inline-flex justify-center whitespace-nowrap transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                                >
                                    {segments.map((seg, i) => (
                                        <span
                                            key={i}
                                            style={{ opacity: seg.opacity }}
                                            className={
                                                seg.isScrambling
                                                    ? 'font-mono text-[0.86em] font-normal text-zinc-400'
                                                    : ''
                                            }
                                        >
                                            {seg.char}
                                        </span>
                                    ))}
                                </span>
                            </>
                        ) : (
                            line1
                        )}
                    </span>

                    <span aria-hidden="true" className="mt-0.5 block">
                        {locale === 'en' ? (
                            line2Suffix
                        ) : (
                            <>
                                <span
                                    aria-live="off"
                                    style={
                                        !reducedMotion &&
                                        activeWidth &&
                                        activeWidth > 0
                                            ? { width: `${activeWidth}px` }
                                            : undefined
                                    }
                                    className="inline-flex justify-center whitespace-nowrap transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                                >
                                    {segments.map((seg, i) => (
                                        <span
                                            key={i}
                                            style={{ opacity: seg.opacity }}
                                            className={
                                                seg.isScrambling
                                                    ? 'font-mono text-[0.86em] font-normal text-zinc-400'
                                                    : ''
                                            }
                                        >
                                            {seg.char}
                                        </span>
                                    ))}
                                </span>{' '}
                                {line2Suffix}
                            </>
                        )}
                    </span>
                </h1>

                <p className="mx-auto mt-5 max-w-[520px] text-[16px] leading-[1.65] text-zinc-400">
                    {t('hero.subtitle')}
                </p>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-5">
                    <Link
                        href={startHref}
                        className="group inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-sm font-medium text-zinc-950 transition-opacity duration-150 hover:opacity-90"
                    >
                        <span>{t('hero.cta_primary')}</span>
                        <ArrowRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </Link>

                    <Link
                        href={allGuidesHref}
                        className="group inline-flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition-colors hover:text-white"
                    >
                        <span>{t('hero.cta_secondary')}</span>
                        <ArrowRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                    </Link>
                </div>
            </Container>

            {/* Rotating Dot Globe + Floating Glass Cards */}
            <div className="relative flex flex-1 items-end justify-center pt-4">
                <div className="relative flex w-full max-w-[1120px] justify-center">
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

                    {/* Floating Glass Cards (max 2 visible, alternating left/right, hidden on tiny screens if needed or clean edge inset) */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 mx-auto max-w-[1040px] px-4"
                    >
                        {glassCards.map((card) => (
                            <div
                                key={card.uid}
                                style={{
                                    animation:
                                        'dpGlassIn 400ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
                                }}
                                className={`hidden sm:block sm:absolute ${card.topClass} ${
                                    card.side === 'left'
                                        ? 'left-4 lg:left-10'
                                        : 'right-4 lg:right-10'
                                } w-[240px] rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left text-[12px] backdrop-blur-md`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="truncate font-medium text-zinc-200">
                                        {card.title}
                                    </span>
                                    <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-white">
                                        {card.status}
                                    </span>
                                </div>
                                <p className="mt-1.5 truncate font-mono text-[11.5px] text-zinc-400">
                                    {card.detail}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Bottom Stack Marquee */}
            <div className="relative z-10 border-t border-white/10 bg-[#09090B]/80 backdrop-blur-sm">
                <Container className="py-3.5">
                    <div className="hero-marquee-wrap overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
                        <div className="animate-hero-marquee flex w-max items-center gap-12 font-mono text-[13px] text-zinc-500">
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
