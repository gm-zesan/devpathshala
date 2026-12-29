import { Link, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { Container } from '@/components/kb/container';
import { SeoHead } from '@/components/kb/seo-head';
import { useLocale } from '@/hooks/use-locale';
import type { SeoProps } from '@/types/kb';

export default function NotFound({ seo }: { seo?: SeoProps }) {
    const { t, localeUrl } = useLocale();
    const [q, setQ] = useState('');

    return (
        <>
            <SeoHead seo={seo} />
            <main>
                <Container className="py-24 lg:py-32">
                    <div className="grid grid-cols-12 gap-x-6 lg:gap-x-8">
                        <div className="col-span-12 lg:col-span-8">
                            <p className="font-mono text-sm font-semibold text-primary">
                                404
                            </p>
                            <h1 className="mt-2 font-sans text-[36px] leading-[1.2] font-semibold tracking-[-0.03em] text-foreground sm:text-[40px]">
                                {t('not_found.title')}
                            </h1>
                            <p className="mt-3 max-w-xl text-base text-muted-foreground">
                                {t('not_found.description')}
                            </p>

                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    router.get(localeUrl('/search'), {
                                        q: q.trim(),
                                    });
                                }}
                                className="mt-8 flex max-w-md gap-2"
                            >
                                <div className="relative flex-1">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        type="search"
                                        value={q}
                                        onChange={(e) => setQ(e.target.value)}
                                        placeholder={t(
                                            'not_found.search_placeholder',
                                        )}
                                        className="min-h-[44px] w-full rounded-md border border-input bg-card py-2 pr-3 pl-9 text-sm text-foreground focus:border-primary focus:outline-none"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    className="min-h-[44px] rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                                >
                                    {t('search.button')}
                                </button>
                            </form>

                            <div className="mt-8 flex flex-wrap items-center gap-3 text-sm">
                                <Link
                                    href={localeUrl('/')}
                                    className="inline-flex min-h-[44px] items-center rounded-md border border-border bg-card px-4 py-2 font-medium text-foreground hover:border-primary"
                                >
                                    {t('not_found.home')}
                                </Link>
                                <Link
                                    href={localeUrl('/tracks/laravel-rust')}
                                    className="inline-flex min-h-[44px] items-center rounded-md border border-border bg-card px-4 py-2 font-medium text-foreground hover:border-primary"
                                >
                                    {t('nav.rust')}
                                </Link>
                                <Link
                                    href={localeUrl('/tips')}
                                    className="inline-flex min-h-[44px] items-center rounded-md border border-border bg-card px-4 py-2 font-medium text-foreground hover:border-primary"
                                >
                                    {t('nav.tips')}
                                </Link>
                            </div>
                        </div>
                    </div>
                </Container>
            </main>
        </>
    );
}
