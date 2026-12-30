import { router } from '@inertiajs/react';
import {
    ArrowRight,
    BookOpen,
    Compass,
    Lightbulb,
    Search,
    X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Fragment, useEffect, useRef, useState } from 'react';
import {
    EASE_ENTER,
    EASE_EXIT,
    useSafeReducedMotion,
} from '@/components/motion';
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
    const reducedMotion = useSafeReducedMotion();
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

    const quickLinks = [
        {
            label: t('nav.rust_track'),
            url: localeUrl('/tracks/laravel-rust'),
            icon: Compass,
        },
        {
            label: t('nav.go_track'),
            url: localeUrl('/tracks/laravel-go'),
            icon: Compass,
        },
        {
            label: t('nav.tips_hub'),
            url: localeUrl('/tips'),
            icon: Lightbulb,
        },
        {
            label: t('tracks.search_all'),
            url: localeUrl('/search'),
            icon: BookOpen,
        },
    ];

    return (
        <AnimatePresence>
            {open && (
                <div
                    className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24"
                    role="dialog"
                    aria-modal="true"
                    aria-label={t('cmd.title')}
                    onKeyDown={handleKeyDown}
                >
                    <motion.div
                        initial={
                            reducedMotion ? { opacity: 1 } : { opacity: 0 }
                        }
                        animate={{
                            opacity: 1,
                            transition: reducedMotion
                                ? { duration: 0 }
                                : { duration: 0.15, ease: EASE_ENTER },
                        }}
                        exit={
                            reducedMotion
                                ? { opacity: 0, transition: { duration: 0 } }
                                : {
                                      opacity: 0,
                                      transition: {
                                          duration: 0.12,
                                          ease: EASE_EXIT,
                                      },
                                  }
                        }
                        className="fixed inset-0 bg-zinc-950/45 backdrop-blur-xs dark:bg-black/65"
                        onClick={onClose}
                        aria-hidden="true"
                    />
                    <motion.div
                        initial={
                            reducedMotion
                                ? { opacity: 1, scale: 1, y: 0 }
                                : { opacity: 0, scale: 0.98, y: -6 }
                        }
                        animate={{
                            opacity: 1,
                            scale: 1,
                            y: 0,
                            transition: reducedMotion
                                ? { duration: 0 }
                                : { duration: 0.16, ease: EASE_ENTER },
                        }}
                        exit={
                            reducedMotion
                                ? { opacity: 0, transition: { duration: 0 } }
                                : {
                                      opacity: 0,
                                      scale: 0.98,
                                      y: -4,
                                      transition: {
                                          duration: 0.12,
                                          ease: EASE_EXIT,
                                      },
                                  }
                        }
                        className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-[0_24px_60px_-15px_rgba(9,9,11,0.22)] dark:border-zinc-800 dark:bg-[#111113] dark:shadow-[0_24px_60px_-15px_rgba(0,0,0,0.75)]"
                    >
                        <div className="flex h-13 items-center gap-3 border-b border-zinc-200/80 px-4 dark:border-zinc-800/90">
                            <Search className="size-4 shrink-0 text-zinc-400" />
                            <input
                                ref={inputRef}
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={t('cmd.placeholder')}
                                className="w-full bg-transparent text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 dark:text-white dark:placeholder:text-zinc-500 [&::-webkit-search-cancel-button]:appearance-none"
                            />
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label={t('cmd.close')}
                                className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:hover:bg-zinc-800 dark:hover:text-white"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="max-h-96 overflow-y-auto p-2">
                            {loading && (
                                <p className="px-3 py-5 text-sm text-zinc-500 dark:text-zinc-400">
                                    {t('cmd.searching')}
                                </p>
                            )}

                            {!loading && query.trim() === '' && (
                                <div className="py-1">
                                    <p className="px-3 py-2 text-xs text-zinc-500 dark:text-zinc-400">
                                        {t('cmd.empty_prompt')}
                                    </p>
                                    <div className="mt-1 space-y-0.5">
                                        {quickLinks.map((item) => {
                                            const Icon = item.icon;
                                            return (
                                                <button
                                                    key={item.url}
                                                    type="button"
                                                    onClick={() =>
                                                        goToResult(item.url)
                                                    }
                                                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-100/80 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800/60 dark:hover:text-white"
                                                >
                                                    <span className="flex items-center gap-2.5">
                                                        <Icon className="size-4 text-zinc-400" />
                                                        <span className="font-medium">
                                                            {item.label}
                                                        </span>
                                                    </span>
                                                    <ArrowRight className="size-3.5 text-zinc-400" />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {!loading &&
                                query.trim() !== '' &&
                                results.length === 0 && (
                                    <div className="px-3 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
                                        {t('cmd.no_results')}
                                    </div>
                                )}

                            {!loading && results.length > 0 && (
                                <ul className="space-y-1">
                                    {results.map((item, idx) => (
                                        <li key={item.slug}>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    goToResult(item.url)
                                                }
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
                                                        {item.title ??
                                                            item.title_bn}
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

                        <div className="flex items-center justify-between border-t border-zinc-200/80 bg-zinc-50/80 px-4 py-2.5 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
                            <span>{t('cmd.keyboard_hint')}</span>
                            {query.trim() !== '' ? (
                                <button
                                    type="button"
                                    onClick={submitFullSearch}
                                    className="font-medium text-zinc-950 hover:underline dark:text-white"
                                >
                                    {t('cmd.view_all')} →
                                </button>
                            ) : (
                                <kbd className="rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400">
                                    ESC
                                </kbd>
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
