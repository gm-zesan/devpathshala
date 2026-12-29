import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, FilePlus2 } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

type Option = { value: string; label: string };

export default function AdminGuideCreate({
    options,
}: {
    options: {
        tracks: Option[];
        contentTypes: Option[];
        difficulties: Option[];
        categories?: string[];
    };
}) {
    const categories = options.categories ?? [];
    const [customCategory, setCustomCategory] = useState(
        categories.length === 0,
    );

    const form = useForm({
        locale: 'bn',
        track: options.tracks[0]?.value ?? 'laravel-rust',
        content_type: 'guide',
        category: categories[0] ?? '',
        difficulty: options.difficulties[0]?.value ?? 'beginner',
        slug: '',
        title_bn: '',
        title_en: '',
        summary_bn: '',
        framework_version: '',
        markdown_body: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/admin/guides');
    };

    const computedSlug =
        form.data.slug.trim() ||
        form.data.title_en
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') ||
        'auto-slug';

    const previewPath = `kb/${form.data.locale}/${form.data.content_type}/${computedSlug}.md`;

    return (
        <>
            <Head title="New Guide | Admin">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="max-w-4xl space-y-6">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <Link
                            href="/admin/articles"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                        >
                            <ArrowLeft className="size-3.5" />
                            <span>Back to Guides</span>
                        </Link>
                        <h1 className="mt-2 text-xl font-semibold tracking-tight text-zinc-950 dark:text-white">
                            Create New Guide
                        </h1>
                        <p className="mt-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                            Target: {previewPath}
                        </p>
                    </div>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-6 rounded-xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/40"
                >
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="grid gap-2">
                            <Label htmlFor="locale">Locale</Label>
                            <Select
                                value={form.data.locale}
                                onValueChange={(v) => form.setData('locale', v)}
                            >
                                <SelectTrigger id="locale">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="bn">
                                        Bangla (bn)
                                    </SelectItem>
                                    <SelectItem value="en">
                                        English (en)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.locale} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="track">Track</Label>
                            <Select
                                value={form.data.track}
                                onValueChange={(v) => form.setData('track', v)}
                            >
                                <SelectTrigger id="track">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {options.tracks.map((opt) => (
                                        <SelectItem
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.track} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="content_type">Content Type</Label>
                            <Select
                                value={form.data.content_type}
                                onValueChange={(v) =>
                                    form.setData('content_type', v)
                                }
                            >
                                <SelectTrigger id="content_type">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {options.contentTypes.map((opt) => (
                                        <SelectItem
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.content_type} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="difficulty">Difficulty</Label>
                            <Select
                                value={form.data.difficulty}
                                onValueChange={(v) =>
                                    form.setData('difficulty', v)
                                }
                            >
                                <SelectTrigger id="difficulty">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {options.difficulties.map((opt) => (
                                        <SelectItem
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.difficulty} />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="grid gap-2">
                            <Label htmlFor="slug">Slug (optional)</Label>
                            <Input
                                id="slug"
                                value={form.data.slug}
                                onChange={(e) =>
                                    form.setData(
                                        'slug',
                                        e.target.value
                                            .toLowerCase()
                                            .replace(/[^a-z0-9-]+/g, '-'),
                                    )
                                }
                                placeholder="Auto-generated from English title"
                                className="font-mono text-xs"
                            />
                            <InputError message={form.errors.slug} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="category">Category</Label>
                            {!customCategory && categories.length > 0 ? (
                                <Select
                                    value={form.data.category || categories[0]}
                                    onValueChange={(v) => {
                                        if (v === '__custom__') {
                                            setCustomCategory(true);
                                            form.setData('category', '');
                                        } else {
                                            form.setData('category', v);
                                        }
                                    }}
                                >
                                    <SelectTrigger id="category">
                                        <SelectValue placeholder="Select category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {categories.map((cat) => (
                                            <SelectItem key={cat} value={cat}>
                                                {cat}
                                            </SelectItem>
                                        ))}
                                        <SelectItem value="__custom__">
                                            + Custom category...
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            ) : (
                                <div className="flex gap-2">
                                    <Input
                                        id="category"
                                        value={form.data.category}
                                        onChange={(e) =>
                                            form.setData(
                                                'category',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="e.g. routing, queues, models"
                                        className="font-mono text-xs"
                                        required
                                    />
                                    {categories.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setCustomCategory(false);
                                                form.setData(
                                                    'category',
                                                    categories[0] ?? '',
                                                );
                                            }}
                                            className="shrink-0 rounded-lg border border-zinc-200 px-2.5 text-xs text-zinc-600 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400"
                                        >
                                            List
                                        </button>
                                    )}
                                </div>
                            )}
                            <InputError message={form.errors.category} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="framework_version">
                                Framework Version
                            </Label>
                            <Input
                                id="framework_version"
                                value={form.data.framework_version}
                                onChange={(e) =>
                                    form.setData(
                                        'framework_version',
                                        e.target.value,
                                    )
                                }
                                placeholder="0.7.0"
                                className="font-mono text-xs"
                            />
                            <InputError
                                message={form.errors.framework_version}
                            />
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="title_bn">Bangla Title</Label>
                            <Input
                                id="title_bn"
                                value={form.data.title_bn}
                                onChange={(e) =>
                                    form.setData('title_bn', e.target.value)
                                }
                                placeholder="Laravel Rust-এ Queues ব্যবহার"
                                required
                            />
                            <InputError message={form.errors.title_bn} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="title_en">English Title</Label>
                            <Input
                                id="title_en"
                                value={form.data.title_en}
                                onChange={(e) =>
                                    form.setData('title_en', e.target.value)
                                }
                                placeholder="Using Queues in Laravel Rust"
                                required
                            />
                            <InputError message={form.errors.title_en} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="summary_bn">Summary</Label>
                        <Input
                            id="summary_bn"
                            value={form.data.summary_bn}
                            onChange={(e) =>
                                form.setData('summary_bn', e.target.value)
                            }
                            placeholder="Short 1-line summary for cards and SEO..."
                            required
                        />
                        <InputError message={form.errors.summary_bn} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="markdown_body">Markdown Body</Label>
                        <textarea
                            id="markdown_body"
                            rows={14}
                            value={form.data.markdown_body}
                            onChange={(e) =>
                                form.setData('markdown_body', e.target.value)
                            }
                            placeholder={`## Introduction\n\nWrite your guide content in Markdown...`}
                            className="w-full rounded-lg border border-zinc-200 bg-white p-3.5 font-mono text-[13px] leading-[1.6] text-zinc-900 outline-none placeholder:text-zinc-400 focus-visible:border-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-950/10 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus-visible:border-white dark:focus-visible:ring-white/15"
                            required
                        />
                        <InputError message={form.errors.markdown_body} />
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-zinc-200/70 pt-4 dark:border-zinc-800">
                        <Link
                            href="/admin/articles"
                            className="inline-flex h-9 items-center rounded-lg border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                        >
                            Cancel
                        </Link>
                        <Button type="submit" disabled={form.processing}>
                            <FilePlus2 className="size-3.5" />
                            <span>
                                {form.processing
                                    ? 'Creating & Syncing...'
                                    : 'Create File & Sync'}
                            </span>
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}
