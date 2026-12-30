import { Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Clock, ExternalLink } from 'lucide-react';
import { formatDhakaDateTime } from '@/components/data/LastUpdatedBadge';
import { Container } from '@/components/kb/container';
import { SeoHead } from '@/components/kb/seo-head';
import { StaggerGroup, StaggerItem } from '@/components/motion';
import { useLocale } from '@/hooks/use-locale';
import type { BlogPostPageProps } from '@/types/data';

export default function BlogPostPage({
    locale,
    fallbackLocale,
    seo,
    post,
    prevPost,
    nextPost,
    relatedArticles,
}: BlogPostPageProps) {
    const isEn = locale === 'en';
    const { localeUrl } = useLocale();

    return (
        <>
            <SeoHead seo={seo} />
            <Container className="py-10 sm:py-12">
                <div className="mb-6">
                    <Link
                        href={localeUrl('/blog')}
                        className="group inline-flex items-center gap-1.5 font-mono text-xs text-zinc-500 transition-colors duration-150 hover:text-zinc-950 focus-visible:text-zinc-950 dark:hover:text-white dark:focus-visible:text-white"
                    >
                        <ArrowLeft className="size-3.5 transition-transform duration-150 group-hover:-translate-x-0.5 group-focus-visible:-translate-x-0.5" />
                        <span>{isEn ? 'Back to blog' : 'ব্লগে ফিরে যাও'}</span>
                    </Link>
                </div>

                {fallbackLocale !== null && (
                    <div
                        role="status"
                        className="mb-6 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                    >
                        {fallbackLocale === 'bn'
                            ? 'This post is only available in Bangla.'
                            : 'এই লেখাটি শুধুমাত্র ইংরেজিতে উপলব্ধ।'}
                    </div>
                )}

                <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                    <article className="lg:col-span-8">
                        <header className="mb-8 space-y-4">
                            <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-zinc-500">
                                <span>{post.authorName}</span>
                                <span>·</span>
                                <span>
                                    {formatDhakaDateTime(
                                        post.publishedAt,
                                        locale,
                                    )}
                                </span>
                                {post.readingTimeMin !== null && (
                                    <>
                                        <span>·</span>
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="size-3.5" />
                                            {post.readingTimeMin} min
                                        </span>
                                    </>
                                )}
                            </div>

                            <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
                                {post.title}
                            </h1>

                            <p className="text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                                {post.summary}
                            </p>

                            {post.canonicalUrl && (
                                <p className="font-mono text-xs text-zinc-500">
                                    {isEn
                                        ? 'Originally published at '
                                        : 'মূল প্রকাশনা: '}
                                    <a
                                        href={post.canonicalUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 underline"
                                    >
                                        <span>{post.canonicalUrl}</span>
                                        <ExternalLink className="size-3" />
                                    </a>
                                </p>
                            )}

                            {post.coverUrl && (
                                <img
                                    src={post.coverUrl}
                                    alt={post.title}
                                    className="w-full rounded-xl border border-zinc-200 object-cover dark:border-zinc-800"
                                />
                            )}
                        </header>

                        {/* Sanitized HTML rendered via RenderArticleHtml */}
                        <div
                            className="kb-prose prose prose-zinc dark:prose-invert max-w-none"
                            dangerouslySetInnerHTML={{ __html: post.bodyHtml }}
                        />

                        {post.tags.length > 0 && (
                            <div className="mt-8 flex flex-wrap gap-2 border-t border-zinc-200 pt-6 font-mono text-xs text-zinc-500 dark:border-zinc-800">
                                {post.tags.map((tag) => (
                                    <Link
                                        key={tag}
                                        href={`${localeUrl('/blog')}?tag=${encodeURIComponent(tag)}`}
                                        className="rounded border border-zinc-200 px-2.5 py-1 transition-colors duration-150 hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-900"
                                    >
                                        #{tag}
                                    </Link>
                                ))}
                            </div>
                        )}

                        {(prevPost || nextPost) && (
                            <StaggerGroup
                                as="nav"
                                aria-label="Post navigation"
                                className="mt-8 grid grid-cols-1 gap-4 border-t border-zinc-200 pt-6 sm:grid-cols-2 dark:border-zinc-800"
                            >
                                {prevPost ? (
                                    <StaggerItem as="div" index={0}>
                                        <Link
                                            href={prevPost.url}
                                            className="block rounded-xl border border-zinc-200 p-4 transition-colors duration-150 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:border-zinc-600 dark:hover:bg-zinc-900"
                                        >
                                            <div className="flex items-center gap-1 font-mono text-xs text-zinc-500">
                                                <ArrowLeft className="size-3" />
                                                <span>
                                                    {isEn
                                                        ? 'Previous'
                                                        : 'পূর্ববর্তী'}
                                                </span>
                                            </div>
                                            <div className="mt-1 font-medium text-zinc-950 dark:text-white">
                                                {prevPost.title}
                                            </div>
                                        </Link>
                                    </StaggerItem>
                                ) : (
                                    <div />
                                )}

                                {nextPost && (
                                    <StaggerItem as="div" index={1}>
                                        <Link
                                            href={nextPost.url}
                                            className="block rounded-xl border border-zinc-200 p-4 text-right transition-colors duration-150 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:border-zinc-600 dark:hover:bg-zinc-900"
                                        >
                                            <div className="flex items-center justify-end gap-1 font-mono text-xs text-zinc-500">
                                                <span>
                                                    {isEn ? 'Next' : 'পরবর্তী'}
                                                </span>
                                                <ArrowRight className="size-3" />
                                            </div>
                                            <div className="mt-1 font-medium text-zinc-950 dark:text-white">
                                                {nextPost.title}
                                            </div>
                                        </Link>
                                    </StaggerItem>
                                )}
                            </StaggerGroup>
                        )}
                    </article>

                    <aside className="space-y-6 lg:col-span-4">
                        {post.toc.length > 0 && (
                            <div className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
                                <h2 className="font-mono text-xs font-semibold text-zinc-500 uppercase">
                                    {isEn ? 'On this page' : 'এই পাতায়'}
                                </h2>
                                <ul className="mt-3 space-y-1.5 text-sm">
                                    {post.toc.map((h) => (
                                        <li key={h.id}>
                                            <a
                                                href={`#${h.id}`}
                                                className="text-zinc-700 hover:text-zinc-950 hover:underline dark:text-zinc-300 dark:hover:text-white"
                                            >
                                                {h.text}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {relatedArticles.length > 0 && (
                            <StaggerItem
                                index={0}
                                className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800"
                            >
                                <h2 className="font-mono text-xs font-semibold text-zinc-500 uppercase">
                                    {isEn ? 'Related KB guides' : 'সম্পর্কিত গাইড'}
                                </h2>
                                <ul className="mt-3 space-y-2 text-sm">
                                    {relatedArticles.map((art) => (
                                        <li key={art.url}>
                                            <Link
                                                href={art.url}
                                                className="font-medium underline transition-colors duration-150 hover:text-zinc-950 dark:hover:text-white"
                                            >
                                                {art.title}
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </StaggerItem>
                        )}
                    </aside>
                </div>
            </Container>
        </>
    );
}
