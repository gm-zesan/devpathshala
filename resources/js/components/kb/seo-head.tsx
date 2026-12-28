import { Head } from '@inertiajs/react';
import type { SeoProps } from '@/types/kb';

export function SeoHead({ seo }: { seo?: SeoProps }) {
    if (!seo) {
        return null;
    }

    return (
        <Head title={seo.title}>
            <meta name="description" content={seo.description} />
            <meta name="robots" content={seo.robots || 'index, follow'} />
            <link rel="canonical" href={seo.canonical} />
            <meta property="og:title" content={seo.title} />
            <meta property="og:description" content={seo.description} />
            <meta property="og:type" content={seo.ogType || 'website'} />
            <meta property="og:locale" content="bn_BD" />
            <meta property="og:url" content={seo.canonical} />
            <meta name="twitter:card" content="summary" />
            <meta name="twitter:title" content={seo.title} />
            <meta name="twitter:description" content={seo.description} />
        </Head>
    );
}
