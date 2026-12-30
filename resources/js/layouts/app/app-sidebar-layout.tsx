import { usePage } from '@inertiajs/react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AdminCommandDialog } from '@/components/admin-command-dialog';
import { AppContent } from '@/components/app-content';
import { AppShell } from '@/components/app-shell';
import { AppSidebar } from '@/components/app-sidebar';
import { AppSidebarHeader } from '@/components/app-sidebar-header';
import {
    DURATION,
    EASE_ENTER,
    EASE_EXIT,
    useSafeReducedMotion,
} from '@/components/motion';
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
    const [commandOpen, setCommandOpen] = useState(false);
    const reducedMotion = useSafeReducedMotion();

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                setCommandOpen((prev) => !prev);
            }
        };

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    return (
        <AppShell variant="sidebar">
            <AppSidebar />
            <AppContent variant="sidebar">
                <div className="flex min-h-[calc(100vh-1rem)] flex-col overflow-y-auto rounded-xl border border-zinc-200/80 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)] md:h-[calc(100vh-1rem)] dark:border-zinc-800/90 dark:bg-[#111113]">
                    <AppSidebarHeader
                        breadcrumbs={breadcrumbs}
                        onOpenCommandMenu={() => setCommandOpen(true)}
                        actions={headerActions}
                    />

                    <AnimatePresence>
                        {props.flash?.success && (
                            <motion.div
                                key={`flash-success-${props.flash.success}`}
                                initial={
                                    reducedMotion
                                        ? { opacity: 1 }
                                        : { opacity: 0 }
                                }
                                animate={{
                                    opacity: 1,
                                    transition: reducedMotion
                                        ? { duration: 0 }
                                        : {
                                              duration: DURATION.color,
                                              ease: EASE_ENTER,
                                          },
                                }}
                                exit={{
                                    opacity: 0,
                                    transition: reducedMotion
                                        ? { duration: 0 }
                                        : {
                                              duration: DURATION.color,
                                              ease: EASE_EXIT,
                                          },
                                }}
                                className="w-full px-4 pt-5 sm:px-6 lg:px-8"
                            >
                                <div
                                    role="status"
                                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-medium text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                                >
                                    {props.flash.success}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <AnimatePresence>
                        {props.flash?.error && (
                            <motion.div
                                key={`flash-error-${props.flash.error}`}
                                initial={
                                    reducedMotion
                                        ? { opacity: 1 }
                                        : { opacity: 0 }
                                }
                                animate={{
                                    opacity: 1,
                                    transition: reducedMotion
                                        ? { duration: 0 }
                                        : {
                                              duration: DURATION.color,
                                              ease: EASE_ENTER,
                                          },
                                }}
                                exit={{
                                    opacity: 0,
                                    transition: reducedMotion
                                        ? { duration: 0 }
                                        : {
                                              duration: DURATION.color,
                                              ease: EASE_EXIT,
                                          },
                                }}
                                className="w-full px-4 pt-5 sm:px-6 lg:px-8"
                            >
                                <div
                                    role="alert"
                                    className="rounded-lg border border-red-200 bg-red-50/70 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                                >
                                    {props.flash.error}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div className="flex-1 p-4 sm:p-6 lg:p-8">{children}</div>
                </div>
            </AppContent>

            <AdminCommandDialog
                open={commandOpen}
                onOpenChange={setCommandOpen}
            />
        </AppShell>
    );
}
