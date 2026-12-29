import { ChevronDown, List } from 'lucide-react';
import { useEffect, useState } from 'react';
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
        <ul className="space-y-2.5 text-[13px] leading-snug">
            {toc.map((item) => {
                const isActive = activeId === item.id;

                return (
                    <li key={item.id}>
                        <a
                            href={`#${item.id}`}
                            onClick={onPick}
                            className={`block transition-colors duration-150 ${
                                isActive
                                    ? 'font-medium text-zinc-950 dark:text-white'
                                    : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                            }`}
                        >
                            {item.text}
                        </a>
                        {item.children.length > 0 && (
                            <ul className="mt-2 space-y-2 pl-3">
                                {item.children.map((child) => {
                                    const childActive = activeId === child.id;

                                    return (
                                        <li key={child.id}>
                                            <a
                                                href={`#${child.id}`}
                                                onClick={onPick}
                                                className={`block text-[12.5px] leading-snug transition-colors duration-150 ${
                                                    childActive
                                                        ? 'font-medium text-zinc-950 dark:text-white'
                                                        : 'text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                                }`}
                                            >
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
                    className="flex min-h-[44px] w-full items-center justify-between px-4 py-2.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100"
                >
                    <span className="flex items-center gap-2">
                        <List className="size-4 text-primary" />
                        <span>{t('toc.heading')}</span>
                    </span>
                    <ChevronDown
                        className={`size-4 text-zinc-400 transition-transform ${
                            mobileExpanded ? 'rotate-180' : ''
                        }`}
                    />
                </button>
                {mobileExpanded && (
                    <div className="border-t border-zinc-200 px-4 py-3 dark:border-zinc-800">
                        {renderList(() => setMobileExpanded(false))}
                    </div>
                )}
            </div>
        );
    }

    return (
        <aside className="hidden xl:col-span-3 xl:block">
            <div className="sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto py-10 pl-4">
                <p className="mb-3 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    {t('toc.heading')}
                </p>
                {renderList()}
            </div>
        </aside>
    );
}
