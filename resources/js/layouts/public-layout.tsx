import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { CommandPalette } from '@/components/kb/command-palette';
import { DevGridOverlay } from '@/components/kb/dev-grid-overlay';
import { PublicFooter } from '@/components/kb/public-footer';
import { PublicHeader } from '@/components/kb/public-header';
import { useLocale } from '@/hooks/use-locale';

export default function PublicLayout({ children }: { children: ReactNode }) {
    const [searchOpen, setSearchOpen] = useState(false);
    const { locale, t } = useLocale();

    useEffect(() => {
        if (typeof document !== 'undefined') {
            document.documentElement.lang = locale;
        }
    }, [locale]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (
                (event.metaKey || event.ctrlKey) &&
                event.key.toLowerCase() === 'k'
            ) {
                event.preventDefault();
                setSearchOpen((prev) => !prev);
                return;
            }

            if (
                event.key === '/' &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.altKey
            ) {
                const target = event.target as HTMLElement | null;
                const tagName = target?.tagName.toLowerCase();
                if (
                    tagName === 'input' ||
                    tagName === 'textarea' ||
                    tagName === 'select' ||
                    target?.isContentEditable
                ) {
                    return;
                }
                event.preventDefault();
                setSearchOpen(true);
            }
        };

        const onOpenSearchEvent = () => {
            setSearchOpen(true);
        };

        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('devpathshala:open-search', onOpenSearchEvent);

        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener(
                'devpathshala:open-search',
                onOpenSearchEvent,
            );
        };
    }, []);

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground">
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
            >
                {t('nav.skip_to_content')}
            </a>

            <PublicHeader onOpenSearch={() => setSearchOpen(true)} />

            <div id="main-content" className="flex-1">
                {children}
            </div>

            <PublicFooter />

            <CommandPalette
                open={searchOpen}
                onClose={() => setSearchOpen(false)}
            />

            <DevGridOverlay />
        </div>
    );
}
