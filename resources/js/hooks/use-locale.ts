import { usePage } from '@inertiajs/react';

export type Locale = 'bn' | 'en';

interface LocalePageProps {
    locale?: Locale;
    availableLocales?: Locale[];
    translations?: Record<string, string>;
    [key: string]: unknown;
}

export function useLocale() {
    const props = usePage<LocalePageProps>().props;
    const locale: Locale = props.locale === 'en' ? 'en' : 'bn';
    const availableLocales: Locale[] = props.availableLocales ?? ['bn', 'en'];
    const translations: Record<string, string> = props.translations ?? {};

    function t(
        key: string,
        params?: Record<string, string | number>,
    ): string {
        let text = translations[key] ?? key;

        if (params) {
            for (const [paramKey, paramValue] of Object.entries(params)) {
                const formatted =
                    typeof paramValue === 'number'
                        ? formatNumber(paramValue)
                        : paramValue;
                text = text.replaceAll(`:${paramKey}`, formatted);
            }
        }

        return text;
    }

    function formatNumber(value: number): string {
        return new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-US').format(
            value,
        );
    }

    function formatDate(dateString: string | null | undefined): string {
        if (!dateString) {
            return '';
        }

        const parsed = new Date(`${dateString}T00:00:00Z`);
        if (Number.isNaN(parsed.getTime())) {
            return dateString;
        }

        return new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC',
        }).format(parsed);
    }

    function localeUrl(path: string, targetLocale: Locale = locale): string {
        const clean = path.startsWith('/') ? path : `/${path}`;
        const stripped =
            clean === '/en'
                ? '/'
                : clean.startsWith('/en/')
                  ? clean.slice(3)
                  : clean;

        if (targetLocale === 'en') {
            return stripped === '/' ? '/en' : `/en${stripped}`;
        }

        return stripped;
    }

    function switchLocaleUrl(currentUrl: string, targetLocale: Locale): string {
        const [pathname, query] = currentUrl.split('?');
        const nextPath = localeUrl(pathname || '/', targetLocale);
        return query ? `${nextPath}?${query}` : nextPath;
    }

    return {
        locale,
        isEn: locale === 'en',
        isBn: locale === 'bn',
        availableLocales,
        t,
        formatNumber,
        formatDate,
        localeUrl,
        switchLocaleUrl,
    };
}
