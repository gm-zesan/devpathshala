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
    const [scrollProgress, setScrollProgress] = useState(0);
    const [overDarkHero, setOverDarkHero] = useState(false);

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

    const isHomePage = cleanPathname === '/';

    const isReadingPage =
        /^\/(laravel-rust|laravel-go|shared)\/[^/]+$/.test(cleanPathname) ||
        /^\/tips\/[^/]+$/.test(cleanPathname);

    useEffect(() => {
        if (!isHomePage) {
            setOverDarkHero(false);
            return;
        }

        const checkHeroScroll = () => {
            const heroEl = document.getElementById('hero-section');
            if (!heroEl) {
                setOverDarkHero(window.scrollY < 580);
                return;
            }
            const rect = heroEl.getBoundingClientRect();
            setOverDarkHero(rect.bottom > 64);
        };

        checkHeroScroll();
        window.addEventListener('scroll', checkHeroScroll, { passive: true });
        window.addEventListener('resize', checkHeroScroll, { passive: true });

        return () => {
            window.removeEventListener('scroll', checkHeroScroll);
            window.removeEventListener('resize', checkHeroScroll);
        };
    }, [isHomePage, rawPathname]);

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
    }, [isReadingPage, rawPathname]);

    const rustHref = localeUrl('/tracks/laravel-rust');
    const goHref = localeUrl('/tracks/laravel-go');
    const sharedHref = localeUrl('/tracks/shared');
    const tipsHref = localeUrl('/tips');
    const homeHref = localeUrl('/');

    const bnSwitchUrl = switchLocaleUrl(url, 'bn');
    const enSwitchUrl = switchLocaleUrl(url, 'en');

    const darkNav = isHomePage && overDarkHero;

    return (
        <header
            className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-200 ${
                darkNav
                    ? 'border-white/10 bg-[#09090B]/90 text-white'
                    : 'border-zinc-200/80 bg-white/85 text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950/85 dark:text-white'
            }`}
        >
            <Container className="flex h-16 items-center justify-between gap-4">
                <div className="flex items-center gap-6">
                    <Link
                        href={homeHref}
                        className={`group flex items-center gap-2.5 font-semibold tracking-tight ${
                            darkNav
                                ? 'text-white'
                                : 'text-zinc-950 dark:text-white'
                        }`}
                    >
                        <span
                            className={`inline-flex size-7 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-[1.03] ${
                                darkNav
                                    ? 'bg-white text-zinc-950'
                                    : 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                            }`}
                        >
                            <AppLogoIcon className="size-4" />
                        </span>
                        <span className="text-[15.5px] font-semibold tracking-tight">
                            DevPathshala
                        </span>
                    </Link>

                    <nav
                        aria-label={t('nav.menu')}
                        className="hidden items-center gap-1 md:flex"
                    >
                        <Link
                            href={rustHref}
                            className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                                cleanPathname.startsWith('/tracks/laravel-rust') ||
                                cleanPathname.startsWith('/laravel-rust')
                                    ? darkNav
                                        ? 'bg-white/10 text-white'
                                        : 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-white'
                                    : darkNav
                                      ? 'text-zinc-400 hover:text-white'
                                      : 'text-muted-foreground hover:text-zinc-950 dark:hover:text-white'
                            }`}
                        >
                            {t('nav.rust')}
                        </Link>
                        <Link
                            href={goHref}
                            className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                                cleanPathname.startsWith('/tracks/laravel-go') ||
                                cleanPathname.startsWith('/laravel-go')
                                    ? darkNav
                                        ? 'bg-white/10 text-white'
                                        : 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-white'
                                    : darkNav
                                      ? 'text-zinc-400 hover:text-white'
                                      : 'text-muted-foreground hover:text-zinc-950 dark:hover:text-white'
                            }`}
                        >
                            {t('nav.go')}
                        </Link>
                        <Link
                            href={tipsHref}
                            className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                                cleanPathname.startsWith('/tips')
                                    ? darkNav
                                        ? 'bg-white/10 text-white'
                                        : 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-white'
                                    : darkNav
                                      ? 'text-zinc-400 hover:text-white'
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
                        className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm transition-colors ${
                            darkNav
                                ? 'border-white/15 bg-white/[0.04] text-zinc-400 hover:border-white/25 hover:text-white'
                                : 'border-zinc-200 bg-zinc-50 text-zinc-500 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100'
                        }`}
                    >
                        <Search className="size-3.5" />
                        <span className="hidden sm:inline">
                            {t('nav.search_placeholder')}
                        </span>
                        <kbd
                            className={`hidden rounded border px-1.5 py-0.5 font-mono text-[10px] sm:inline ${
                                darkNav
                                    ? 'border-white/15 bg-white/10 text-zinc-300'
                                    : 'border-zinc-200 bg-white text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
                            }`}
                        >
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
                                    ? darkNav
                                        ? 'font-medium text-white'
                                        : 'font-medium text-zinc-950 dark:text-white'
                                    : darkNav
                                      ? 'text-zinc-400 transition-colors hover:text-white'
                                      : 'text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                            }
                        >
                            বাংলা
                        </Link>
                        <span
                            aria-hidden="true"
                            className={
                                darkNav
                                    ? 'text-zinc-700'
                                    : 'text-zinc-300 dark:text-zinc-700'
                            }
                        >
                            /
                        </span>
                        <Link
                            href={enSwitchUrl}
                            className={
                                locale === 'en'
                                    ? darkNav
                                        ? 'font-medium text-white'
                                        : 'font-medium text-zinc-950 dark:text-white'
                                    : darkNav
                                      ? 'text-zinc-400 transition-colors hover:text-white'
                                      : 'text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                            }
                        >
                            EN
                        </Link>
                    </div>

                    <button
                        type="button"
                        onClick={toggleTheme}
                        aria-label={
                            resolvedAppearance === 'dark'
                                ? t('theme.to_light')
                                : t('theme.to_dark')
                        }
                        className={`inline-flex size-9 items-center justify-center rounded-md transition-colors ${
                            darkNav
                                ? 'text-zinc-400 hover:bg-white/10 hover:text-white'
                                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white'
                        }`}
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
                            className={`hidden size-9 items-center justify-center rounded-md transition-colors sm:inline-flex ${
                                darkNav
                                    ? 'text-zinc-400 hover:bg-white/10 hover:text-white'
                                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white'
                            }`}
                        >
                            <ShieldCheck className="size-4" />
                        </Link>
                    )}

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((prev) => !prev)}
                        aria-label={t('nav.mobile_menu')}
                        aria-expanded={mobileMenuOpen}
                        className={`inline-flex size-9 items-center justify-center rounded-md md:hidden ${
                            darkNav
                                ? 'text-zinc-400 hover:bg-white/10 hover:text-white'
                                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white'
                        }`}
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
                <div
                    className={`border-t md:hidden ${
                        darkNav
                            ? 'border-white/10 bg-[#09090B]'
                            : 'border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-950'
                    }`}
                >
                    <Container className="py-3">
                        <nav className="flex flex-col gap-1">
                            <Link
                                href={rustHref}
                                onClick={() => setMobileMenuOpen(false)}
                                className={`rounded-md px-3 py-2.5 text-sm font-medium ${
                                    darkNav
                                        ? 'text-zinc-200 hover:bg-white/10'
                                        : 'text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900'
                                }`}
                            >
                                {t('nav.rust_track')}
                            </Link>
                            <Link
                                href={goHref}
                                onClick={() => setMobileMenuOpen(false)}
                                className={`rounded-md px-3 py-2.5 text-sm font-medium ${
                                    darkNav
                                        ? 'text-zinc-200 hover:bg-white/10'
                                        : 'text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900'
                                }`}
                            >
                                {t('nav.go_track')}
                            </Link>
                            <Link
                                href={sharedHref}
                                onClick={() => setMobileMenuOpen(false)}
                                className={`rounded-md px-3 py-2.5 text-sm font-medium ${
                                    darkNav
                                        ? 'text-zinc-200 hover:bg-white/10'
                                        : 'text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900'
                                }`}
                            >
                                {t('nav.shared_track')}
                            </Link>
                            <Link
                                href={tipsHref}
                                onClick={() => setMobileMenuOpen(false)}
                                className={`rounded-md px-3 py-2.5 text-sm font-medium ${
                                    darkNav
                                        ? 'text-zinc-200 hover:bg-white/10'
                                        : 'text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900'
                                }`}
                            >
                                {t('nav.tips_hub')}
                            </Link>
                        </nav>
                    </Container>
                </div>
            )}

            {isReadingPage && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
                >
                    <div
                        className="h-full w-full origin-left bg-zinc-950 transition-transform duration-75 ease-out motion-reduce:transition-none dark:bg-white"
                        style={{ transform: `scaleX(${scrollProgress})` }}
                    />
                </div>
            )}
        </header>
    );
}
