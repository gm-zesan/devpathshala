import { router } from '@inertiajs/react';
import { ExternalLink } from 'lucide-react';
import { DataTabs } from '@/components/data/DataTabs';
import { LastUpdatedBadge } from '@/components/data/LastUpdatedBadge';
import { MonoDailyLineChart } from '@/components/data/PureMonoCharts';
import { Container } from '@/components/kb/container';
import { SeoHead } from '@/components/kb/seo-head';
import { useLocale } from '@/hooks/use-locale';
import type { StatsPageProps } from '@/types/data';

function fmt(n: number): string {
    return n.toLocaleString('en-US');
}

export default function StatsPage({
    locale,
    seo,
    lastUpdated,
    framework,
    repos,
    crate,
    goModule,
    releaseCounts,
    starHistory,
}: StatsPageProps) {
    const isEn = locale === 'en';
    const { localeUrl } = useLocale();

    const setFramework = (fw: StatsPageProps['framework']) => {
        router.get(
            localeUrl('/stats'),
            fw === 'all' ? {} : { framework: fw },
            { preserveScroll: true, preserveState: true },
        );
    };

    const totalStars = repos.reduce((sum, r) => sum + r.stars, 0);
    const hasData = repos.length > 0 || crate !== null;

    return (
        <>
            <SeoHead seo={seo} />
            <Container className="py-10 sm:py-12">
                <DataTabs active="stats" />

                <header className="mb-8 space-y-4">
                    <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
                        {isEn
                            ? 'Stats: downloads, GitHub stars and releases'
                            : 'পরিসংখ্যান: download, GitHub star আর release'}
                    </h1>
                    <p className="max-w-3xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {isEn
                            ? "Official numbers on how much Laravel Rust and Laravel Go are used. The numbers come straight from crates.io, GitHub and Go's official sources."
                            : 'Laravel Rust আর Laravel Go কতটা ব্যবহৃত হচ্ছে, তার সরকারি হিসাব এখানে। সংখ্যাগুলো সরাসরি crates.io, GitHub আর Go-র official উৎস থেকে আসে।'}
                    </p>
                    <LastUpdatedBadge lastUpdated={lastUpdated} locale={locale} />
                </header>

                {!hasData ? (
                    <div className="rounded-xl border border-zinc-200 p-8 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                        {isEn
                            ? 'No stats have been fetched yet.'
                            : 'এখনো কোনো পরিসংখ্যান আনা হয়নি।'}
                    </div>
                ) : (
                    <div className="space-y-10">
                        {/* Framework filter */}
                        <div className="inline-flex rounded-lg border border-zinc-200 p-0.5 dark:border-zinc-800">
                            {(
                                [
                                    ['all', isEn ? 'All' : 'সব'],
                                    ['laravel-rust', 'Laravel Rust'],
                                    ['laravel-go', 'Laravel Go'],
                                ] as const
                            ).map(([key, label]) => (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => setFramework(key)}
                                    className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                                        framework === key
                                            ? 'bg-zinc-950 text-white dark:bg-white dark:text-zinc-950'
                                            : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        {/* KPI cards */}
                        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {crate && framework !== 'laravel-go' && (
                                <div className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
                                    <div className="font-mono text-xs text-zinc-500">
                                        crates.io (laravel-rust)
                                    </div>
                                    <div className="mt-1 font-mono text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                                        {fmt(crate.totalDownloads)}
                                    </div>
                                    {crate.lastFullDay && (
                                        <div className="mt-1 font-mono text-xs text-zinc-500 tabular-nums">
                                            {isEn ? 'Last full day:' : 'শেষ পূর্ণ দিন:'}{' '}
                                            {fmt(crate.lastFullDay.downloads)}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
                                <div className="font-mono text-xs text-zinc-500">
                                    {isEn ? 'GitHub Stars' : 'GitHub স্টার'}
                                </div>
                                <div className="mt-1 font-mono text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                                    {fmt(totalStars)}
                                </div>
                                <div className="mt-1 font-mono text-xs text-zinc-500">
                                    {repos.length}{' '}
                                    {isEn ? 'repositories' : 'টি রিপো'}
                                </div>
                            </div>

                            {framework !== 'laravel-go' && (
                                <div className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
                                    <div className="font-mono text-xs text-zinc-500">
                                        Laravel Rust
                                    </div>
                                    <div className="mt-1 font-mono text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                                        {crate?.newestVersion
                                            ? `v${crate.newestVersion}`
                                            : '-'}
                                    </div>
                                    <div className="mt-1 font-mono text-xs text-zinc-500 tabular-nums">
                                        {releaseCounts['laravel-rust'] ?? 0}{' '}
                                        {isEn ? 'releases' : 'টি রিলিজ'}
                                    </div>
                                </div>
                            )}

                            {framework !== 'laravel-rust' && (
                                <div className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
                                    <div className="font-mono text-xs text-zinc-500">
                                        Laravel Go (go.laravel.com)
                                    </div>
                                    <div className="mt-1 font-mono text-2xl font-bold text-zinc-950 tabular-nums dark:text-white">
                                        {goModule.latestVersion ?? '-'}
                                    </div>
                                    <div className="mt-1 font-mono text-xs text-zinc-500 tabular-nums">
                                        {releaseCounts['laravel-go'] ?? 0}{' '}
                                        {isEn ? 'releases' : 'টি রিলিজ'}
                                    </div>
                                </div>
                            )}
                        </section>

                        {/* Daily downloads chart */}
                        {crate &&
                            framework !== 'laravel-go' &&
                            crate.daily.length > 0 && (
                                <section className="space-y-2">
                                    <MonoDailyLineChart
                                        title={
                                            isEn
                                                ? 'laravel-rust daily downloads (UTC)'
                                                : 'laravel-rust দৈনিক download (UTC)'
                                        }
                                        ariaLabel={
                                            isEn
                                                ? 'Daily downloads chart for laravel-rust'
                                                : 'laravel-rust দৈনিক download চার্ট'
                                        }
                                        points={crate.daily}
                                        locale={locale}
                                    />
                                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                        {isEn
                                            ? 'crates.io counts every download, including CI and mirrors, so this number is higher than the number of users.'
                                            : 'crates.io প্রতিটি download গোনে, CI আর mirror সহ। তাই এই সংখ্যা ব্যবহারকারীর সংখ্যার চেয়ে বেশি।'}
                                    </p>
                                </section>
                            )}

                        {/* GitHub Table */}
                        <section className="space-y-3">
                            <h2 className="text-xl font-semibold text-zinc-950 dark:text-white">
                                {isEn
                                    ? 'GitHub repositories'
                                    : 'GitHub রিপোজিটরি'}
                            </h2>
                            <div
                                className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800"
                                role="region"
                                aria-label="GitHub repositories"
                            >
                                <table className="w-full border-collapse text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-zinc-200 font-mono text-xs text-zinc-500 dark:border-zinc-800">
                                            <th className="p-3">Repo</th>
                                            <th className="p-3">Role</th>
                                            <th className="p-3">Stars</th>
                                            <th className="p-3">Forks</th>
                                            <th className="p-3">Open Issues</th>
                                            <th className="p-3">Open PRs</th>
                                            <th className="p-3">Contributors</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-zinc-100 font-mono text-xs tabular-nums dark:divide-zinc-900">
                                        {repos.map((r) => (
                                            <tr key={r.fullName}>
                                                <td className="p-3 font-medium text-zinc-950 dark:text-white">
                                                    <a
                                                        href={r.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-1 underline"
                                                    >
                                                        <span>{r.fullName}</span>
                                                        <ExternalLink className="size-3" />
                                                    </a>
                                                </td>
                                                <td className="p-3 text-zinc-500">
                                                    {r.role}
                                                </td>
                                                <td className="p-3">
                                                    {fmt(r.stars)}
                                                </td>
                                                <td className="p-3">
                                                    {fmt(r.forks)}
                                                </td>
                                                <td className="p-3">
                                                    {r.openIssues !== null
                                                        ? fmt(r.openIssues)
                                                        : '-'}
                                                </td>
                                                <td className="p-3">
                                                    {r.openPullRequests !== null
                                                        ? fmt(
                                                              r.openPullRequests,
                                                          )
                                                        : '-'}
                                                </td>
                                                <td className="p-3">
                                                    {r.contributors !== null
                                                        ? fmt(r.contributors)
                                                        : '-'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>

                        {/* Go module card & Star history */}
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            {framework !== 'laravel-rust' && (
                                <section className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
                                    <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
                                        Go Module: {goModule.module}
                                    </h2>
                                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                                        {isEn
                                            ? 'Download counts are not published for Go modules.'
                                            : 'Go module-এর download সংখ্যা official ভাবে প্রকাশ করা হয় না।'}
                                    </p>
                                    <dl className="mt-4 grid grid-cols-2 gap-4 font-mono text-xs">
                                        <div>
                                            <dt className="text-zinc-500">
                                                Latest version
                                            </dt>
                                            <dd className="mt-1 text-base font-bold text-zinc-950 dark:text-white">
                                                {goModule.latestVersion ?? '-'}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="text-zinc-500">
                                                Imported by (best effort)
                                            </dt>
                                            <dd className="mt-1 text-base font-bold text-zinc-950 tabular-nums dark:text-white">
                                                {goModule.importedByModules !==
                                                null
                                                    ? `${fmt(goModule.importedByModules)} modules`
                                                    : '-'}
                                            </dd>
                                        </div>
                                    </dl>
                                </section>
                            )}

                            <section className="rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
                                <h2 className="text-lg font-semibold text-zinc-950 dark:text-white">
                                    {isEn
                                        ? 'GitHub star history'
                                        : 'GitHub স্টার ইতিহাস'}
                                </h2>
                                {starHistory.length < 2 ? (
                                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                                        {isEn
                                            ? 'History is building up from daily snapshots. Check back after the next scheduled refresh.'
                                            : 'ইতিহাস জমা হচ্ছে। প্রতিদিনের snapshot থেকে এখানে স্টারের ধারা দেখা যাবে।'}
                                    </p>
                                ) : (
                                    <div className="mt-3 overflow-x-auto">
                                        <table className="w-full border-collapse text-left font-mono text-xs tabular-nums">
                                            <thead>
                                                <tr className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
                                                    <th className="py-1.5 pr-3">
                                                        Date
                                                    </th>
                                                    {repos.map((r) => (
                                                        <th
                                                            key={r.fullName}
                                                            className="py-1.5 px-2"
                                                        >
                                                            {r.fullName}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-900">
                                                {starHistory.map((row) => (
                                                    <tr key={row.date}>
                                                        <td className="py-1.5 pr-3">
                                                            {row.date}
                                                        </td>
                                                        {repos.map((r) => (
                                                            <td
                                                                key={r.fullName}
                                                                className="py-1.5 px-2"
                                                            >
                                                                {row.values[
                                                                    r.fullName
                                                                ] !== undefined
                                                                    ? fmt(
                                                                          row
                                                                              .values[
                                                                              r
                                                                                  .fullName
                                                                          ],
                                                                      )
                                                                    : '-'}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </section>
                        </div>

                        {/* Version downloads table */}
                        {crate &&
                            framework !== 'laravel-go' &&
                            crate.versions.length > 0 && (
                                <section className="space-y-3">
                                    <h2 className="text-xl font-semibold text-zinc-950 dark:text-white">
                                        {isEn
                                            ? 'laravel-rust downloads by version'
                                            : 'version অনুযায়ী laravel-rust download'}
                                    </h2>
                                    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                                        <table className="w-full border-collapse text-left text-sm">
                                            <thead>
                                                <tr className="border-b border-zinc-200 font-mono text-xs text-zinc-500 dark:border-zinc-800">
                                                    <th className="p-3">
                                                        Version
                                                    </th>
                                                    <th className="p-3">
                                                        Published (UTC)
                                                    </th>
                                                    <th className="p-3">
                                                        Downloads
                                                    </th>
                                                    <th className="p-3">
                                                        Share
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-zinc-100 font-mono text-xs tabular-nums dark:divide-zinc-900">
                                                {crate.versions.map((v) => (
                                                    <tr key={v.version}>
                                                        <td className="p-3 font-medium text-zinc-950 dark:text-white">
                                                            v{v.version}
                                                        </td>
                                                        <td className="p-3 text-zinc-500">
                                                            {v.publishedAt.slice(
                                                                0,
                                                                10,
                                                            )}
                                                        </td>
                                                        <td className="p-3">
                                                            {fmt(v.downloads)}
                                                        </td>
                                                        <td className="p-3">
                                                            {v.share}%
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </section>
                            )}
                    </div>
                )}
            </Container>
        </>
    );
}
