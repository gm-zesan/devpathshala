import { Link } from '@inertiajs/react';

export function PublicFooter() {
    return (
        <footer className="mt-16 border-t border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
                <div>
                    <p className="font-semibold text-zinc-950 dark:text-white">
                        DevPathshala
                    </p>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        Laravel PHP অভিজ্ঞতা থেকে Laravel Rust ও Laravel Go শেখার
                        যাচাইকৃত বাংলা হ্যান্ডবুক।
                    </p>
                </div>

                <nav
                    aria-label="ফুটার লিংক"
                    className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-500 dark:text-zinc-400"
                >
                    <Link
                        href="/tracks/laravel-rust"
                        className="hover:text-zinc-950 dark:hover:text-white"
                    >
                        Laravel Rust
                    </Link>
                    <Link
                        href="/tracks/laravel-go"
                        className="hover:text-zinc-950 dark:hover:text-white"
                    >
                        Laravel Go
                    </Link>
                    <Link
                        href="/tracks/shared"
                        className="hover:text-zinc-950 dark:hover:text-white"
                    >
                        Shared
                    </Link>
                    <Link
                        href="/tips"
                        className="hover:text-zinc-950 dark:hover:text-white"
                    >
                        Quick Tips
                    </Link>
                    <Link
                        href="/search"
                        className="hover:text-zinc-950 dark:hover:text-white"
                    >
                        খুঁজুন
                    </Link>
                    <a
                        href="/sitemap.xml"
                        className="hover:text-zinc-950 dark:hover:text-white"
                    >
                        Sitemap
                    </a>
                </nav>
            </div>
        </footer>
    );
}
