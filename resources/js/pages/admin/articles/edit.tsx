import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Columns2,
    ExternalLink,
    Eye,
    FileCode2,
    PanelRightClose,
    PanelRightOpen,
    RefreshCw,
    Save,
} from 'lucide-react';
import { useState } from 'react';
import { SlidingIndicator } from '@/components/motion';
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
    const [activeTab, setActiveTab] = useState<
        'write' | 'split' | 'preview' | 'seo'
    >('write');
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [markdownDraft, setMarkdownDraft] = useState(
        article.markdown_body ?? '',
    );
    const [savingMarkdown, setSavingMarkdown] = useState(false);

    const markdownDirty = markdownDraft !== (article.markdown_body ?? '');

    const saveMarkdownAndSync = () => {
        setSavingMarkdown(true);
        router.post(
            `/admin/articles/${article.id}/markdown`,
            { markdown: markdownDraft },
            {
                preserveScroll: true,
                onFinish: () => setSavingMarkdown(false),
            },
        );
    };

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
            <Head title={`Edit: ${article.title_bn} | Admin`}>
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
                                <span>Public Page</span>
                            </Link>
                        )}
                        <button
                            type="button"
                            onClick={() => setSidebarOpen((prev) => !prev)}
                            aria-label="Toggle metadata sidebar"
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white"
                        >
                            {sidebarOpen ? (
                                <PanelRightClose className="size-3.5" />
                            ) : (
                                <PanelRightOpen className="size-3.5" />
                            )}
                            <span className="hidden sm:inline">Metadata</span>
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
                                aria-label="Guide workspace tabs"
                                className="inline-flex items-center rounded-lg bg-zinc-100/80 p-1 dark:bg-zinc-900"
                            >
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'write'}
                                    onClick={() => setActiveTab('write')}
                                    className={`relative isolate inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                                        activeTab === 'write'
                                            ? 'text-zinc-950 dark:text-white'
                                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    {activeTab === 'write' && (
                                        <SlidingIndicator
                                            layoutId="admin-article-edit-tab"
                                            variant="surface"
                                        />
                                    )}
                                    <FileCode2 className="relative z-10 size-3.5" />
                                    <span className="relative z-10">
                                        Markdown Source
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'split'}
                                    onClick={() => setActiveTab('split')}
                                    className={`relative isolate inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                                        activeTab === 'split'
                                            ? 'text-zinc-950 dark:text-white'
                                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    {activeTab === 'split' && (
                                        <SlidingIndicator
                                            layoutId="admin-article-edit-tab"
                                            variant="surface"
                                        />
                                    )}
                                    <Columns2 className="relative z-10 size-3.5" />
                                    <span className="relative z-10">
                                        Split View
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'preview'}
                                    onClick={() => setActiveTab('preview')}
                                    className={`relative isolate inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                                        activeTab === 'preview'
                                            ? 'text-zinc-950 dark:text-white'
                                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    {activeTab === 'preview' && (
                                        <SlidingIndicator
                                            layoutId="admin-article-edit-tab"
                                            variant="surface"
                                        />
                                    )}
                                    <Eye className="relative z-10 size-3.5" />
                                    <span className="relative z-10">
                                        Rendered Preview
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === 'seo'}
                                    onClick={() => setActiveTab('seo')}
                                    className={`relative isolate rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                                        activeTab === 'seo'
                                            ? 'text-zinc-950 dark:text-white'
                                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    {activeTab === 'seo' && (
                                        <SlidingIndicator
                                            layoutId="admin-article-edit-tab"
                                            variant="surface"
                                        />
                                    )}
                                    <span className="relative z-10">
                                        SEO Overrides
                                    </span>
                                </button>
                            </div>

                            <span className="font-mono text-[11px] text-zinc-500">
                                Source: kb/content · synced via kb:sync
                            </span>
                        </div>

                        {activeTab === 'write' && (
                            <div className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/40">
                                <div className="flex items-center justify-between border-b border-zinc-200/80 bg-zinc-50/70 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
                                    <span className="font-mono text-xs text-zinc-500">
                                        {article.source_path}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        {markdownDirty && (
                                            <button
                                                type="button"
                                                disabled={savingMarkdown}
                                                onClick={saveMarkdownAndSync}
                                                className="inline-flex h-7 items-center gap-1.5 rounded-md bg-zinc-950 px-2.5 text-[11px] font-medium text-white hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-zinc-950"
                                            >
                                                <RefreshCw
                                                    className={`size-3 ${savingMarkdown ? 'animate-spin' : ''}`}
                                                />
                                                <span>
                                                    {savingMarkdown
                                                        ? 'Syncing...'
                                                        : 'Save & Sync File'}
                                                </span>
                                            </button>
                                        )}
                                    </div>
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

                        {activeTab === 'split' && (
                            <div className="grid gap-4 xl:grid-cols-2">
                                <div className="overflow-hidden rounded-xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900/40">
                                    <div className="flex items-center justify-between border-b border-zinc-200/80 bg-zinc-50/70 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60">
                                        <span className="truncate font-mono text-xs text-zinc-500">
                                            {article.source_path}
                                        </span>
                                        {markdownDirty && (
                                            <button
                                                type="button"
                                                disabled={savingMarkdown}
                                                onClick={saveMarkdownAndSync}
                                                className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-zinc-950 px-2.5 text-[11px] font-medium text-white hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-zinc-950"
                                            >
                                                <RefreshCw
                                                    className={`size-3 ${savingMarkdown ? 'animate-spin' : ''}`}
                                                />
                                                <span>Save & Sync</span>
                                            </button>
                                        )}
                                    </div>
                                    <textarea
                                        rows={24}
                                        value={markdownDraft}
                                        onChange={(e) =>
                                            setMarkdownDraft(e.target.value)
                                        }
                                        className="w-full resize-y bg-transparent p-4 font-mono text-[12.5px] leading-[1.6] text-zinc-800 focus:outline-none dark:text-zinc-200"
                                    />
                                </div>
                                <div className="max-h-[640px] overflow-y-auto rounded-xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/40">
                                    <p className="mb-4 border-b border-zinc-200/70 pb-2 font-mono text-[11px] text-zinc-400 uppercase dark:border-zinc-800">
                                        Synced Preview
                                    </p>
                                    <ArticleContent html={article.html ?? ''} />
                                </div>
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
                                            SEO Title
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
                                        className="mt-1.5 h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-white"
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
                                            SEO Description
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
                                        className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-white"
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
                                    Metadata & Status
                                </h2>

                                <dl className="divide-y divide-zinc-200/70 text-xs dark:divide-zinc-800">
                                    <div className="flex justify-between py-2">
                                        <dt className="text-zinc-500">Track</dt>
                                        <dd className="font-medium text-zinc-900 dark:text-zinc-100">
                                            {article.track_bn ?? '-'}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between py-2">
                                        <dt className="text-zinc-500">Type</dt>
                                        <dd className="font-medium text-zinc-900 dark:text-zinc-100">
                                            {article.content_type_bn ?? '-'}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between py-2">
                                        <dt className="text-zinc-500">
                                            Version
                                        </dt>
                                        <dd className="font-mono text-zinc-900 dark:text-zinc-100">
                                            v{article.framework_version ?? '-'}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between py-2">
                                        <dt className="text-zinc-500">
                                            Verified At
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
                                            Admin Status Override
                                        </label>
                                        <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                                            Frontmatter:{' '}
                                            {article.frontmatter_status}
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
                                                <SelectValue placeholder="No override" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="__none__">
                                                    Use Frontmatter
                                                </SelectItem>
                                                {statuses.map((s) => (
                                                    <SelectItem
                                                        key={s.value}
                                                        value={s.value}
                                                    >
                                                        {s.value}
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
                                            Sort Order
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
                                            className="mt-1.5 h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 font-mono text-xs text-zinc-950 tabular-nums focus:border-zinc-950 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-white"
                                        />
                                    </div>

                                    <label className="flex cursor-pointer items-center justify-between gap-2 pt-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                        <span>Show in listings & search</span>
                                        <input
                                            type="checkbox"
                                            checked={form.data.is_listed}
                                            onChange={(e) =>
                                                form.setData(
                                                    'is_listed',
                                                    e.target.checked,
                                                )
                                            }
                                            className="size-4 rounded border-zinc-300 text-zinc-950 focus:ring-zinc-950 dark:border-zinc-700"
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
                            ? 'border-zinc-400 bg-white/95 shadow-sm dark:border-zinc-600 dark:bg-[#18181B]/95'
                            : 'border-zinc-200/80 bg-white/90 dark:border-zinc-800 dark:bg-[#111113]/90'
                    }`}
                >
                    <div className="flex items-center gap-2 text-xs">
                        <span
                            className={`inline-block size-2 rounded-full ${
                                hasUnsavedChanges
                                    ? 'bg-zinc-950 dark:bg-white'
                                    : 'bg-zinc-300 dark:bg-zinc-700'
                            }`}
                        />
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                            {hasUnsavedChanges
                                ? 'Unsaved changes'
                                : 'All changes saved'}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <Link
                            href={`/admin/articles/${article.id}`}
                            className="inline-flex h-8 items-center rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                        >
                            Back
                        </Link>
                        <button
                            type="button"
                            onClick={handleSaveAll}
                            disabled={form.processing || statusForm.processing}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-950 px-4 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-zinc-950"
                        >
                            <Save className="size-3.5" />
                            <span>Save Changes</span>
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
