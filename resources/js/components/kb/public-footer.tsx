import { Link, usePage } from '@inertiajs/react';
import { Moon, Sun } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Container } from '@/components/kb/container';
import { NewsletterSection } from '@/components/kb/newsletter-section';
import { useAppearance } from '@/hooks/use-appearance';
import { useLocale } from '@/hooks/use-locale';
import type { SharedKbProps } from '@/types/kb';

export function PublicFooter() {
    const { props, url } = usePage<SharedKbProps>();
    const { locale, t, localeUrl, switchLocaleUrl } = useLocale();
    const { resolvedAppearance, updateAppearance } = useAppearance();

    const visibleTrackSlugs = new Set(
        (props.tracks ?? props.navigation ?? []).map((tr) => tr.slug),
    );
    const showRust = visibleTrackSlugs.has('laravel-rust');
    const showGo = visibleTrackSlugs.has('laravel-go');
    const showShared = visibleTrackSlugs.has('shared');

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

    return (
        <footer className="border-t border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <Container className={isReadingPage ? 'max-w-[1440px]' : undefined}>
                {/* Top Band: Integrated Newsletter Subscription */}
                <NewsletterSection />

                {/* Middle Band: Brand Identity & 3 Link Columns */}
                <div className="grid grid-cols-12 gap-x-6 gap-y-12 border-t border-zinc-200/70 py-14 lg:gap-x-8 lg:py-16 dark:border-zinc-800/80">
                    {/* Col 1..5: Brand Identity */}
                    <div className="col-span-12 lg:col-span-5">
                        <Link
                            href={localeUrl('/')}
                            className="group inline-flex items-center gap-2 font-semibold tracking-tight text-zinc-950 dark:text-white"
                        >
                            <AppLogoIcon className="size-5 shrink-0 text-zinc-950 transition-transform duration-150 group-hover:scale-[1.04] dark:text-white" />
                            <span className="text-[15.5px] font-semibold tracking-tight">
                                DevPathshala
                            </span>
                        </Link>

                        <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                            {t('footer.tagline')}
                        </p>

                        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-zinc-200/80 bg-zinc-50/80 px-3 py-1 font-mono text-[11px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
                            <span
                                className="inline-block size-1.5 rounded-full bg-[#16A34A]"
                                aria-hidden="true"
                            />
                            <span>{t('footer.status_verified')}</span>
                        </div>
                    </div>

                    {/* Col 6..12: 3 Pure Link Columns */}
                    <nav
                        aria-label={t('footer.nav_aria')}
                        className="col-span-12 grid grid-cols-12 gap-x-6 gap-y-8 lg:col-span-7 lg:gap-x-8"
                    >
                        <div className="col-span-6 sm:col-span-3">
                            <h3 className="font-mono text-[11px] font-medium tracking-wider text-zinc-950 uppercase dark:text-white">
                                {t('footer.tracks_col')}
                            </h3>
                            <ul className="mt-4 space-y-2.5 text-sm text-zinc-500 dark:text-zinc-400">
                                {showRust && (
                                    <li>
                                        <Link
                                            href={localeUrl(
                                                '/tracks/laravel-rust',
                                            )}
                                            className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                        >
                                            {t('nav.rust')}
                                        </Link>
                                    </li>
                                )}
                                {showGo && (
                                    <li>
                                        <Link
                                            href={localeUrl(
                                                '/tracks/laravel-go',
                                            )}
                                            className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                        >
                                            {t('nav.go')}
                                        </Link>
                                    </li>
                                )}
                                {showShared && (
                                    <li>
                                        <Link
                                            href={localeUrl('/tracks/shared')}
                                            className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                        >
                                            {t('nav.shared')}
                                        </Link>
                                    </li>
                                )}
                                <li>
                                    <Link
                                        href={localeUrl('/tips')}
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('nav.tips')}
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div className="col-span-6 sm:col-span-3">
                            <h3 className="font-mono text-[11px] font-medium tracking-wider text-zinc-950 uppercase dark:text-white">
                                {t('footer.docs_col')}
                            </h3>
                            <ul className="mt-4 space-y-2.5 text-sm text-zinc-500 dark:text-zinc-400">
                                <li>
                                    <Link
                                        href={localeUrl(
                                            '/laravel-rust/getting-started-with-laravel-rust',
                                        )}
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('footer.rust_intro')}
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={localeUrl(
                                            '/laravel-go/getting-started-with-laravel-go',
                                        )}
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('footer.go_intro')}
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={localeUrl(
                                            '/laravel-go/laravel-go-vs-laravel-php',
                                        )}
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('footer.go_vs_php')}
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={localeUrl(
                                            '/laravel-go/build-a-url-shortener-with-laravel-go',
                                        )}
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('footer.shortener_project')}
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div className="col-span-6 sm:col-span-3">
                            <h3 className="font-mono text-[11px] font-medium tracking-wider text-zinc-950 uppercase dark:text-white">
                                {t('footer.ecosystem_col')}
                            </h3>
                            <ul className="mt-4 space-y-2.5 text-sm text-zinc-500 dark:text-zinc-400">
                                <li>
                                    <Link
                                        href={localeUrl('/benchmarks')}
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('nav.benchmarks')}
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={localeUrl('/stats')}
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('nav.stats')}
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={localeUrl('/releases')}
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('nav.releases')}
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={localeUrl('/resources')}
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('nav.resources')}
                                    </Link>
                                </li>
                            </ul>
                        </div>

                        <div className="col-span-6 sm:col-span-3">
                            <h3 className="font-mono text-[11px] font-medium tracking-wider text-zinc-950 uppercase dark:text-white">
                                {t('footer.resources_col')}
                            </h3>
                            <ul className="mt-4 space-y-2.5 text-sm text-zinc-500 dark:text-zinc-400">
                                <li>
                                    <Link
                                        href={localeUrl('/blog')}
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('nav.blog')}
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={localeUrl('/search')}
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('nav.search')}
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href={localeUrl('/tips')}
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('nav.tips_hub')}
                                    </Link>
                                </li>
                                <li>
                                    <a
                                        href="/sitemap.xml"
                                        className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                                    >
                                        {t('nav.sitemap')}
                                    </a>
                                </li>
                            </ul>
                        </div>
                    </nav>
                </div>

                {/* Bottom Utility & Copyright Bar */}
                <div className="flex flex-col gap-4 border-t border-zinc-200/70 py-7 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800/80 dark:text-zinc-400">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <p>{t('footer.copyright')}</p>
                        <span
                            aria-hidden="true"
                            className="hidden text-zinc-300 sm:inline dark:text-zinc-700"
                        >
                            ·
                        </span>
                        <p className="font-mono text-[11px]">
                            {t('footer.built_note')}
                        </p>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5">
                            <Link
                                href={switchLocaleUrl(url, 'bn')}
                                className={
                                    locale === 'bn'
                                        ? 'font-medium text-zinc-950 dark:text-white'
                                        : 'transition-colors hover:text-zinc-950 dark:hover:text-white'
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
                                href={switchLocaleUrl(url, 'en')}
                                className={
                                    locale === 'en'
                                        ? 'font-medium text-zinc-950 dark:text-white'
                                        : 'transition-colors hover:text-zinc-950 dark:hover:text-white'
                                }
                            >
                                EN
                            </Link>
                        </div>

                        <span
                            aria-hidden="true"
                            className="text-zinc-300 dark:text-zinc-700"
                        >
                            |
                        </span>

                        <button
                            type="button"
                            onClick={() =>
                                updateAppearance(
                                    resolvedAppearance === 'dark'
                                        ? 'light'
                                        : 'dark',
                                )
                            }
                            className="inline-flex items-center gap-1.5 transition-colors hover:text-zinc-950 dark:hover:text-white"
                        >
                            <Sun className="hidden size-3.5 dark:block" />
                            <Moon className="block size-3.5 dark:hidden" />
                            <span>{t('footer.toggle_theme')}</span>
                        </button>
                    </div>
                </div>
            </Container>
        </footer>
    );
}
