import { router } from '@inertiajs/react';
import { ExternalLink, Search } from 'lucide-react';
import { useState } from 'react';
import { Container } from '@/components/kb/container';
import { SeoHead } from '@/components/kb/seo-head';
import {
    SlidingIndicator,
    StaggerGroup,
    StaggerItem,
} from '@/components/motion';
import { useLocale } from '@/hooks/use-locale';
import type { ResourcesPageProps } from '@/types/data';

export default function ResourcesPage({
    locale,
    seo,
    track,
    groups,
}: ResourcesPageProps) {
    const isEn = locale === 'en';
    const { localeUrl } = useLocale();
    const [searchQuery, setSearchQuery] = useState('');

    const setTrack = (nextTrack: ResourcesPageProps['track']) => {
        router.get(
            localeUrl('/resources'),
            nextTrack === 'all' ? {} : { track: nextTrack },
            { preserveScroll: true, preserveState: true },
        );
    };

    const q = searchQuery.trim().toLowerCase();
    const filteredGroups = groups
        .map((g) => ({
            ...g,
            items: q
                ? g.items.filter(
                      (it) =>
                          it.title.toLowerCase().includes(q) ||
                          (it.description ?? '').toLowerCase().includes(q) ||
                          it.domain.toLowerCase().includes(q),
                  )
                : g.items,
        }))
        .filter((g) => g.items.length > 0);

    return (
        <>
            <SeoHead seo={seo} />
            <Container className="py-10 sm:py-12">
                <header className="mb-8 space-y-3">
                    <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
                        {isEn
                            ? 'Resources: official docs, repos, packages and announcements'
                            : 'রিসোর্স: official docs, repo, package আর ঘোষণা'}
                    </h1>
                    <p className="max-w-3xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {isEn
                            ? 'The official links that help most while learning, organized in one place. Every link has been checked.'
                            : 'শেখার সময় যে official link গুলো সবচেয়ে বেশি কাজে লাগে, সেগুলো এখানে গুছিয়ে রাখা। প্রতিটি link যাচাই করা।'}
                    </p>
                </header>

                {/* Track filter + quick search */}
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div className="inline-flex rounded-lg border border-zinc-200 p-0.5 dark:border-zinc-800">
                        {(
                            [
                                ['all', isEn ? 'All' : 'সব'],
                                ['laravel-rust', 'Laravel Rust'],
                                ['laravel-go', 'Laravel Go'],
                                ['shared', isEn ? 'Shared' : 'শেয়ার্ড'],
                            ] as const
                        ).map(([key, label]) => {
                            const isActive = track === key;
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    aria-pressed={isActive}
                                    onClick={() => setTrack(key)}
                                    className={`relative isolate rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-150 ${
                                        isActive
                                            ? 'text-white dark:text-zinc-950'
                                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    {isActive && (
                                        <SlidingIndicator layoutId="resources-track" />
                                    )}
                                    <span className="relative z-10">
                                        {label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative w-full sm:w-64">
                        <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-zinc-400" />
                        <input
                            id="resources-search"
                            name="q"
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={
                                isEn ? 'Filter resources...' : 'রিসোর্স খুঁজুন...'
                            }
                            className="w-full rounded-md border border-zinc-200 bg-white py-1.5 pr-3 pl-9 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                        />
                    </div>
                </div>

                {filteredGroups.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200 p-8 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                        {isEn
                            ? 'No resources have been added yet.'
                            : 'এখনো কোনো resource যোগ করা হয়নি।'}
                    </div>
                ) : (
                    <div className="space-y-10">
                        {filteredGroups.map((group) => (
                            <section key={group.category} className="space-y-4">
                                <h2 className="border-b border-zinc-200 pb-2 text-lg font-semibold text-zinc-950 dark:border-zinc-800 dark:text-white">
                                    {group.label}
                                </h2>
                                <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {group.items.map((item, idx) => (
                                        <StaggerItem
                                            as="a"
                                            key={item.slug}
                                            index={q ? 0 : idx}
                                            delayMs={q ? 0 : undefined}
                                            href={item.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="group flex flex-col justify-between rounded-xl border border-zinc-200 p-5 transition-[border-color,background-color] duration-150 hover:border-zinc-400 hover:bg-zinc-50 focus-visible:border-zinc-400 focus-visible:bg-zinc-50 dark:border-zinc-800 dark:hover:border-zinc-600 dark:hover:bg-zinc-900 dark:focus-visible:border-zinc-600 dark:focus-visible:bg-zinc-900"
                                        >
                                            <div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="font-semibold text-zinc-950 group-hover:underline dark:text-white">
                                                        {item.title}
                                                    </span>
                                                    <ExternalLink className="mt-0.5 size-4 shrink-0 text-zinc-400 transition-transform duration-150 group-hover:translate-x-[2px] group-hover:-translate-y-[2px] group-focus-visible:translate-x-[2px] group-focus-visible:-translate-y-[2px]" />
                                                </div>
                                                {item.description && (
                                                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                                                        {item.description}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="mt-4 flex items-center justify-between gap-2 font-mono text-xs text-zinc-500">
                                                <span>{item.domain}</span>
                                                {item.isOfficial && (
                                                    <span className="rounded border border-zinc-300 px-1.5 py-0.5 text-[10px] uppercase dark:border-zinc-700">
                                                        official
                                                    </span>
                                                )}
                                            </div>
                                        </StaggerItem>
                                    ))}
                                </StaggerGroup>
                            </section>
                        ))}
                    </div>
                )}
            </Container>
        </>
    );
}
