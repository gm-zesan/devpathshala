import { Head, Link, useForm } from '@inertiajs/react';
import {
    ExternalLink,
    Eye,
    FileCode2,
    PanelRightClose,
    PanelRightOpen,
    Save,
} from 'lucide-react';
import { useState } from 'react';
import { ArticleContent } from '@/components/kb/article-content';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

export default function AdminArticleEdit({
    article,
    statuses,
}: {
    article: {
        id: number;
        slug: string;
        source_path: string;
        title_bn: string;
        track_bn?: string;
        content_type_bn?: string;
        category?: string;
        difficulty_bn?: string;
        framework_version?: string | null;
        verified_at?: string | null;
        frontmatter_status: string;
        frontmatter_status_bn: string;
        admin_status_override: string;
        seo_title: string;
        seo_description: string;
        sort_order: number;
        is_listed: boolean;
        markdown_body?: string;
        html?: string;
        public_url?: string;
    };
    statuses: Array<{ value: string; label: string }>;
}) {
    const [activeTab, setActiveTab] = useState<'write' | 'preview' | 'seo'>(
        'write',
    );
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [markdownDraft, setMarkdownDraft] = useState(
        article.markdown_body ?? '',
    );

    const form = useForm({
        seo_title: article.seo_title,
        seo_description: article.seo_description,
        sort_order: article.sort_order,
        is_listed: article.is_listed,
    });

    const statusForm = useForm({
        admin_status_override: article.admin_status_override,
    });

    const hasUnsavedChanges = form.isDirty || statusForm.isDirty;

    const handleSaveAll = () => {
        if (statusForm.isDirty) {
            statusForm.patch(`/admin/articles/${article.id}/status`, {
                preserveScroll: true,
                onSuccess: () => {
                    if (form.isDirty) {
                        form.put(`/admin/articles/${article.id}`);
                    }
                },
            });

            return;
        }

        form.put(`/admin/articles/${article.id}`);
    };

    return (
        <>
            <Head title={`এডিট: ${article.title_bn} | Admin`}>
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6 pb-20">
                {/* Header */}
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="font-mono text-xs text-zinc-500">
                            {article.source_path}
                        </p>
                        <h1 className="mt-1 text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                            {article.title_bn}
                        </h1>
                    </div>

                    <div className="flex items-center gap-2">
                        {article.public_url && (
                            <Link
                                href={article.public_url}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white"
                            >
                                <ExternalLink className="size-3.5" />
                                <span>পাবলিক পেজ</span>
                            </Link>
                        )}
                        <button
                            type="button"
                            onClick={() => setSidebarOpen((prev) => !prev)}
                            aria-label="মেটাডাটা সাইডবার টগল করো"
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white"
                        >
                            {sidebarOpen ? (
                                <PanelRightClose className="size-3.5" />
                            ) : (
                                <PanelRightOpen className="size-3.5" />
                            )}
                            <span className="hidden sm:inline">মেটাডাটা</span>
                        </button>
                    </div>
                </header>

                {/* 2-pane workspace */}
                <div className="flex flex-col gap-6 lg:flex-row">
                    {/* Left Write/Preview/SEO pane */}
                    <div className="min-w-0 flex-1 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div
                                role="tablist"
                                aria-label="গাইড ওয়ার্কস্পেস ট্যাব"
                                className="inline-flex items-center rounded-lg bg-zinc-100/80 p-1 dark:bg-zinc-900"
                            >
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'write'}
                                    onClick={() => setActiveTab('write')}
                                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                                        activeTab === 'write'
                                            ? 'bg-white text-zinc-950 shadow-2xs dark:bg-zinc-800 dark:text-white'
                                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    <FileCode2 className="size-3.5" />
                                    <span>Markdown সোর্স</span>
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'preview'}
                                    onClick={() => setActiveTab('preview')}
                                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                                        activeTab === 'preview'
                                            ? 'bg-white text-zinc-950 shadow-2xs dark:bg-zinc-800 dark:text-white'
                                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    <Eye className="size-3.5" />
                                    <span>রেন্ডার প্রিভিউ</span>
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'seo'}
                                    onClick={() => setActiveTab('seo')}
                                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-all ${
                                        activeTab === 'seo'
                                            ? 'bg-white text-zinc-950 shadow-2xs dark:bg-zinc-800 dark:text-white'
                                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    <span>SEO ওভারোইড</span>
                                </button>
                            </div>

                            <span className="font-mono text-[11px] text-zinc-500">
                                উৎস: kb/content · kb:sync দিয়ে আপডেট হয়
                            </span>
                        </div>

                        {activeTab === 'write' && (
                            <div className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/40">
                                <div className="flex items-center justify-between border-b border-zinc-200/80 bg-zinc-50/70 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
                                    <span className="font-mono text-xs text-zinc-500">
                                        {article.source_path}
                                    </span>
                                    <span className="text-[11px] text-zinc-400">
                                        সোর্স বাফার (রিড-অনলি রেফারেন্স)
                                    </span>
                                </div>
                                <textarea
                                    rows={20}
                                    value={markdownDraft}
                                    onChange={(e) =>
                                        setMarkdownDraft(e.target.value)
                                    }
                                    className="w-full resize-y bg-transparent p-4 font-mono text-[13px] leading-[1.65] text-zinc-800 focus:outline-none dark:text-zinc-200"
                                />
                            </div>
                        )}

                        {activeTab === 'preview' && (
                            <div className="rounded-xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/40">
                                <ArticleContent html={article.html ?? ''} />
                            </div>
                        )}

                        {activeTab === 'seo' && (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    handleSaveAll();
                                }}
                                className="space-y-5 rounded-xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/40"
                            >
                                <div>
                                    <div className="flex items-center justify-between">
                                        <label
                                            htmlFor="seo_title"
                                            className="text-xs font-medium text-zinc-800 dark:text-zinc-200"
                                        >
                                            SEO শিরোনাম
                                        </label>
                                        <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                                            {form.data.seo_title.length}/70
                                        </span>
                                    </div>
                                    <input
                                        id="seo_title"
                                        type="text"
                                        maxLength={70}
                                        value={form.data.seo_title}
                                        onChange={(e) =>
                                            form.setData(
                                                'seo_title',
                                                e.target.value,
                                            )
                                        }
                                        placeholder={article.title_bn}
                                        className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 focus:border-teal-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-teal-400"
                                    />
                                    {form.errors.seo_title && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {form.errors.seo_title}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <div className="flex items-center justify-between">
                                        <label
                                            htmlFor="seo_description"
                                            className="text-xs font-medium text-zinc-800 dark:text-zinc-200"
                                        >
                                            SEO বিবরণ
                                        </label>
                                        <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                                            {form.data.seo_description.length}
                                            /170
                                        </span>
                                    </div>
                                    <textarea
                                        id="seo_description"
                                        rows={4}
                                        maxLength={170}
                                        value={form.data.seo_description}
                                        onChange={(e) =>
                                            form.setData(
                                                'seo_description',
                                                e.target.value,
                                            )
                                        }
                                        className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm text-zinc-950 focus:border-teal-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-teal-400"
                                    />
                                    {form.errors.seo_description && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {form.errors.seo_description}
                                        </p>
                                    )}
                                </div>
                            </form>
                        )}
                    </div>

                    {/* Collapsible right metadata sidebar */}
                    {sidebarOpen && (
                        <aside className="w-full shrink-0 space-y-5 lg:w-80">
                            <div className="space-y-4 rounded-xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900/40">
                                <h2 className="text-xs font-medium tracking-wider text-zinc-500 uppercase">
                                    মেটাডাটা ও স্ট্যাটাস
                                </h2>

                                <dl className="divide-y divide-zinc-200/70 text-xs dark:divide-zinc-800">
                                    <div className="flex justify-between py-2">
                                        <dt className="text-zinc-500">ট্র্যাক</dt>
                                        <dd className="font-medium text-zinc-900 dark:text-zinc-100">
                                            {article.track_bn ?? '-'}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between py-2">
                                        <dt className="text-zinc-500">ধরন</dt>
                                        <dd className="font-medium text-zinc-900 dark:text-zinc-100">
                                            {article.content_type_bn ?? '-'}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between py-2">
                                        <dt className="text-zinc-500">ভার্সন</dt>
                                        <dd className="font-mono text-zinc-900 dark:text-zinc-100">
                                            v{article.framework_version ?? '-'}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between py-2">
                                        <dt className="text-zinc-500">
                                            যাচাইয়ের তারিখ
                                        </dt>
                                        <dd className="font-mono text-zinc-900 tabular-nums dark:text-zinc-100">
                                            {article.verified_at ?? '-'}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="space-y-3 border-t border-zinc-200/80 pt-4 dark:border-zinc-800">
                                    <div>
                                        <label
                                            htmlFor="admin_status_override"
                                            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                                        >
                                            অ্যাডমিন স্ট্যাটাস ওভাররাইড
                                        </label>
                                        <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                                            Frontmatter:{' '}
                                            {article.frontmatter_status_bn}
                                        </p>
                                        <Select
                                            value={
                                                statusForm.data
                                                    .admin_status_override ||
                                                '__none__'
                                            }
                                            onValueChange={(val) =>
                                                statusForm.setData(
                                                    'admin_status_override',
                                                    val === '__none__'
                                                        ? ''
                                                        : val,
                                                )
                                            }
                                        >
                                            <SelectTrigger
                                                id="admin_status_override"
                                                className="mt-2 h-9 w-full rounded-lg border-zinc-200 bg-white text-xs dark:border-zinc-800 dark:bg-zinc-950"
                                            >
                                                <SelectValue placeholder="কোনো ওভাররাইড নয়" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="__none__">
                                                    Frontmatter ব্যবহার করো
                                                </SelectItem>
                                                {statuses.map((s) => (
                                                    <SelectItem
                                                        key={s.value}
                                                        value={s.value}
                                                    >
                                                        {s.label} ({s.value})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="sort_order"
                                            className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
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
                                            className="mt-1.5 h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 font-mono text-xs text-zinc-950 tabular-nums focus:border-teal-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-teal-400"
                                        />
                                    </div>

                                    <label className="flex cursor-pointer items-center justify-between gap-2 pt-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                        <span>তালিকা ও সার্চে দেখাও</span>
                                        <input
                                            type="checkbox"
                                            checked={form.data.is_listed}
                                            onChange={(e) =>
                                                form.setData(
                                                    'is_listed',
                                                    e.target.checked,
                                                )
                                            }
                                            className="size-4 rounded border-zinc-300 text-teal-600 focus:ring-teal-600 dark:border-zinc-700"
                                        />
                                    </label>
                                </div>
                            </div>
                        </aside>
                    )}
                </div>

                {/* Sticky Save bar */}
                <div
                    className={`sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 backdrop-blur-md transition-all duration-200 ${
                        hasUnsavedChanges
                            ? 'border-teal-500/40 bg-white/95 shadow-sm dark:border-teal-400/30 dark:bg-[#18181B]/95'
                            : 'border-zinc-200/80 bg-white/90 dark:border-zinc-800 dark:bg-[#111113]/90'
                    }`}
                >
                    <div className="flex items-center gap-2 text-xs">
                        <span
                            className={`inline-block size-2 rounded-full ${
                                hasUnsavedChanges
                                    ? 'bg-teal-600 dark:bg-teal-400'
                                    : 'bg-zinc-300 dark:bg-zinc-700'
                            }`}
                        />
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                            {hasUnsavedChanges
                                ? 'সংরক্ষণ না করা পরিবর্তন রয়েছে'
                                : 'সব পরিবর্তন সংরক্ষিত'}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <Link
                            href={`/admin/articles/${article.id}`}
                            className="inline-flex h-8 items-center rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                        >
                            ফিরে যাও
                        </Link>
                        <button
                            type="button"
                            onClick={handleSaveAll}
                            disabled={form.processing || statusForm.processing}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-950 px-4 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-zinc-950"
                        >
                            <Save className="size-3.5" />
                            <span>সংরক্ষণ করো</span>
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
