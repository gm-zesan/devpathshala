import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, ImagePlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CKEditorField } from '@/components/admin/CKEditorField';
import { SlidingIndicator } from '@/components/motion';

interface BlogFormItem {
    id: number;
    slug: string;
    entry_type: 'post' | 'external' | 'news';
    platform: string;
    kind: string;
    tracks: string[];
    published_at: string;
    source_name: string;
    source_url: string;
    title_bn: string;
    title_en: string;
    summary_bn: string;
    summary_en: string;
    body_markdown_bn: string;
    body_markdown_en: string;
    body_html_bn: string;
    body_html_en: string;
    cover_url: string | null;
    canonical_url: string;
    seo_title_bn: string;
    seo_title_en: string;
    seo_description_bn: string;
    seo_description_en: string;
    tags: string[];
    status: string;
}

export default function AdminBlogFormPage({
    mode,
    initialEntryType,
    item,
}: {
    mode: 'create' | 'edit';
    initialEntryType: 'post' | 'news';
    item: BlogFormItem | null;
}) {
    const [activeLangTab, setActiveLangTab] = useState<'en' | 'bn'>('en');
    const [coverPreview, setCoverPreview] = useState<string | null>(
        item?.cover_url ?? null,
    );

    useEffect(() => {
        return () => {
            if (coverPreview && coverPreview.startsWith('blob:')) {
                URL.revokeObjectURL(coverPreview);
            }
        };
    }, [coverPreview]);

    const form = useForm<{
        entry_type: 'post' | 'news';
        slug: string;
        platform: string;
        kind: string;
        tracks: string[];
        published_at: string;
        source_name: string;
        source_url: string;
        title_bn: string;
        title_en: string;
        summary_bn: string;
        summary_en: string;
        body_html_bn: string;
        body_html_en: string;
        cover_image: File | null;
        cover_image_url: string;
        canonical_url: string;
        seo_title_bn: string;
        seo_title_en: string;
        seo_description_bn: string;
        seo_description_en: string;
        tags: string[];
        status: string;
    }>({
        entry_type:
            item?.entry_type === 'news' || initialEntryType === 'news'
                ? 'news'
                : 'post',
        slug: item?.slug ?? '',
        platform: item?.platform ?? 'medium',
        kind: item?.kind ?? 'article',
        tracks: item?.tracks ?? ['laravel-rust'],
        published_at:
            item?.published_at ?? new Date().toISOString().slice(0, 16),
        source_name: item?.source_name ?? 'DevPathshala',
        source_url: item?.source_url ?? '',
        title_bn: item?.title_bn ?? '',
        title_en: item?.title_en ?? '',
        summary_bn: item?.summary_bn ?? '',
        summary_en: item?.summary_en ?? '',
        body_html_bn: item?.body_html_bn || item?.body_markdown_bn || '',
        body_html_en: item?.body_html_en || item?.body_markdown_en || '',
        cover_image: null,
        cover_image_url: item?.cover_url ?? '',
        canonical_url: item?.canonical_url ?? '',
        seo_title_bn: item?.seo_title_bn ?? '',
        seo_title_en: item?.seo_title_en ?? '',
        seo_description_bn: item?.seo_description_bn ?? '',
        seo_description_en: item?.seo_description_en ?? '',
        tags: item?.tags ?? [],
        status: item?.status ?? 'draft',
    });

    const toggleTrack = (track: string) => {
        const exists = form.data.tracks.includes(track);
        const next = exists
            ? form.data.tracks.filter((t) => t !== track)
            : [...form.data.tracks, track];
        if (next.length > 0) {
            form.setData('tracks', next);
        }
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (mode === 'edit' && item) {
            form.transform((data) => ({ ...data, _method: 'put' }));
            form.post(`/admin/blog/${item.id}`, {
                forceFormData: true,
            });
        } else {
            form.post('/admin/blog', {
                forceFormData: true,
            });
        }
    };

    const pageTitle =
        mode === 'edit'
            ? `Edit Blog Entry: ${item?.title_en ?? ''}`
            : 'Create Blog Entry';

    return (
        <>
            <Head title={pageTitle}>
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-6">
                <header className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link
                            href="/admin/blog"
                            className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-500 hover:text-zinc-950 dark:hover:text-white"
                        >
                            <ArrowLeft className="size-3.5" />
                            <span>Back to Blog</span>
                        </Link>
                        <h1 className="mt-2 text-xl font-semibold text-zinc-950 dark:text-white">
                            {pageTitle}
                        </h1>
                    </div>
                </header>

                <form
                    onSubmit={submit}
                    className="space-y-6 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
                >
                    <div className="flex flex-wrap items-center gap-3">
                        {(['post', 'news'] as const).map((t) => (
                            <button
                                key={t}
                                type="button"
                                onClick={() => {
                                    form.setData((prev) => ({
                                        ...prev,
                                        entry_type: t,
                                        source_name:
                                            t === 'post'
                                                ? 'DevPathshala'
                                                : prev.source_name ===
                                                    'DevPathshala'
                                                  ? ''
                                                  : prev.source_name,
                                    }));
                                    if (
                                        mode === 'create' &&
                                        typeof window !== 'undefined'
                                    ) {
                                        window.history.replaceState(
                                            null,
                                            '',
                                            `/admin/blog/create?type=${t}`,
                                        );
                                    }
                                }}
                                className={`relative isolate rounded-md px-3 py-1.5 font-mono text-xs transition-colors duration-150 ${
                                    form.data.entry_type === t
                                        ? 'text-white dark:text-zinc-950'
                                        : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                }`}
                            >
                                {form.data.entry_type === t && (
                                    <SlidingIndicator layoutId="admin-blog-form-type" />
                                )}
                                <span className="relative z-10">{t}</span>
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className="block space-y-1 text-xs">
                            <span className="font-mono text-zinc-500">
                                Title (EN) *
                            </span>
                            <input
                                type="text"
                                value={form.data.title_en}
                                onChange={(e) =>
                                    form.setData('title_en', e.target.value)
                                }
                                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                required
                            />
                            {form.errors.title_en && (
                                <span className="text-red-600">
                                    {form.errors.title_en}
                                </span>
                            )}
                        </label>

                        <label className="block space-y-1 text-xs">
                            <span className="font-mono text-zinc-500">
                                Title (BN) *
                            </span>
                            <input
                                type="text"
                                value={form.data.title_bn}
                                onChange={(e) =>
                                    form.setData('title_bn', e.target.value)
                                }
                                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                required
                            />
                            {form.errors.title_bn && (
                                <span className="text-red-600">
                                    {form.errors.title_bn}
                                </span>
                            )}
                        </label>

                        <label className="block space-y-1 text-xs">
                            <span className="font-mono text-zinc-500">
                                Slug (auto from EN title if empty)
                            </span>
                            <input
                                type="text"
                                value={form.data.slug}
                                onChange={(e) =>
                                    form.setData('slug', e.target.value)
                                }
                                className="w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900"
                            />
                            {form.errors.slug && (
                                <span className="text-red-600">
                                    {form.errors.slug}
                                </span>
                            )}
                        </label>

                        <div className="grid grid-cols-2 gap-3">
                            <label className="block space-y-1 text-xs">
                                <span className="font-mono text-zinc-500">
                                    Status
                                </span>
                                <select
                                    value={form.data.status}
                                    onChange={(e) =>
                                        form.setData('status', e.target.value)
                                    }
                                    className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                >
                                    <option value="draft">draft</option>
                                    <option value="published">published</option>
                                    <option value="archived">archived</option>
                                </select>
                            </label>

                            <label className="block space-y-1 text-xs">
                                <span className="font-mono text-zinc-500">
                                    Published at
                                </span>
                                <input
                                    type="datetime-local"
                                    value={form.data.published_at}
                                    onChange={(e) =>
                                        form.setData(
                                            'published_at',
                                            e.target.value,
                                        )
                                    }
                                    className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                    required
                                />
                            </label>
                        </div>

                        {form.data.entry_type === 'news' && (
                            <>
                                <label className="block space-y-1 text-xs">
                                    <span className="font-mono text-zinc-500">
                                        Source URL *
                                    </span>
                                    <input
                                        type="url"
                                        placeholder="https://www.youtube.com/watch?v=..."
                                        value={form.data.source_url}
                                        onChange={(e) =>
                                            form.setData(
                                                'source_url',
                                                e.target.value,
                                            )
                                        }
                                        className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                        required
                                    />
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <label className="block space-y-1 text-xs">
                                        <span className="font-mono text-zinc-500">
                                            Source Name *
                                        </span>
                                        <input
                                            type="text"
                                            placeholder="YouTube, Laracasts, Laravel Daily..."
                                            value={form.data.source_name}
                                            onChange={(e) =>
                                                form.setData(
                                                    'source_name',
                                                    e.target.value,
                                                )
                                            }
                                            className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                            required
                                        />
                                    </label>
                                    <label className="block space-y-1 text-xs">
                                        <span className="font-mono text-zinc-500">
                                            Kind
                                        </span>
                                        <select
                                            value={form.data.kind}
                                            onChange={(e) =>
                                                form.setData(
                                                    'kind',
                                                    e.target.value,
                                                )
                                            }
                                            className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                        >
                                            <option value="article">
                                                article
                                            </option>
                                            <option value="video">video</option>
                                            {form.data.kind !== 'article' &&
                                                form.data.kind !== 'video' && (
                                                    <option
                                                        value={form.data.kind}
                                                    >
                                                        {form.data.kind}
                                                    </option>
                                                )}
                                        </select>
                                    </label>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs">
                        <span className="font-mono text-zinc-500">Tracks:</span>
                        {['laravel-rust', 'laravel-go', 'shared'].map((tr) => (
                            <label
                                key={tr}
                                className="inline-flex items-center gap-1.5"
                            >
                                <input
                                    type="checkbox"
                                    checked={form.data.tracks.includes(tr)}
                                    onChange={() => toggleTrack(tr)}
                                />
                                <span>{tr}</span>
                            </label>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className="block space-y-1 text-xs">
                            <span className="font-mono text-zinc-500">
                                Summary (EN) *
                            </span>
                            <textarea
                                rows={3}
                                value={form.data.summary_en}
                                onChange={(e) =>
                                    form.setData('summary_en', e.target.value)
                                }
                                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                required
                            />
                        </label>
                        <label className="block space-y-1 text-xs">
                            <span className="font-mono text-zinc-500">
                                Summary (BN) *
                            </span>
                            <textarea
                                rows={3}
                                value={form.data.summary_bn}
                                onChange={(e) =>
                                    form.setData('summary_bn', e.target.value)
                                }
                                className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900"
                                required
                            />
                        </label>
                    </div>

                    {form.data.entry_type === 'post' && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between border-b border-zinc-200 pb-2 dark:border-zinc-800">
                                <span className="font-mono text-xs font-semibold text-zinc-500 uppercase">
                                    Article Body (CKEditor 5)
                                </span>
                                <div className="inline-flex rounded-md border border-zinc-200 p-0.5 dark:border-zinc-800">
                                    <button
                                        type="button"
                                        aria-pressed={activeLangTab === 'en'}
                                        onClick={() => setActiveLangTab('en')}
                                        className={`relative isolate rounded px-3 py-1 font-mono text-xs transition-colors duration-150 ${
                                            activeLangTab === 'en'
                                                ? 'text-white dark:text-zinc-950'
                                                : 'text-zinc-500 hover:text-zinc-950 dark:hover:text-white'
                                        }`}
                                    >
                                        {activeLangTab === 'en' && (
                                            <SlidingIndicator layoutId="admin-blog-form-lang" />
                                        )}
                                        <span className="relative z-10">
                                            English
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        aria-pressed={activeLangTab === 'bn'}
                                        onClick={() => setActiveLangTab('bn')}
                                        className={`relative isolate rounded px-3 py-1 font-mono text-xs transition-colors duration-150 ${
                                            activeLangTab === 'bn'
                                                ? 'text-white dark:text-zinc-950'
                                                : 'text-zinc-500 hover:text-zinc-950 dark:hover:text-white'
                                        }`}
                                    >
                                        {activeLangTab === 'bn' && (
                                            <SlidingIndicator layoutId="admin-blog-form-lang" />
                                        )}
                                        <span className="relative z-10">
                                            বাংলা
                                        </span>
                                    </button>
                                </div>
                            </div>

                            {activeLangTab === 'en' ? (
                                <CKEditorField
                                    key="ck-en"
                                    id="body_html_en"
                                    value={form.data.body_html_en}
                                    onChange={(html) =>
                                        form.setData('body_html_en', html)
                                    }
                                    placeholder="Write the English article..."
                                />
                            ) : (
                                <CKEditorField
                                    key="ck-bn"
                                    id="body_html_bn"
                                    value={form.data.body_html_bn}
                                    onChange={(html) =>
                                        form.setData('body_html_bn', html)
                                    }
                                    placeholder="বাংলায় আর্টিকেল লিখুন..."
                                />
                            )}

                            {(form.errors.body_html_en ||
                                form.errors.body_html_bn) && (
                                <p className="text-xs text-red-600">
                                    {form.errors.body_html_en ||
                                        form.errors.body_html_bn}
                                </p>
                            )}

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5 text-xs">
                                    <span className="block font-mono text-zinc-500">
                                        Cover Image (Post Thumbnail)
                                    </span>

                                    {coverPreview ? (
                                        <div className="relative overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 p-2 dark:border-zinc-800 dark:bg-zinc-900">
                                            <img
                                                src={coverPreview}
                                                alt="Cover preview"
                                                className="h-36 w-full rounded object-cover"
                                            />
                                            <div className="mt-2 flex items-center justify-between gap-2">
                                                <span className="truncate font-mono text-[11px] text-zinc-500">
                                                    {form.data.cover_image
                                                        ?.name ??
                                                        'Current cover'}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        form.setData(
                                                            'cover_image',
                                                            null,
                                                        );
                                                        form.setData(
                                                            'cover_image_url',
                                                            '',
                                                        );
                                                        setCoverPreview(null);
                                                    }}
                                                    className="inline-flex items-center gap-1 rounded border border-zinc-300 px-2 py-0.5 text-[11px] hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                                                >
                                                    <X className="size-3" />
                                                    <span>Remove</span>
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-300 bg-zinc-50/50 px-4 py-6 text-center transition-colors hover:border-zinc-500 hover:bg-zinc-100/50 dark:border-zinc-700 dark:bg-zinc-900/40 dark:hover:border-zinc-500 dark:hover:bg-zinc-900">
                                            <ImagePlus className="size-5 text-zinc-500" />
                                            <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                                Click to upload cover image
                                            </span>
                                            <span className="font-mono text-[11px] text-zinc-400">
                                                JPG, PNG, WEBP up to 2MB
                                            </span>
                                            <input
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp"
                                                className="sr-only"
                                                onChange={(e) => {
                                                    const file =
                                                        e.target.files?.[0] ??
                                                        null;
                                                    form.setData(
                                                        'cover_image',
                                                        file,
                                                    );
                                                    if (file) {
                                                        setCoverPreview(
                                                            URL.createObjectURL(
                                                                file,
                                                            ),
                                                        );
                                                    }
                                                }}
                                            />
                                        </label>
                                    )}
                                </div>
                                <label className="block space-y-1.5 text-xs">
                                    <span className="font-mono text-zinc-500">
                                        Tags (comma-separated)
                                    </span>
                                    <input
                                        type="text"
                                        placeholder="laravel-rust, queues, performance"
                                        value={form.data.tags.join(', ')}
                                        onChange={(e) =>
                                            form.setData(
                                                'tags',
                                                e.target.value
                                                    .split(',')
                                                    .map((s) => s.trim())
                                                    .filter(Boolean),
                                            )
                                        }
                                        className="w-full rounded-md border border-zinc-200 px-3 py-2 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900"
                                    />
                                </label>
                            </div>
                        </div>
                    )}

                    <div className="flex items-center gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="rounded-lg bg-zinc-950 px-5 py-2 text-xs font-medium text-white dark:bg-white dark:text-zinc-950"
                        >
                            {form.processing ? 'Saving...' : 'Save Entry'}
                        </button>
                        <Link
                            href="/admin/blog"
                            className="rounded-lg border border-zinc-200 px-4 py-2 text-xs dark:border-zinc-800"
                        >
                            Cancel
                        </Link>
                    </div>
                </form>
            </div>
        </>
    );
}
