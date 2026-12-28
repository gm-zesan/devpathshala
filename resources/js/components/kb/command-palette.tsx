import { router } from '@inertiajs/react';
import { ArrowRight, Search, X } from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';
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

        const timer = window.setTimeout(async () => {
            try {
                const res = await fetch(
                    `/search/suggest?q=${encodeURIComponent(trimmed)}`,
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
    }, [query, open]);

    if (!open) {
        return null;
    }

    const goToResult = (url: string) => {
        onClose();
        router.visit(url);
    };

    const submitFullSearch = () => {
        onClose();
        router.visit(`/search?q=${encodeURIComponent(query.trim())}`);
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
            aria-label="কনটেন্ট অনুসন্ধান"
            onKeyDown={handleKeyDown}
        >
            <div
                className="fixed inset-0 bg-black/50"
                onClick={onClose}
                aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-lg border border-border bg-card shadow-lg">
                <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                    <Search className="size-4 shrink-0 text-muted-foreground" />
                    <input
                        ref={inputRef}
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="বাংলা বা ইংরেজিতে খুঁজুন (যেমন: routing, মাইগ্রেশন, middleware)..."
                        className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                    />
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="অনুসন্ধান বন্ধ করো"
                        className="inline-flex size-8 items-center justify-center rounded border border-border text-muted-foreground hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="max-h-96 overflow-y-auto p-2">
                    {loading && (
                        <p className="px-3 py-4 text-sm text-muted-foreground">
                            খোঁজা হচ্ছে...
                        </p>
                    )}

                    {!loading && query.trim() === '' && (
                        <div className="px-3 py-4 text-sm text-muted-foreground">
                            যেকোনো গাইড, চিট শিট বা Quick Tip খুঁজতে টাইপ করো। পুরো
                            সার্চ পেজে যেতে Enter চাপো।
                        </div>
                    )}

                    {!loading &&
                        query.trim() !== '' &&
                        results.length === 0 && (
                            <div className="px-3 py-4 text-sm text-muted-foreground">
                                কোনো ফলাফল পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করো।
                            </div>
                        )}

                    {!loading && results.length > 0 && (
                        <ul className="space-y-1">
                            {results.map((item, idx) => (
                                <li key={item.slug}>
                                    <button
                                        type="button"
                                        onClick={() => goToResult(item.url)}
                                        className={`flex w-full items-start justify-between gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                                            idx === activeIndex
                                                ? 'bg-primary/10 text-foreground'
                                                : 'hover:bg-secondary'
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                                <span className="font-mono">
                                                    {item.track_bn}
                                                </span>
                                                <span>·</span>
                                                <span>
                                                    {item.content_type_bn}
                                                </span>
                                            </div>
                                            <p className="mt-0.5 font-semibold text-foreground">
                                                {item.title_bn}
                                            </p>
                                            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                                <SafeHighlightSnippet
                                                    text={item.snippet}
                                                />
                                            </p>
                                        </div>
                                        <ArrowRight className="mt-1 size-4 shrink-0 text-muted-foreground" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                {query.trim() !== '' && (
                    <div className="flex items-center justify-between border-t border-border bg-secondary/40 px-4 py-2 text-xs text-muted-foreground">
                        <span>কীবোর্ডে ↑↓ এবং Enter ব্যবহার করো</span>
                        <button
                            type="button"
                            onClick={submitFullSearch}
                            className="font-semibold text-primary hover:underline"
                        >
                            সব ফলাফল দেখো →
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
