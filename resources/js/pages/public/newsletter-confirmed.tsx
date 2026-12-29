import { Link } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Container } from '@/components/kb/container';
import { SeoHead } from '@/components/kb/seo-head';
import { useLocale } from '@/hooks/use-locale';
import type { SeoProps } from '@/types/kb';

export default function NewsletterConfirmedPage({
    email,
    seo,
}: {
    email: string;
    seo?: SeoProps;
}) {
    const { t, localeUrl } = useLocale();

    return (
        <>
            <SeoHead seo={seo} />
            <Container className="py-24">
                <div className="max-w-lg rounded-xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900">
                    <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-950 dark:border-zinc-800 dark:bg-zinc-950 dark:text-white">
                        <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <h1 className="text-2xl font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
                        {t('newsletter.confirmed_title')}
                    </h1>
                    <p className="mt-2 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        {email}
                    </p>
                    <p className="mt-4 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {t('newsletter.confirmed_body')}
                    </p>
                    <div className="mt-6">
                        <Link
                            href={localeUrl('/')}
                            className="inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-950 px-4 text-sm font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-zinc-950"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            {t('newsletter.back_home')}
                        </Link>
                    </div>
                </div>
            </Container>
        </>
    );
}
