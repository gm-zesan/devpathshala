import { router } from '@inertiajs/react';
import { ArrowRight, Search, X } from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';
import { useLocale } from '@/hooks/use-locale';
import type { SearchResultItem } from '@/types/kb';

export function SafeHighlightSnippet({ text }: { text: string }) {
    const parts = text.split(/(<mark>.*?<\/mark>)/g);

    return (
        <>
            {parts.map((part, idx) => {
                if (part.startsWith('<mark>') && part.endsWith('</mark>')) {
                    return <mark key={idx}>{part.slice(6, -7)}</mark>;
                }

                return <Fragment key={idx}>{part}</Fragment>;
            })}
        </>
    );
}

export function CommandPalette({
    open,
    onClose,
}: {
    open: boolean;
    onClose: () => void;
}) {
    const { locale, t, localeUrl } = useLocale();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResultItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (open) {
            window.setTimeout(() => inputRef.current?.focus(), 20);
        } else {
            setQuery('');
            setResults([]);
            setActiveIndex(0);
        }
    }, [open]);

    useEffect(() => {
        if (!open) {
            return;
        }

        const trimmed = query.trim();
        if (!trimmed) {
            setResults([]);
            setLoading(false);
            return;
        }

        const controller = new AbortController();
        setLoading(true);

        const suggestUrl = localeUrl('/search/suggest', locale);

        const timer = window.setTimeout(async () => {
            try {
                const res = await fetch(
                    `${suggestUrl}?q=${encodeURIComponent(trimmed)}`,
                    { signal: controller.signal },
                );
                if (res.ok) {
                    const data = (await res.json()) as {
                        results?: SearchResultItem[];
                    };
                    setResults(data.results ?? []);
                    setActiveIndex(0);
                }
            } catch {
                // Ignore abort / transient error
            } finally {
                setLoading(false);
            }
        }, 160);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query, open, locale]);

    if (!open) {
        return null;
    }

    const goToResult = (url: string) => {
        onClose();
        router.visit(url);
    };

    const submitFullSearch = () => {
        onClose();
        router.visit(
            `${localeUrl('/search', locale)}?q=${encodeURIComponent(query.trim())}`,
        );
    };

    const handleKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            onClose();
            return;
        }

        if (event.key === 'ArrowDown' && results.length > 0) {
            event.preventDefault();
            setActiveIndex((prev) => (prev + 1) % results.length);
        } else if (event.key === 'ArrowUp' && results.length > 0) {
            event.preventDefault();
            setActiveIndex(
                (prev) => (prev - 1 + results.length) % results.length,
            );
        } else if (event.key === 'Enter') {
            event.preventDefault();
            if (results[activeIndex]) {
                goToResult(results[activeIndex].url);
            } else if (query.trim()) {
                submitFullSearch();
            }
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24"
            role="dialog"
            aria-modal="true"
            aria-label={t('cmd.title')}
            onKeyDown={handleKeyDown}
        >
            <div
                className="fixed inset-0 bg-black/50"
                onClick={onClose}
                aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-800 dark:bg-zinc-950">
                <div className="flex items-center gap-3 border-b border-zinc-200/80 px-4 py-3 dark:border-zinc-800">
                    <Search className="size-4 shrink-0 text-zinc-400" />
                    <input
                        ref={inputRef}
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t('cmd.placeholder')}
                        className="w-full bg-transparent text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none dark:text-white"
                    />
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('cmd.close')}
                        className="inline-flex size-8 items-center justify-center rounded-md border border-zinc-200 text-zinc-500 hover:text-zinc-950 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="max-h-96 overflow-y-auto p-2">
                    {loading && (
                        <p className="px-3 py-4 text-sm text-zinc-500 dark:text-zinc-400">
                            {t('cmd.searching')}
                        </p>
                    )}

                    {!loading && query.trim() === '' && (
                        <div className="px-3 py-4 text-sm text-zinc-500 dark:text-zinc-400">
                            {t('cmd.empty_prompt')}
                        </div>
                    )}

                    {!loading &&
                        query.trim() !== '' &&
                        results.length === 0 && (
                            <div className="px-3 py-4 text-sm text-zinc-500 dark:text-zinc-400">
                                {t('cmd.no_results')}
                            </div>
                        )}

                    {!loading && results.length > 0 && (
                        <ul className="space-y-1">
                            {results.map((item, idx) => (
                                <li key={item.slug}>
                                    <button
                                        type="button"
                                        onClick={() => goToResult(item.url)}
                                        className={`flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                                            idx === activeIndex
                                                ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-800/80 dark:text-white'
                                                : 'hover:bg-zinc-50 dark:hover:bg-zinc-900'
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                                                <span className="font-mono">
                                                    {item.track_label ??
                                                        item.track_bn}
                                                </span>
                                                <span>·</span>
                                                <span>
                                                    {item.content_type_label ??
                                                        item.content_type_bn}
                                                </span>
                                                {item.is_fallback && (
                                                    <span className="font-mono text-[10px] text-zinc-400">
                                                        · বাংলা
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-0.5 font-medium text-zinc-950 dark:text-zinc-100">
                                                {item.title ?? item.title_bn}
                                            </p>
                                            <p className="mt-0.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                                                <SafeHighlightSnippet
                                                    text={item.snippet}
                                                />
                                            </p>
                                        </div>
                                        <ArrowRight className="mt-1 size-4 shrink-0 text-zinc-400" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {query.trim() !== '' && (
                    <div className="flex items-center justify-between border-t border-zinc-200/80 bg-zinc-50/70 px-4 py-2 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/50 dark:text-zinc-400">
                        <span>{t('cmd.keyboard_hint')}</span>
                        <button
                            type="button"
                            onClick={submitFullSearch}
                            className="font-medium text-primary hover:underline"
                        >
                            {t('cmd.view_all')} →
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
