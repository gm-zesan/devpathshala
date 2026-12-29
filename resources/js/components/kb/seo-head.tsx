import { Head } from '@inertiajs/react';
import { useLocale } from '@/hooks/use-locale';
import type { SeoProps } from '@/types/kb';

export function SeoHead({ seo }: { seo?: SeoProps }) {
    const { isEn } = useLocale();

    if (!seo) {
        return null;
    }

    const alternates = seo.alternates ?? {};
    let ogImage = '/images/og-default.png';
    if (seo.canonical) {
        try {
            ogImage = new URL(
                '/images/og-default.png',
                seo.canonical,
            ).toString();
        } catch {
            ogImage = '/images/og-default.png';
        }
    }

    return (
        <Head title={seo.title}>
            <meta name="description" content={seo.description} />
            <meta name="robots" content={seo.robots || 'index, follow'} />
            <link rel="canonical" href={seo.canonical} />
            {alternates.bn && (
                <link rel="alternate" hrefLang="bn" href={alternates.bn} />
            )}
            {alternates.en && (
                <link rel="alternate" hrefLang="en" href={alternates.en} />
            )}
            {alternates['x-default'] && (
                <link
                    rel="alternate"
                    hrefLang="x-default"
                    href={alternates['x-default']}
                />
            )}
            <meta property="og:title" content={seo.title} />
            <meta property="og:description" content={seo.description} />
            <meta property="og:type" content={seo.ogType || 'website'} />
            <meta property="og:locale" content={isEn ? 'en_US' : 'bn_BD'} />
            <meta property="og:url" content={seo.canonical} />
            <meta property="og:image" content={ogImage} />
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:title" content={seo.title} />
            <meta name="twitter:description" content={seo.description} />
            <meta name="twitter:image" content={ogImage} />
        </Head>
    );
}
