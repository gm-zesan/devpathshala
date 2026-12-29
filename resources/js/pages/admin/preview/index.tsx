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
            <Head title="Markdown Preview | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header className="border-b border-border pb-4">
                    <h1 className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                        Markdown Preview
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        Select an existing article or paste raw Markdown to test
                        the kb:sync rendering pipeline.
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
                                Existing Article (from kb/bn and kb/en)
                            </label>
                            <select
                                id="article_id"
                                value={form.data.article_id}
                                onChange={(e) =>
                                    form.setData('article_id', e.target.value)
                                }
                                className="mt-1.5 min-h-[40px] w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                            >
                                <option value="">Paste custom Markdown</option>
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
                                Markdown Source (Optional)
                            </label>
                            <textarea
                                id="markdown"
                                rows={14}
                                value={form.data.markdown}
                                onChange={(e) =>
                                    form.setData('markdown', e.target.value)
                                }
                                placeholder="> [!TIP]&#10;> Write or paste Markdown here..."
                                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white p-3 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-950"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={form.processing}
                            className="inline-flex h-9 items-center rounded-lg bg-zinc-950 px-4 text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-white dark:text-zinc-950"
                        >
                            {form.processing
                                ? 'Rendering...'
                                : 'Render Preview'}
                        </button>
                    </form>

                    <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-none dark:border-zinc-800 dark:bg-zinc-900">
                        <h2 className="mb-3 border-b border-border pb-2 text-sm font-semibold">
                            Rendered Output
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
                                Select an article on the left or paste Markdown
                                and click Render Preview.
                            </p>
                        )}
                    </section>
                </div>
            </div>
        </>
    );
}
