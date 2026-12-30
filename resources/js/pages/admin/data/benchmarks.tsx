import { Head, router } from '@inertiajs/react';

interface AdminDataset {
    id: number;
    slug: string;
    name_en: string;
    origin: string;
    compiler_name: string | null;
    license: string | null;
    is_published: boolean;
    tests: {
        id: number;
        slug: string;
        author: string;
        title: string;
        published_on: string | null;
        ratio_rust_vs_php: number | null;
        ratio_go_vs_php: number | null;
        results_count: number;
        is_published: boolean;
    }[];
}

export default function AdminBenchmarksPage({
    datasets,
}: {
    datasets: AdminDataset[];
}) {
    return (
        <>
            <Head title="Admin Benchmarks">
                <meta name="robots" content="noindex, nofollow" />
            </Head>

            <div className="space-y-8">
                <header>
                    <h1 className="text-xl font-semibold text-zinc-950 dark:text-white">
                        Benchmarks Datasets & Tests
                    </h1>
                    <p className="mt-1 text-sm text-zinc-500">
                        Toggle visibility for datasets and individual benchmark
                        tests.
                    </p>
                </header>

                {datasets.map((ds) => (
                    <section
                        key={ds.id}
                        className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-semibold text-zinc-950 dark:text-white">
                                    {ds.name_en}
                                </h2>
                                <p className="font-mono text-xs text-zinc-500">
                                    {ds.slug} · {ds.origin}
                                    {ds.compiler_name
                                        ? ` · ${ds.compiler_name} (${ds.license})`
                                        : ''}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    router.patch(
                                        `/admin/benchmarks/datasets/${ds.id}/toggle`,
                                        {},
                                        { preserveScroll: true },
                                    )
                                }
                                className="rounded-md border border-zinc-300 px-3 py-1 font-mono text-xs dark:border-zinc-700"
                            >
                                {ds.is_published ? 'Published' : 'Hidden'}
                            </button>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-sm">
                                <thead>
                                    <tr className="border-b border-zinc-200 font-mono text-xs text-zinc-500 dark:border-zinc-800">
                                        <th className="py-2 pr-3">Author</th>
                                        <th className="py-2 px-3">Rust/PHP</th>
                                        <th className="py-2 px-3">Go/PHP</th>
                                        <th className="py-2 px-3">Results</th>
                                        <th className="py-2 pl-3 text-right">
                                            Status
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-100 font-mono text-xs dark:divide-zinc-900">
                                    {ds.tests.map((t) => (
                                        <tr key={t.id}>
                                            <td className="py-2 pr-3 font-sans font-medium text-zinc-950 dark:text-white">
                                                {t.author}
                                            </td>
                                            <td className="py-2 px-3">
                                                {t.ratio_rust_vs_php ?? '-'}x
                                            </td>
                                            <td className="py-2 px-3">
                                                {t.ratio_go_vs_php !== null
                                                    ? `${t.ratio_go_vs_php}x`
                                                    : '-'}
                                            </td>
                                            <td className="py-2 px-3">
                                                {t.results_count}
                                            </td>
                                            <td className="py-2 pl-3 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.patch(
                                                            `/admin/benchmarks/tests/${t.id}/toggle`,
                                                            {},
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                    className="rounded border border-zinc-300 px-2 py-0.5 dark:border-zinc-700"
                                                >
                                                    {t.is_published
                                                        ? 'published'
                                                        : 'hidden'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                ))}
            </div>
        </>
    );
}
