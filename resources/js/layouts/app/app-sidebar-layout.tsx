import { usePage } from '@inertiajs/react';
import { Moon, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import { useAppearance } from '@/hooks/use-appearance';
import type { AppLayoutProps } from '@/types';
import type { SharedKbProps } from '@/types/kb';

export default function AppSidebarLayout({
    children,
    breadcrumbs = [],
    headerActions,
}: AppLayoutProps & {
    headerActions?: ReactNode;
}) {
    const { props } = usePage<SharedKbProps>();
    const { resolvedAppearance, updateAppearance } = useAppearance();

    const defaultActions = (
        <button
            type="button"
            onClick={() =>
                updateAppearance(
                    resolvedAppearance === 'dark' ? 'light' : 'dark',
                )
            }
            aria-label={
                resolvedAppearance === 'dark'
                    ? 'লাইট থিম চালু করো'
                    : 'ডার্ক থিম চালু করো'
            }
            className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-card text-foreground transition-colors hover:border-primary"
        >
            {resolvedAppearance === 'dark' ? (
                <Sun className="size-4" />
            ) : (
                <Moon className="size-4" />
            )}
        </button>
    );

    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent variant="sidebar" className="min-w-0 overflow-x-clip">
                <AppSidebarHeader
                    breadcrumbs={breadcrumbs}
                    actions={headerActions ?? defaultActions}
                />
                {props.flash?.success && (
                    <div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
                        <div
                            role="status"
                            className="rounded-md border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-medium text-primary"
                        >
                            {props.flash.success}
                        </div>
                    </div>
                )}
                {props.flash?.error && (
                    <div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 lg:px-8">
                        <div
                            role="alert"
                            className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
                        >
                            {props.flash.error}
                        </div>
                    </div>
                )}
                {children}
            </AppContent>
        </AppShell>
    );
}
