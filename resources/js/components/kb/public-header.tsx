import { Link, usePage } from '@inertiajs/react';
import {
    ChevronDown,
    Menu,
    Moon,
    Search,
    ShieldCheck,
    Sun,
    X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Container } from '@/components/kb/container';
import {
    EASE_ENTER,
    EASE_EXIT,
    SPRING_TAB,
    SmoothCollapse,
    useSafeReducedMotion,
} from '@/components/motion';
import { useAppearance } from '@/hooks/use-appearance';
import { useLocale } from '@/hooks/use-locale';
import type { SharedKbProps } from '@/types/kb';

export function PublicHeader({ onOpenSearch }: { onOpenSearch: () => void }) {
    const { props, url } = usePage<SharedKbProps>();
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const { locale, t, localeUrl, switchLocaleUrl } = useLocale();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [ecosystemOpen, setEcosystemOpen] = useState(false);
    const [mobileEcosystemOpen, setMobileEcosystemOpen] = useState(false);
    const ecosystemRef = useRef<HTMLDivElement>(null);
    const ecosystemTriggerRef = useRef<HTMLButtonElement>(null);
    const mobileMenuId = useId();
    const reducedMotion = useSafeReducedMotion();

    useEffect(() => {
        if (!ecosystemOpen) {
            return;
        }

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setEcosystemOpen(false);
                ecosystemTriggerRef.current?.focus();
            }
        };

        const onClickOutside = (event: MouseEvent) => {
            if (
                ecosystemRef.current &&
                !ecosystemRef.current.contains(event.target as Node)
            ) {
                setEcosystemOpen(false);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        document.addEventListener('mousedown', onClickOutside);

        return () => {
            window.removeEventListener('keydown', onKeyDown);
            document.removeEventListener('mousedown', onClickOutside);
        };
    }, [ecosystemOpen]);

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
    const blogHref = localeUrl('/blog');
    const homeHref = localeUrl('/');

    const ecosystemLinks = [
        {
            href: localeUrl('/stats'),
            path: '/stats',
            label: t('nav.stats'),
            desc: t('nav.stats_desc'),
        },
        {
            href: localeUrl('/releases'),
            path: '/releases',
            label: t('nav.releases'),
            desc: t('nav.releases_desc'),
        },
        {
            href: localeUrl('/resources'),
            path: '/resources',
            label: t('nav.resources'),
            desc: t('nav.resources_desc'),
        },
    ];

    const isRustActive =
        cleanPathname.startsWith('/tracks/laravel-rust') ||
        cleanPathname.startsWith('/laravel-rust');
    const isGoActive =
        cleanPathname.startsWith('/tracks/laravel-go') ||
        cleanPathname.startsWith('/laravel-go');
    const isTipsActive = cleanPathname.startsWith('/tips');
    const isBlogActive = cleanPathname.startsWith('/blog');
    const isEcosystemActive = ecosystemLinks.some((item) =>
        cleanPathname.startsWith(item.path),
    );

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
                                className={`relative isolate rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors duration-150 ${
                                    isRustActive
                                        ? 'text-zinc-950 dark:text-white'
                                        : 'text-muted-foreground hover:text-zinc-950 dark:hover:text-white'
                                }`}
                            >
                                {isRustActive && (
                                    <motion.span
                                        aria-hidden="true"
                                        layoutId="public-header-active-pill"
                                        transition={
                                            reducedMotion
                                                ? { duration: 0 }
                                                : SPRING_TAB
                                        }
                                        style={{ borderRadius: 6 }}
                                        className="pointer-events-none absolute inset-0 -z-10 bg-zinc-100 dark:bg-zinc-800"
                                    />
                                )}
                                <span className="relative z-10">
                                    {t('nav.rust')}
                                </span>
                            </Link>
                        )}
                        {showGo && (
                            <Link
                                href={goHref}
                                className={`relative isolate rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors duration-150 ${
                                    isGoActive
                                        ? 'text-zinc-950 dark:text-white'
                                        : 'text-muted-foreground hover:text-zinc-950 dark:hover:text-white'
                                }`}
                            >
                                {isGoActive && (
                                    <motion.span
                                        aria-hidden="true"
                                        layoutId="public-header-active-pill"
                                        transition={
                                            reducedMotion
                                                ? { duration: 0 }
                                                : SPRING_TAB
                                        }
                                        style={{ borderRadius: 6 }}
                                        className="pointer-events-none absolute inset-0 -z-10 bg-zinc-100 dark:bg-zinc-800"
                                    />
                                )}
                                <span className="relative z-10">
                                    {t('nav.go')}
                                </span>
                            </Link>
                        )}
                        <Link
                            href={tipsHref}
                            className={`relative isolate rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors duration-150 ${
                                isTipsActive
                                    ? 'text-zinc-950 dark:text-white'
                                    : 'text-muted-foreground hover:text-zinc-950 dark:hover:text-white'
                            }`}
                        >
                            {isTipsActive && (
                                <motion.span
                                    aria-hidden="true"
                                    layoutId="public-header-active-pill"
                                    transition={
                                        reducedMotion
                                            ? { duration: 0 }
                                            : SPRING_TAB
                                    }
                                    style={{ borderRadius: 6 }}
                                    className="pointer-events-none absolute inset-0 -z-10 bg-zinc-100 dark:bg-zinc-800"
                                />
                            )}
                            <span className="relative z-10">
                                {t('nav.tips')}
                            </span>
                        </Link>

                        <Link
                            href={blogHref}
                            className={`relative isolate rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors duration-150 ${
                                isBlogActive
                                    ? 'text-zinc-950 dark:text-white'
                                    : 'text-muted-foreground hover:text-zinc-950 dark:hover:text-white'
                            }`}
                        >
                            {isBlogActive && (
                                <motion.span
                                    aria-hidden="true"
                                    layoutId="public-header-active-pill"
                                    transition={
                                        reducedMotion
                                            ? { duration: 0 }
                                            : SPRING_TAB
                                    }
                                    style={{ borderRadius: 6 }}
                                    className="pointer-events-none absolute inset-0 -z-10 bg-zinc-100 dark:bg-zinc-800"
                                />
                            )}
                            <span className="relative z-10">
                                {t('nav.blog')}
                            </span>
                        </Link>

                        <div
                            ref={ecosystemRef}
                            className="relative"
                            onMouseEnter={() => setEcosystemOpen(true)}
                            onMouseLeave={() => setEcosystemOpen(false)}
                        >
                            <button
                                ref={ecosystemTriggerRef}
                                type="button"
                                aria-expanded={ecosystemOpen}
                                aria-controls="ecosystem-dropdown-menu"
                                onClick={() =>
                                    setEcosystemOpen((prev) => !prev)
                                }
                                className={`relative isolate inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors duration-150 ${
                                    isEcosystemActive
                                        ? 'text-zinc-950 dark:text-white'
                                        : 'text-muted-foreground hover:text-zinc-950 dark:hover:text-white'
                                }`}
                            >
                                {isEcosystemActive && (
                                    <motion.span
                                        aria-hidden="true"
                                        layoutId="public-header-active-pill"
                                        transition={
                                            reducedMotion
                                                ? { duration: 0 }
                                                : SPRING_TAB
                                        }
                                        style={{ borderRadius: 6 }}
                                        className="pointer-events-none absolute inset-0 -z-10 bg-zinc-100 dark:bg-zinc-800"
                                    />
                                )}
                                <span className="relative z-10">
                                    {t('nav.ecosystem')}
                                </span>
                                <ChevronDown
                                    className={`relative z-10 size-3.5 transition-transform duration-150 ${
                                        ecosystemOpen ? 'rotate-180' : ''
                                    }`}
                                />
                            </button>

                            <AnimatePresence>
                                {ecosystemOpen && (
                                    <motion.div
                                        id="ecosystem-dropdown-menu"
                                        role="menu"
                                        initial={
                                            reducedMotion
                                                ? { opacity: 1, y: 0 }
                                                : { opacity: 0, y: -4 }
                                        }
                                        animate={{
                                            opacity: 1,
                                            y: 0,
                                            transition: reducedMotion
                                                ? { duration: 0 }
                                                : {
                                                      duration: 0.15,
                                                      ease: EASE_ENTER,
                                                  },
                                        }}
                                        exit={
                                            reducedMotion
                                                ? {
                                                      opacity: 0,
                                                      transition: {
                                                          duration: 0,
                                                      },
                                                  }
                                                : {
                                                      opacity: 0,
                                                      y: -4,
                                                      transition: {
                                                          duration: 0.1,
                                                          ease: EASE_EXIT,
                                                      },
                                                  }
                                        }
                                        className="absolute top-full left-0 z-50 pt-1.5"
                                    >
                                        <div className="w-72 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg dark:border-zinc-800 dark:bg-zinc-950">
                                            {ecosystemLinks.map((item) => {
                                                const active =
                                                    cleanPathname.startsWith(
                                                        item.path,
                                                    );
                                                return (
                                                    <Link
                                                        key={item.path}
                                                        href={item.href}
                                                        role="menuitem"
                                                        onClick={() =>
                                                            setEcosystemOpen(
                                                                false,
                                                            )
                                                        }
                                                        className={`block rounded-lg px-3 py-2 transition-colors ${
                                                            active
                                                                ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-900 dark:text-white'
                                                                : 'text-zinc-800 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-900/70'
                                                        }`}
                                                    >
                                                        <div className="text-sm font-medium">
                                                            {item.label}
                                                        </div>
                                                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                                                            {item.desc}
                                                        </div>
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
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
                        aria-controls={mobileMenuId}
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

            <SmoothCollapse
                open={mobileMenuOpen}
                id={mobileMenuId}
                className="md:hidden"
            >
                <div className="border-t border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-950">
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
                            <Link
                                href={blogHref}
                                onClick={() => setMobileMenuOpen(false)}
                                className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
                            >
                                {t('nav.blog')}
                            </Link>
                            <div className="border-t border-zinc-200/70 pt-1 dark:border-zinc-800/80">
                                <button
                                    type="button"
                                    aria-expanded={mobileEcosystemOpen}
                                    aria-controls="mobile-ecosystem-group"
                                    onClick={() =>
                                        setMobileEcosystemOpen((prev) => !prev)
                                    }
                                    className="flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-900"
                                >
                                    <span>{t('nav.ecosystem')}</span>
                                    <ChevronDown
                                        className={`size-4 transition-transform duration-200 ${
                                            mobileEcosystemOpen
                                                ? 'rotate-180'
                                                : ''
                                        }`}
                                    />
                                </button>
                                <SmoothCollapse
                                    open={mobileEcosystemOpen}
                                    id="mobile-ecosystem-group"
                                >
                                    <div className="ml-3 flex flex-col gap-0.5 border-l border-zinc-200 pl-3 dark:border-zinc-800">
                                        {ecosystemLinks.map((item) => (
                                            <Link
                                                key={item.path}
                                                href={item.href}
                                                onClick={() =>
                                                    setMobileMenuOpen(false)
                                                }
                                                className="rounded-md px-2.5 py-2 text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
                                            >
                                                {item.label}
                                            </Link>
                                        ))}
                                    </div>
                                </SmoothCollapse>
                            </div>
                        </nav>
                    </Container>
                </div>
            </SmoothCollapse>
        </header>
    );
}
