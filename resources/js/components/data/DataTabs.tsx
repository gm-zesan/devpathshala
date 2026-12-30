import { Link } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';

type DataTabKey = 'benchmarks' | 'stats' | 'releases' | 'resources';

export function DataTabs({ active }: { active: DataTabKey }) {
    const { t, localeUrl } = useLocale();

    const tabs: { key: DataTabKey; href: string; label: string }[] = [
        {
            key: 'benchmarks',
            href: localeUrl('/benchmarks'),
            label: t('nav.benchmarks'),
        },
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

    return (
        <nav
            aria-label={t('nav.ecosystem')}
            className="mb-8 flex flex-wrap items-center gap-1.5 border-b border-zinc-200 pb-3 dark:border-zinc-800"
        >
            {tabs.map((tab) => {
                const isActive = tab.key === active;
                return (
                    <Link
                        key={tab.key}
                        href={tab.href}
                        aria-current={isActive ? 'page' : undefined}
                        className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                            isActive
                                ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white'
                        }`}
                    >
                        {tab.label}
                    </Link>
                );
            })}
        </nav>
    );
}
