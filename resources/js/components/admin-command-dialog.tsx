import { router, usePage } from '@inertiajs/react';
import {
    Activity,
    ArrowRight,
    BookText,
    Compass,
    ExternalLink,
    Eye,
    FolderTree,
    LayoutDashboard,
    Lightbulb,
    RefreshCw,
    Search,
    Settings,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { SharedKbProps } from '@/types/kb';

type QuickJumpItem = {
    id: string;
    group: string;
    title: string;
    subtitle?: string;
    href: string;
    kind: 'section' | 'action' | 'track' | 'guide';
};

export function AdminCommandDialog({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const { props } = usePage<SharedKbProps>();
    const [query, setQuery] = useState('');

    const items = useMemo<QuickJumpItem[]>(() => {
        const list: QuickJumpItem[] = [
            {
                id: 'nav-dashboard',
                group: 'Admin Pages',
                title: 'Dashboard',
                subtitle: '/admin',
                href: '/admin',
                kind: 'section',
            },
            {
                id: 'nav-articles',
                group: 'Admin Pages',
                title: 'Guides & Articles',
                subtitle: '/admin/articles',
                href: '/admin/articles',
                kind: 'section',
            },
            {
                id: 'nav-tracks',
                group: 'Admin Pages',
                title: 'Tracks & Modules',
                subtitle: '/admin/tracks',
                href: '/admin/tracks',
                kind: 'section',
            },
            {
                id: 'nav-tips',
                group: 'Admin Pages',
                title: 'Quick Tips',
                subtitle: '/admin/quick-tips',
                href: '/admin/quick-tips',
                kind: 'section',
            },
            {
                id: 'nav-subscribers',
                group: 'Admin Pages',
                title: 'Newsletter Subscribers',
                subtitle: '/admin/subscribers',
                href: '/admin/subscribers',
                kind: 'section',
            },
            {
                id: 'nav-new-guide',
                group: 'System & Actions',
                title: 'Create New Guide',
                subtitle: 'Generate frontmatter & Markdown file in kb/',
                href: '/admin/guides/create',
                kind: 'action',
            },
            {
                id: 'nav-sync',
                group: 'System & Actions',
                title: 'KB Sync Manager',
                subtitle: 'Sync Markdown & JSON into database',
                href: '/admin/sync',
                kind: 'action',
            },
            {
                id: 'nav-preview',
                group: 'System & Actions',
                title: 'Markdown Preview',
                subtitle: 'Test live Markdown rendering',
                href: '/admin/preview',
                kind: 'action',
            },
            {
                id: 'nav-search-health',
                group: 'System & Actions',
                title: 'Search Index Health (FTS5)',
                subtitle: 'Inspect and rebuild search index',
                href: '/admin/search-health',
                kind: 'action',
            },
            {
                id: 'nav-settings-profile',
                group: 'System & Actions',
                title: 'Profile Settings',
                subtitle: '/settings/profile',
                href: '/settings/profile',
                kind: 'section',
            },
            {
                id: 'nav-settings-security',
                group: 'System & Actions',
                title: 'Security Settings',
                subtitle: '/settings/security',
                href: '/settings/security',
                kind: 'section',
            },
            {
                id: 'nav-public',
                group: 'System & Actions',
                title: 'View Public Site',
                subtitle: '/',
                href: '/',
                kind: 'action',
            },
        ];

        for (const track of props.navigation ?? []) {
            list.push({
                id: `track-${track.slug}`,
                group: 'Learning Tracks',
                title: track.title_bn,
                subtitle: `${track.verified_count}/${track.total_count} ready · Filter guides`,
                href: `/admin/articles?track=${encodeURIComponent(track.slug)}`,
                kind: 'track',
            });

            for (const mod of track.modules ?? []) {
                for (const lesson of mod.lessons ?? []) {
                    if (lesson.status === 'verified' && lesson.url) {
                        list.push({
                            id: `lesson-${track.slug}-${lesson.lesson_key}`,
                            group: 'Verified Guides',
                            title: lesson.title_bn,
                            subtitle: `${track.title_bn} · ${mod.title_bn}`,
                            href: `/admin/articles?q=${encodeURIComponent(lesson.title_bn)}`,
                            kind: 'guide',
                        });
                    }
                }
            }
        }

        return list;
    }, [props.navigation]);

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) {
            return items.slice(0, 14);
        }

        return items
            .filter(
                (item) =>
                    item.title.toLowerCase().includes(needle) ||
                    (item.subtitle?.toLowerCase().includes(needle) ?? false) ||
                    item.group.toLowerCase().includes(needle),
            )
            .slice(0, 18);
    }, [items, query]);

    const handleSelect = (href: string) => {
        onOpenChange(false);
        setQuery('');
        router.visit(href);
    };

    const renderIcon = (item: QuickJumpItem) => {
        if (item.id === 'nav-dashboard') {
            return <LayoutDashboard className="size-4 text-zinc-400" />;
        }
        if (item.id === 'nav-articles') {
            return <BookText className="size-4 text-zinc-400" />;
        }
        if (item.id === 'nav-tracks') {
            return <FolderTree className="size-4 text-zinc-400" />;
        }
        if (item.id === 'nav-tips') {
            return <Lightbulb className="size-4 text-zinc-400" />;
        }
        if (item.id === 'nav-sync') {
            return (
                <RefreshCw className="size-4 text-zinc-500 dark:text-zinc-400" />
            );
        }
        if (item.id === 'nav-preview') {
            return <Eye className="size-4 text-zinc-400" />;
        }
        if (item.id === 'nav-search-health') {
            return <Activity className="size-4 text-zinc-400" />;
        }
        if (item.id === 'nav-public') {
            return <ExternalLink className="size-4 text-zinc-400" />;
        }
        if (item.id.startsWith('nav-settings')) {
            return <Settings className="size-4 text-zinc-400" />;
        }
        if (item.kind === 'track') {
            return (
                <Compass className="size-4 text-zinc-500 dark:text-zinc-400" />
            );
        }

        return <BookText className="size-4 text-zinc-400" />;
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!next) {
                    setQuery('');
                }
                onOpenChange(next);
            }}
        >
            <DialogContent className="max-w-lg overflow-hidden border border-zinc-200/90 bg-white p-0 shadow-lg dark:border-zinc-800 dark:bg-[#18181B]">
                <DialogHeader className="sr-only">
                    <DialogTitle>Quick Jump</DialogTitle>
                    <DialogDescription>
                        Quickly jump to any track, guide, or admin section.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex items-center border-b border-zinc-200/80 pr-12 pl-4 dark:border-zinc-800">
                    <Search className="mr-2.5 size-4 shrink-0 text-zinc-400" />
                    <input
                        type="text"
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search tracks, guides, settings, or actions..."
                        className="h-12 w-full bg-transparent text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
                    />
                    <kbd className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
                        ESC
                    </kbd>
                </div>

                <div className="max-h-80 overflow-y-auto p-2">
                    {filtered.length === 0 ? (
                        <div className="px-4 py-8 text-center text-sm text-zinc-500">
                            No matching results found.
                        </div>
                    ) : (
                        <div className="space-y-1">
                            {filtered.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => handleSelect(item.href)}
                                    className="group flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        {renderIcon(item)}
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                                {item.title}
                                            </p>
                                            {item.subtitle && (
                                                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                                                    {item.subtitle}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <ArrowRight className="size-3.5 shrink-0 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100" />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
