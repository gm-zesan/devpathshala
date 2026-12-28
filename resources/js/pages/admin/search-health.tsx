import { Head, router } from '@inertiajs/react';
import { RefreshCw } from 'lucide-react';
import { toBanglaDigits } from '@/components/kb/track-accent';

export default function AdminSearchHealth({
    ftsCount = 0,
    publicCount = 0,
    missingFromIndex = [],
    extraInIndex = [],
    samples = [],
}: {
    ftsCount?: number;
    publicCount?: number;
    missingFromIndex?: Array<{ id: number; slug: string; title_bn: string }>;
    extraInIndex?: Array<{ id: number; slug: string }>;
    samples?: Array<{ query: string; count: number }>;
}) {
    const healthy =
        ftsCount === publicCount &&
        missingFromIndex.length === 0 &&
        extraInIndex.length === 0;

    return (
        <>
            <Head title="Search Health | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
                    <div>
                        <h1 className="text-2xl font-semibold text-foreground">
                            সার্চ ইনডেক্স হেলথ (FTS5)
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            পাবলিক কনটেন্ট ও SQLite FTS5 টেবিলের সামঞ্জস্য যাচাই।
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() =>
                            router.post('/admin/search-health/rebuild')
                        }
                        className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                    >
                        <RefreshCw className="size-4" />
                        <span>ইনডেক্স রিবিল্ড করো</span>
                    </button>
                </header>

                <section className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <p className="text-xs text-muted-foreground">
                            FTS5 ইনডেক্স সারি
                        </p>
                        <p className="mt-2 font-mono text-2xl font-semibold">
                            {toBanglaDigits(ftsCount)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <p className="text-xs text-muted-foreground">
                            পাবলিক তালিকাভুক্ত আর্টিকেল
                        </p>
                        <p className="mt-2 font-mono text-2xl font-semibold">
                            {toBanglaDigits(publicCount)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <p className="text-xs text-muted-foreground">অবস্থা</p>
                        <p className="mt-2 text-lg font-semibold text-primary">
                            {healthy ? 'স্বাভাবিক (Matched)' : 'অসামঞ্জস্য আছে'}
                        </p>
                    </div>
                </section>

                {(missingFromIndex.length > 0 || extraInIndex.length > 0) && (
                    <section className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 text-sm shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <h2 className="font-semibold">মিসম্যাচ তালিকা</h2>
                        {missingFromIndex.map((item) => (
                            <p key={item.id} className="mt-1 font-mono text-xs">
                                Missing in FTS: {item.slug} ({item.title_bn})
                            </p>
                        ))}
                        {extraInIndex.map((item) => (
                            <p key={item.id} className="mt-1 font-mono text-xs">
                                Extra in FTS: #{item.id} ({item.slug})
                            </p>
                        ))}
                    </section>
                )}

                <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                    <h2 className="text-sm font-semibold text-foreground">
                        নমুনা অনুসন্ধান পরীক্ষা (বাংলা ও ইংরেজি)
                    </h2>
                    <ul className="mt-3 divide-y divide-border text-sm">
                        {samples.map((s) => (
                            <li
                                key={s.query}
                                className="flex items-center justify-between py-2.5"
                            >
                                <span className="font-mono">{s.query}</span>
                                <span className="font-mono text-xs text-muted-foreground">
                                    {toBanglaDigits(s.count)} ফলাফল
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </>
    );
}
