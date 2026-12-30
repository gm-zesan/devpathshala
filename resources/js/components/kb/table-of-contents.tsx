import { ChevronDown, List } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useId, useState } from 'react';
import {
    SPRING_TAB,
    SmoothCollapse,
    useSafeReducedMotion,
} from '@/components/motion';
import { useLocale } from '@/hooks/use-locale';
import type { TocItem } from '@/types/kb';

export function TableOfContents({
    toc,
    variant = 'desktop',
}: {
    toc: TocItem[];
    variant?: 'mobile' | 'desktop';
}) {
    const { t } = useLocale();
    const reducedMotion = useSafeReducedMotion();
    const mobileListId = useId();
    const tocLayoutId = `docs-toc-active-${variant}`;
    const [activeId, setActiveId] = useState<string>('');
    const [mobileExpanded, setMobileExpanded] = useState(false);

    useEffect(() => {
        if (toc.length === 0 || typeof IntersectionObserver === 'undefined') {
            return;
        }

        const headingIds = toc.flatMap((item) => [
            item.id,
            ...item.children.map((c) => c.id),
        ]);

        const elements = headingIds
            .map((id) => document.getElementById(id))
            .filter((el): el is HTMLElement => el !== null);

        if (elements.length === 0) {
            return;
        }

        const firstId = elements[0]?.id;
        if (firstId) {
            setActiveId((prev) => prev || firstId);
        }

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort(
                        (a, b) =>
                            a.boundingClientRect.top - b.boundingClientRect.top,
                    );

                if (visible[0]?.target.id) {
                    setActiveId(visible[0].target.id);
                }
            },
            {
                rootMargin: '-88px 0px -65% 0px',
                threshold: [0, 1],
            },
        );

        for (const el of elements) {
            observer.observe(el);
        }

        return () => observer.disconnect();
    }, [toc]);

    if (toc.length === 0) {
        return null;
    }

    const renderList = (onPick?: () => void) => (
        <ul className="relative space-y-2 text-[12.5px] leading-snug">
            <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 left-0 w-px bg-zinc-200 dark:bg-zinc-800"
            />
            {toc.map((item) => {
                const isActive = activeId === item.id;

                return (
                    <li key={item.id}>
                        <a
                            href={`#${item.id}`}
                            onClick={onPick}
                            className={`relative block pl-3.5 transition-colors duration-150 ${
                                isActive
                                    ? 'font-medium text-zinc-950 dark:text-white'
                                    : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                            }`}
                        >
                            {isActive && (
                                <motion.span
                                    aria-hidden="true"
                                    layoutId={tocLayoutId}
                                    transition={
                                        reducedMotion
                                            ? { duration: 0 }
                                            : SPRING_TAB
                                    }
                                    className="pointer-events-none absolute top-0.5 bottom-0.5 left-0 w-[2px] rounded-full bg-zinc-950 dark:bg-white"
                                />
                            )}
                            {item.text}
                        </a>
                        {item.children.length > 0 && (
                            <ul className="mt-1.5 space-y-1.5">
                                {item.children.map((child) => {
                                    const childActive = activeId === child.id;

                                    return (
                                        <li key={child.id}>
                                            <a
                                                href={`#${child.id}`}
                                                onClick={onPick}
                                                className={`relative block pl-6 text-[12px] leading-snug transition-colors duration-150 ${
                                                    childActive
                                                        ? 'font-medium text-zinc-950 dark:text-white'
                                                        : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                                }`}
                                            >
                                                {childActive && (
                                                    <motion.span
                                                        aria-hidden="true"
                                                        layoutId={tocLayoutId}
                                                        transition={
                                                            reducedMotion
                                                                ? {
                                                                      duration: 0,
                                                                  }
                                                                : SPRING_TAB
                                                        }
                                                        className="pointer-events-none absolute top-0.5 bottom-0.5 left-0 w-[2px] rounded-full bg-zinc-950 dark:bg-white"
                                                    />
                                                )}
                                                {child.text}
                                            </a>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </li>
                );
            })}
        </ul>
    );

    if (variant === 'mobile') {
        return (
            <div className="mb-6 rounded-xl border border-zinc-200 bg-white xl:hidden dark:border-zinc-800 dark:bg-zinc-900">
                <button
                    type="button"
                    onClick={() => setMobileExpanded((prev) => !prev)}
                    aria-expanded={mobileExpanded}
                    aria-controls={mobileListId}
                    className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100"
                >
                    <span className="flex items-center gap-2">
                        <List className="size-4 text-primary" />
                        <span>{t('toc.heading')}</span>
                    </span>
                    <ChevronDown
                        className={`size-4 text-zinc-400 transition-transform duration-200 ${
                            mobileExpanded ? 'rotate-180' : ''
                        }`}
                    />
                </button>
                <SmoothCollapse open={mobileExpanded} id={mobileListId}>
                    <div className="border-t border-zinc-200 px-4 py-3 dark:border-zinc-800">
                        {renderList(() => setMobileExpanded(false))}
                    </div>
                </SmoothCollapse>
            </div>
        );
    }

    return (
        <aside className="hidden xl:block xl:w-[208px] xl:shrink-0">
            <div className="docs-scrollbar sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto py-8 pl-2">
                <p className="mb-3 font-mono text-[11px] font-medium tracking-wider text-zinc-400 uppercase dark:text-zinc-500">
                    {t('toc.heading')}
                </p>
                {renderList()}
            </div>
        </aside>
    );
}
