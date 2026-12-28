import { Head, useForm } from '@inertiajs/react';
import { ArticleContent } from '@/components/kb/article-content';

type PreviewArticleOption = {
    id: number;
    slug: string;
    title_bn: string;
    source_path: string;
};

type PreviewResult = {
    html: string;
    toc: unknown[];
    readTimeMin: number;
    messages: string[];
};

export default function AdminPreview({
    articles = [],
    preview = null,
}: {
    articles?: PreviewArticleOption[];
    preview?: PreviewResult | null;
}) {
    const form = useForm({
        article_id: '',
        markdown: '',
    });

    return (
        <>
            <Head title="Markdown প্রিভিউ | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header className="border-b border-border pb-4">
                    <h1 className="text-2xl font-semibold text-foreground">
                        বাংলা Markdown প্রিভিউ
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        আর্টিকেল নির্বাচন করো অথবা সরাসরি Markdown পেস্ট করে kb:sync
                        রেন্ডারিং পাইপলাইনে দেখো।
                    </p>
                </header>

                <div className="grid gap-6 lg:grid-cols-2">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            form.post('/admin/preview', {
                                preserveScroll: true,
                            });
                        }}
                        className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900"
                    >
                        <div>
                            <label
                                htmlFor="article_id"
                                className="block text-xs font-semibold"
                            >
                                বিদ্যমান আর্টিকেল (kb/content থেকে)
                            </label>
                            <select
                                id="article_id"
                                value={form.data.article_id}
                                onChange={(e) =>
                                    form.setData('article_id', e.target.value)
                                }
                                className="mt-1.5 min-h-[40px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            >
                                <option value="">কাস্টম Markdown পেস্ট করব</option>
                                {articles.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.title_bn} ({a.slug})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="markdown"
                                className="block text-xs font-semibold"
                            >
                                Markdown সোর্স (ঐচ্ছিক)
                            </label>
                            <textarea
                                id="markdown"
                                rows={14}
                                value={form.data.markdown}
                                onChange={(e) =>
                                    form.setData('markdown', e.target.value)
                                }
                                placeholder="> [!TIP]&#10;> তোমার বাংলা Markdown এখানে লিখো..."
                                className="mt-1.5 w-full rounded-md border border-input bg-background p-3 font-mono text-xs"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="min-h-[40px] rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
                        >
                            {form.processing ? 'রেন্ডার হচ্ছে...' : 'প্রিভিউ দেখো'}
                        </button>
                    </form>

                    <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <h2 className="mb-3 border-b border-border pb-2 text-sm font-semibold">
                            রেন্ডার আউটপুট
                        </h2>

                        {preview ? (
                            <div className="space-y-4">
                                {preview.messages.length > 0 && (
                                    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
                                        {preview.messages.map((msg, idx) => (
                                            <p key={idx}>{msg}</p>
                                        ))}
                                    </div>
                                )}
                                <ArticleContent html={preview.html} />
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                বাম দিক থেকে আর্টিকেল বেছে নাও অথবা Markdown লিখে
                                প্রিভিউ বাটনে ক্লিক করো।
                            </p>
                        )}
                    </section>
                </div>
            </div>
        </>
    );
}
