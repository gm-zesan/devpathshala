import { Link } from '@inertiajs/react';
import { animate } from 'motion/react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { SPRING_TAB, useSafeReducedMotion } from '@/components/motion';
import { useLocale } from '@/hooks/use-locale';

type DataTabKey = 'stats' | 'releases' | 'resources';

interface TabRectSnapshot {
    key: DataTabKey;
    left: number;
    top: number;
    width: number;
    height: number;
}

let lastActiveTabSnapshot: TabRectSnapshot | null = null;

const useIsomorphicLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function DataTabs({ active }: { active: DataTabKey }) {
    const { t, localeUrl } = useLocale();
    const reducedMotion = useSafeReducedMotion();
    const navRef = useRef<HTMLElement | null>(null);
    const activeLinkRef = useRef<HTMLAnchorElement | null>(null);
    const indicatorRef = useRef<HTMLSpanElement | null>(null);

    const tabs: { key: DataTabKey; href: string; label: string }[] = [
        { key: 'stats', href: localeUrl('/stats'), label: t('nav.stats') },
        {
            key: 'releases',
            href: localeUrl('/releases'),
            label: t('nav.releases'),
        },
        {
            key: 'resources',
            href: localeUrl('/resources'),
            label: t('nav.resources'),
        },
    ];

    useIsomorphicLayoutEffect(() => {
        const navEl = navRef.current;
        const linkEl = activeLinkRef.current;
        const indicatorEl = indicatorRef.current;

        if (!navEl || !linkEl) {
            return;
        }

        const navRect = navEl.getBoundingClientRect();
        const linkRect = linkEl.getBoundingClientRect();

        const currentSnapshot: TabRectSnapshot = {
            key: active,
            left: linkRect.left - navRect.left,
            top: linkRect.top - navRect.top,
            width: linkRect.width,
            height: linkRect.height,
        };

        const prev = lastActiveTabSnapshot;
        lastActiveTabSnapshot = currentSnapshot;

        if (
            !reducedMotion &&
            indicatorEl &&
            prev &&
            prev.key !== active &&
            currentSnapshot.width > 0 &&
            currentSnapshot.height > 0
        ) {
            const dx = prev.left - currentSnapshot.left;
            const dy = prev.top - currentSnapshot.top;
            const sx = prev.width / currentSnapshot.width;
            const sy = prev.height / currentSnapshot.height;

            const controls = animate(
                indicatorEl,
                {
                    x: [dx, 0],
                    y: [dy, 0],
                    scaleX: [sx, 1],
                    scaleY: [sy, 1],
                },
                {
                    ...SPRING_TAB,
                    onComplete: () => {
                        indicatorEl.style.transform = '';
                    },
                },
            );

            return () => {
                controls.stop();
                indicatorEl.style.transform = '';
            };
        }

        return undefined;
    }, [active, reducedMotion]);

    return (
        <nav
            ref={navRef}
            aria-label={t('nav.ecosystem')}
            className="mb-8 flex flex-wrap items-center gap-1.5 border-b border-zinc-200 pb-3 dark:border-zinc-800"
        >
            {tabs.map((tab) => {
                const isActive = tab.key === active;
                return (
                    <Link
                        key={tab.key}
                        ref={isActive ? activeLinkRef : undefined}
                        href={tab.href}
                        aria-current={isActive ? 'page' : undefined}
                        className={`relative isolate rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${
                            isActive
                                ? 'text-white dark:text-zinc-950'
                                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white'
                        }`}
                    >
                        {isActive && (
                            <span
                                ref={indicatorRef}
                                aria-hidden="true"
                                style={{
                                    borderRadius: 6,
                                    transformOrigin: 'top left',
                                }}
                                className="pointer-events-none absolute inset-0 -z-10 bg-zinc-950 dark:bg-white"
                            />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                    </Link>
                );
            })}
        </nav>
    );
}
