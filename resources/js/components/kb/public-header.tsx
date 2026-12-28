import { Link, usePage } from '@inertiajs/react';
import { Menu, Moon, Search, ShieldCheck, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppearance } from '@/hooks/use-appearance';
import type { SharedKbProps } from '@/types/kb';

export function PublicHeader({ onOpenSearch }: { onOpenSearch: () => void }) {
    const { props, url } = usePage<SharedKbProps>();
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [scrollProgress, setScrollProgress] = useState(0);

    const toggleTheme = () => {
        updateAppearance(resolvedAppearance === 'dark' ? 'light' : 'dark');
    };

    const isAdmin = Boolean(props.auth?.user?.is_admin);
    const pathname = url.split('?')[0] ?? '/';
    const isReadingPage =
        /^\/(laravel-rust|laravel-go|shared)\/[^/]+$/.test(pathname) ||
        /^\/tips\/[^/]+$/.test(pathname);

    useEffect(() => {
        if (!isReadingPage) {
            setScrollProgress(0);

            return;
        }

        const updateProgress = () => {
            const doc = document.documentElement;
            const maxScroll = Math.max(
                1,
                doc.scrollHeight - window.innerHeight,
            );
            const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
            setScrollProgress(ratio);
        };

        updateProgress();
        window.addEventListener('scroll', updateProgress, { passive: true });
        window.addEventListener('resize', updateProgress, { passive: true });

        return () => {
            window.removeEventListener('scroll', updateProgress);
            window.removeEventListener('resize', updateProgress);
        };
    }, [isReadingPage, pathname]);

    return (
        <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/85">
            <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                <div className="flex items-center gap-6">
                    <Link
                        href="/"
                        className="flex items-center gap-2 font-semibold tracking-tight text-zinc-950 dark:text-white"
                    >
                        <span className="inline-flex size-6 items-center justify-center rounded-md bg-primary font-mono text-[11px] font-semibold text-primary-foreground">
                            DP
                        </span>
                        <span className="text-base">DevPathshala</span>
                    </Link>

                    <nav
                        aria-label="প্রধান মেনু"
                        className="hidden items-center gap-1 md:flex"
                    >
                        <Link
                            href="/tracks/laravel-rust"
                            className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                                url.startsWith('/tracks/laravel-rust') ||
                                url.startsWith('/laravel-rust')
                                    ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800/80 dark:text-white'
                                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                            }`}
                        >
                            Laravel Rust
                        </Link>
                        <Link
                            href="/tracks/laravel-go"
                            className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                                url.startsWith('/tracks/laravel-go') ||
                                url.startsWith('/laravel-go')
                                    ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800/80 dark:text-white'
                                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                            }`}
                        >
                            Laravel Go
                        </Link>
                        <Link
                            href="/tips"
                            className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                                url.startsWith('/tips')
                                    ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800/80 dark:text-white'
                                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                            }`}
                        >
                            Quick Tips
                        </Link>
                    </nav>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={onOpenSearch}
                        aria-label="কনটেন্ট খুঁজুন (Cmd+K)"
                        className="inline-flex h-9 items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
                    >
                        <Search className="size-3.5" />
                        <span className="hidden sm:inline">খুঁজুন...</span>
                        <kbd className="hidden rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                            ⌘K
                        </kbd>
                    </button>

                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={
                            resolvedAppearance === 'dark'
                                ? 'লাইট থিম চালু করো'
                                : 'ডার্ক থিম চালু করো'
                        }
                        className="inline-flex size-9 items-center justify-center rounded-md text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                    >
                        {resolvedAppearance === 'dark' ? (
                            <Sun className="size-4" />
                        ) : (
                            <Moon className="size-4" />
                        )}
                    </button>

                    {isAdmin && (
                        <Link
                            href="/admin"
                            aria-label="Admin Panel"
                            title="Admin Panel"
                            className="hidden size-9 items-center justify-center rounded-md text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 sm:inline-flex dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                        >
                            <ShieldCheck className="size-4" />
                        </Link>
                    )}

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                        aria-label="মোবাইল মেনু"
                        aria-expanded={mobileMenuOpen}
                        className="inline-flex size-9 items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 md:hidden dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                    >
                        {mobileMenuOpen ? (
                            <X className="size-4" />
                        ) : (
                            <Menu className="size-4" />
                        )}
                    </button>
                </div>
            </div>

            {mobileMenuOpen && (
                <div className="border-t border-zinc-200/80 bg-white px-4 py-3 md:hidden dark:border-zinc-800 dark:bg-zinc-950">
                    <nav className="flex flex-col gap-1">
                        <Link
                            href="/tracks/laravel-rust"
                            onClick={() => setMobileMenuOpen(false)}
                            className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
                        >
                            Laravel Rust ট্র্যাক
                        </Link>
                        <Link
                            href="/tracks/laravel-go"
                            onClick={() => setMobileMenuOpen(false)}
                            className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
                        >
                            Laravel Go ট্র্যাক
                        </Link>
                        <Link
                            href="/tracks/shared"
                            onClick={() => setMobileMenuOpen(false)}
                            className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
                        >
                            শেয়ার্ড তুলনা ও কনসেপ্ট
                        </Link>
                        <Link
                            href="/tips"
                            onClick={() => setMobileMenuOpen(false)}
                            className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
                        >
                            Quick Tips হাব
                        </Link>
                    </nav>
                </div>
            )}

            {isReadingPage && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
                >
                    <div
                        className="h-full w-full origin-left bg-teal-600 transition-transform duration-75 ease-out motion-reduce:transition-none dark:bg-teal-400"
                        style={{ transform: `scaleX(${scrollProgress})` }}
                    />
                </div>
            )}
        </header>
    );
}
