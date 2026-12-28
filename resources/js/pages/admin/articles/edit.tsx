import { Head, Link, useForm } from '@inertiajs/react';

export default function AdminArticleEdit({
    article,
    statuses,
}: {
    article: {
        id: number;
        slug: string;
        source_path: string;
        title_bn: string;
        frontmatter_status: string;
        frontmatter_status_bn: string;
        admin_status_override: string;
        seo_title: string;
        seo_description: string;
        sort_order: number;
        is_listed: boolean;
    };
    statuses: Array<{ value: string; label: string }>;
}) {
    const form = useForm({
        seo_title: article.seo_title,
        seo_description: article.seo_description,
        sort_order: article.sort_order,
        is_listed: article.is_listed,
    });

    const statusForm = useForm({
        admin_status_override: article.admin_status_override,
    });

    return (
        <>
            <Head title={`এডিট: ${article.title_bn} | Admin`}>
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="max-w-3xl space-y-8">
                <header className="border-b border-border pb-4">
                    <p className="font-mono text-xs text-muted-foreground">
                        {article.source_path}
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold text-foreground">
                        মেটাডাটা ওভাররাইড এডিট
                    </h1>
                    <p className="mt-2 rounded-md border border-border bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
                        আর্টিকেলের মূল বাংলা লেখা Git-tracked Markdown ফাইলে এডিট করতে
                        হয় এবং kb:sync দিয়ে আপডেট হয়। এখান থেকে শুধু স্ট্যাটাস ওভাররাইড,
                        তালিকাভুক্তি, ক্রম এবং SEO ওভাররাইড নিয়ন্ত্রণ করা যায়।
                    </p>
                </header>

                {/* Status Override Form */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        statusForm.patch(
                            `/admin/articles/${article.id}/status`,
                        );
                    }}
                    className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 shadow-none dark:border-zinc-800 dark:bg-zinc-900"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-semibold text-foreground">
                            স্ট্যাটাস ওভাররাইড
                        </h2>
                        <span className="font-mono text-xs text-muted-foreground">
                            Frontmatter স্ট্যাটাস: {article.frontmatter_status_bn} (
                            {article.frontmatter_status})
                        </span>
                    </div>

                    <div>
                        <label
                            htmlFor="admin_status_override"
                            className="block text-xs font-semibold text-foreground"
                        >
                            অ্যাডমিন ওভাররাইড স্ট্যাটাস
                        </label>
                        <select
                            id="admin_status_override"
                            value={statusForm.data.admin_status_override}
                            onChange={(e) =>
                                statusForm.setData(
                                    'admin_status_override',
                                    e.target.value,
                                )
                            }
                            className="mt-1.5 min-h-[40px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        >
                            <option value="">
                                কোনো ওভাররাইড নয় (Frontmatter ব্যবহার করো)
                            </option>
                            {statuses.map((s) => (
                                <option key={s.value} value={s.value}>
                                    {s.label} ({s.value})
                                </option>
                            ))}
                        </select>
                        {statusForm.errors.admin_status_override && (
                            <p className="mt-1 text-xs text-destructive">
                                {statusForm.errors.admin_status_override}
                            </p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={statusForm.processing}
                        className="min-h-[40px] rounded-md border border-primary bg-primary/10 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary hover:text-primary-foreground"
                    >
                        স্ট্যাটাস আপডেট করো
                    </button>
                </form>

                {/* SEO & Visibility Overrides Form */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.put(`/admin/articles/${article.id}`);
                    }}
                    className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 shadow-none dark:border-zinc-800 dark:bg-zinc-900"
                >
                    <h2 className="text-base font-semibold text-foreground">
                        SEO ও ডিসপ্লে ওভাররাইড
                    </h2>

                    <div>
                        <label
                            htmlFor="seo_title"
                            className="block text-xs font-semibold text-foreground"
                        >
                            SEO শিরোনাম (সর্বোচ্চ ৭০ অক্ষর)
                        </label>
                        <input
                            id="seo_title"
                            type="text"
                            maxLength={70}
                            value={form.data.seo_title}
                            onChange={(e) =>
                                form.setData('seo_title', e.target.value)
                            }
                            className="mt-1.5 min-h-[40px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        />
                        {form.errors.seo_title && (
                            <p className="mt-1 text-xs text-destructive">
                                {form.errors.seo_title}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="seo_description"
                            className="block text-xs font-semibold text-foreground"
                        >
                            SEO বিবরণ (সর্বোচ্চ ১৭০ অক্ষর)
                        </label>
                        <textarea
                            id="seo_description"
                            rows={3}
                            maxLength={170}
                            value={form.data.seo_description}
                            onChange={(e) =>
                                form.setData('seo_description', e.target.value)
                            }
                            className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        />
                        {form.errors.seo_description && (
                            <p className="mt-1 text-xs text-destructive">
                                {form.errors.seo_description}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label
                                htmlFor="sort_order"
                                className="block text-xs font-semibold text-foreground"
                            >
                                সর্ট অর্ডার
                            </label>
                            <input
                                id="sort_order"
                                type="number"
                                min={0}
                                value={form.data.sort_order}
                                onChange={(e) =>
                                    form.setData(
                                        'sort_order',
                                        Number(e.target.value),
                                    )
                                }
                                className="mt-1.5 min-h-[40px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            />
                            {form.errors.sort_order && (
                                <p className="mt-1 text-xs text-destructive">
                                    {form.errors.sort_order}
                                </p>
                            )}
                        </div>

                        <div className="flex items-end pb-2">
                            <label className="flex items-center gap-2 text-sm font-medium">
                                <input
                                    type="checkbox"
                                    checked={form.data.is_listed}
                                    onChange={(e) =>
                                        form.setData(
                                            'is_listed',
                                            e.target.checked,
                                        )
                                    }
                                    className="size-4 rounded border-input"
                                />
                                <span>তালিকা ও সার্চে দেখাও (Listed)</span>
                            </label>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 pt-2">
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="min-h-[40px] rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                        >
                            সংরক্ষণ করো
                        </button>
                        <Link
                            href={`/admin/articles/${article.id}`}
                            className="min-h-[40px] rounded-md border border-border px-4 py-2 text-sm font-medium hover:border-primary"
                        >
                            বাতিল
                        </Link>
                    </div>
                </form>
            </div>
        </>
    );
}
