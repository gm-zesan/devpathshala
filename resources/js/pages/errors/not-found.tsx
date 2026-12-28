import { Link, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { SeoHead } from '@/components/kb/seo-head';
import type { SeoProps } from '@/types/kb';

export default function NotFound({ seo }: { seo?: SeoProps }) {
    const [q, setQ] = useState('');

    return (
        <>
            <SeoHead seo={seo} />
            <main className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
                <p className="font-mono text-sm font-semibold text-primary">
                    404
                </p>
                <h1 className="mt-2 text-3xl font-semibold text-foreground">
                    পাতা পাওয়া যায়নি
                </h1>
                <p className="mt-3 text-base text-muted-foreground">
                    তুমি যে ঠিকানাটি খুঁজছ তা সরানো হয়েছে বা এখনো তৈরি হয়নি। নিচের সার্চ
                    থেকে খুঁজে নাও অথবা ট্র্যাক পাতায় যাও।
                </p>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        router.get('/search', { q: q.trim() });
                    }}
                    className="mx-auto mt-8 flex max-w-md gap-2"
                >
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="search"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="গাইড বা টিপস খুঁজুন..."
                            className="min-h-[44px] w-full rounded-md border border-input bg-card py-2 pr-3 pl-9 text-sm text-foreground focus:border-primary focus:outline-none"
                        />
                    </div>
                    <button
                        type="submit"
                        className="min-h-[44px] rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                    >
                        খুঁজুন
                    </button>
                </form>

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-sm">
                    <Link
                        href="/"
                        className="inline-flex min-h-[44px] items-center rounded-md border border-border bg-card px-4 py-2 font-semibold text-foreground hover:border-primary"
                    >
                        হোম পেজ
                    </Link>
                    <Link
                        href="/tracks/laravel-rust"
                        className="inline-flex min-h-[44px] items-center rounded-md border border-border bg-card px-4 py-2 font-semibold text-foreground hover:border-primary"
                    >
                        Laravel Rust
                    </Link>
                    <Link
                        href="/tips"
                        className="inline-flex min-h-[44px] items-center rounded-md border border-border bg-card px-4 py-2 font-semibold text-foreground hover:border-primary"
                    >
                        Quick Tips
                    </Link>
                </div>
            </main>
        </>
    );
}
