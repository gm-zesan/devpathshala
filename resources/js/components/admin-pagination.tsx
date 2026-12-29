import { Link } from '@inertiajs/react';

export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export function AdminPagination({ links = [] }: { links?: PaginationLink[] }) {
    if (links.length <= 3) {
        return null;
    }

    return (
        <nav
            aria-label="Pagination"
            className="flex flex-wrap items-center gap-1.5"
        >
            {links.map((link, idx) => {
                if (link.label === '...') {
                    return (
                        <span
                            key={`dots-${idx}`}
                            aria-hidden="true"
                            className="px-2 py-1.5 font-mono text-xs text-zinc-400 dark:text-zinc-500"
                        >
                            ...
                        </span>
                    );
                }

                if (link.url) {
                    return (
                        <Link
                            key={`${link.label}-${idx}`}
                            href={link.url}
                            preserveScroll
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                                link.active
                                    ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700'
                            }`}
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    );
                }

                return (
                    <span
                        key={`${link.label}-${idx}`}
                        className="rounded-lg border border-zinc-200/70 px-3 py-1.5 text-xs text-zinc-400 tabular-nums dark:border-zinc-800/70 dark:text-zinc-600"
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                );
            })}
        </nav>
    );
}
