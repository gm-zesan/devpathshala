import { Link } from '@inertiajs/react';
import { Plus, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
    onOpenCommandMenu,
    actions,
}: {
    breadcrumbs?: BreadcrumbItemType[];
    onOpenCommandMenu?: () => void;
    actions?: ReactNode;
}) {
    return (
        <header className="sticky top-0 z-20 flex h-13 shrink-0 items-center justify-between gap-3 border-b border-zinc-200/70 bg-white/85 px-4 backdrop-blur-md sm:px-6 dark:border-zinc-800/80 dark:bg-[#111113]/85">
            <div className="flex min-w-0 items-center gap-2.5 text-sm">
                <SidebarTrigger
                    aria-label="Toggle sidebar"
                    className="-ml-1 size-8 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <div className="flex shrink-0 items-center gap-2">
                {onOpenCommandMenu && (
                    <button
                        type="button"
                        onClick={onOpenCommandMenu}
                        aria-label="Quick jump (⌘K)"
                        className="inline-flex h-8 items-center gap-2 rounded-lg border border-zinc-200/80 bg-zinc-50 px-2.5 text-xs text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
                    >
                        <Search className="size-3.5" />
                        <span className="hidden sm:inline">Quick jump...</span>
                        <kbd className="rounded border border-zinc-200 bg-white px-1 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                            ⌘K
                        </kbd>
                    </button>
                )}

                {actions ?? (
                    <Link
                        href="/admin/guides/create"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-950 px-3.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-zinc-950"
                    >
                        <Plus className="size-3.5" />
                        <span>New guide</span>
                    </Link>
                )}
            </div>
        </header>
    );
}
