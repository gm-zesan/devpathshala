import { Link, usePage } from '@inertiajs/react';
import { Menu, Moon, Search, ShieldCheck, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Container } from '@/components/kb/container';
import { useAppearance } from '@/hooks/use-appearance';
import { useLocale } from '@/hooks/use-locale';
import type { SharedKbProps } from '@/types/kb';

export function PublicHeader({ onOpenSearch }: { onOpenSearch: () => void }) {
    const { props, url } = usePage<SharedKbProps>();
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const { locale, t, localeUrl, switchLocaleUrl } = useLocale();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        if (!mobileMenuOpen) {
            return;
        }

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setMobileMenuOpen(false);
            }
        };

        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileMenuOpen]);

    const toggleTheme = () => {
        updateAppearance(resolvedAppearance === 'dark' ? 'light' : 'dark');
    };

    const isAdmin = Boolean(props.auth?.user?.is_admin);
    const rawPathname = url.split('?')[0] ?? '/';
    const cleanPathname =
        rawPathname === '/en'
            ? '/'
            : rawPathname.startsWith('/en/')
              ? rawPathname.slice(3)
              : rawPathname;

    const isReadingPage =
        /^\/(laravel-rust|laravel-go|shared)\/[^/]+$/.test(cleanPathname) ||
        /^\/tips\/[^/]+$/.test(cleanPathname);

    const rustHref = localeUrl('/tracks/laravel-rust');
    const goHref = localeUrl('/tracks/laravel-go');
    const sharedHref = localeUrl('/tracks/shared');
    const tipsHref = localeUrl('/tips');
    const homeHref = localeUrl('/');

    const bnSwitchUrl = switchLocaleUrl(url, 'bn');
    const enSwitchUrl = switchLocaleUrl(url, 'en');

    const visibleTrackSlugs = new Set(
        (props.tracks ?? props.navigation ?? []).map((tr) => tr.slug),
    );
    const showRust = visibleTrackSlugs.has('laravel-rust');
    const showGo = visibleTrackSlugs.has('laravel-go');
    const showShared = visibleTrackSlugs.has('shared');

    return (
        <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/85 text-zinc-950 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/85 dark:text-white">
            <Container
                className={`flex h-16 items-center justify-between gap-4 ${isReadingPage ? 'max-w-[1440px]' : ''}`}
            >
                <div className="flex items-center gap-6">
                    <Link
                        href={homeHref}
                        className="group flex items-center gap-2 font-semibold tracking-tight text-zinc-950 dark:text-white"
                    >
                        <AppLogoIcon className="size-5 shrink-0 text-zinc-950 transition-transform duration-150 group-hover:scale-[1.04] dark:text-white" />
                        <span className="text-[15.5px] font-semibold tracking-tight">
                            DevPathshala
                        </span>
                    </Link>

                    <nav
                        aria-label={t('nav.menu')}
                        className="hidden items-center gap-1 md:flex"
                    >
                        {showRust && (
                            <Link
                                href={rustHref}
                                className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                                    cleanPathname.startsWith(
                                        '/tracks/laravel-rust',
                                    ) ||
                                    cleanPathname.startsWith('/laravel-rust')
                                        ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-white'
                                        : 'text-muted-foreground hover:text-zinc-950 dark:hover:text-white'
                                }`}
                            >
                                {t('nav.rust')}
                            </Link>
                        )}
                        {showGo && (
                            <Link
                                href={goHref}
                                className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                                    cleanPathname.startsWith(
                                        '/tracks/laravel-go',
                                    ) || cleanPathname.startsWith('/laravel-go')
                                        ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-white'
                                        : 'text-muted-foreground hover:text-zinc-950 dark:hover:text-white'
                                }`}
                            >
                                {t('nav.go')}
                            </Link>
                        )}
                        <Link
                            href={tipsHref}
                            className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                                cleanPathname.startsWith('/tips')
                                    ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-white'
                                    : 'text-muted-foreground hover:text-zinc-950 dark:hover:text-white'
                            }`}
                        >
                            {t('nav.tips')}
                        </Link>
                    </nav>
                </div>

                <div className="flex items-center gap-2 sm:gap-3">
                    <button
                        type="button"
                        onClick={onOpenSearch}
                        aria-label={t('nav.search_aria')}
                        className="inline-flex h-9 items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100"
                    >
                        <Search className="size-3.5" />
                        <span className="hidden sm:inline">
                            {t('nav.search_placeholder')}
                        </span>
                        <kbd className="hidden rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 sm:inline dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                            ⌘K
                        </kbd>
                    </button>

                    {/* Quiet text language switcher: বাংলা / EN */}
                    <div
                        aria-label="Language"
                        className="flex items-center gap-1.5 px-1 text-xs"
                    >
                        <Link
                            href={bnSwitchUrl}
                            className={
                                locale === 'bn'
                                    ? 'font-medium text-zinc-950 dark:text-white'
                                    : 'text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                            }
                        >
                            বাংলা
                        </Link>
                        <span
                            aria-hidden="true"
                            className="text-zinc-300 dark:text-zinc-700"
                        >
                            /
                        </span>
                        <Link
                            href={enSwitchUrl}
                            className={
                                locale === 'en'
                                    ? 'font-medium text-zinc-950 dark:text-white'
                                    : 'text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                            }
                        >
                            EN
                        </Link>
                    </div>

                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={t('footer.toggle_theme')}
                        className="inline-flex size-9 items-center justify-center rounded-md text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                    >
                        <Sun className="hidden size-4 dark:block" />
                        <Moon className="block size-4 dark:hidden" />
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
                        aria-label={t('nav.mobile_menu')}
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
            </Container>

            {mobileMenuOpen && (
                <div className="border-t border-zinc-200/80 bg-white md:hidden dark:border-zinc-800 dark:bg-zinc-950">
                    <Container className="py-3">
                        <nav className="flex flex-col gap-1">
                            {showRust && (
                                <Link
                                    href={rustHref}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
                                >
                                    {t('nav.rust_track')}
                                </Link>
                            )}
                            {showGo && (
                                <Link
                                    href={goHref}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
                                >
                                    {t('nav.go_track')}
                                </Link>
                            )}
                            {showShared && (
                                <Link
                                    href={sharedHref}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
                                >
                                    {t('nav.shared_track')}
                                </Link>
                            )}
                            <Link
                                href={tipsHref}
                                onClick={() => setMobileMenuOpen(false)}
                                className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
                            >
                                {t('nav.tips_hub')}
                            </Link>
                        </nav>
                    </Container>
                </div>
            )}
        </header>
    );
}
