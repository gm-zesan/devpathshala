import type { SeoProps } from '@/types/kb';

export type Locale = 'bn' | 'en';
export type Framework = 'laravel-rust' | 'laravel-go';
export type Stack = 'laravel-php' | 'laravel-go' | 'laravel-rust' | 'other';

export interface LastUpdated {
    at: string | null;
    stale: boolean;
    lastRunFailed: boolean;
}

export type BenchmarkMetric =
    | 'throughput'
    | 'latency_avg'
    | 'latency_p50'
    | 'latency_p95'
    | 'latency_p99'
    | 'memory_idle'
    | 'memory_peak'
    | 'cpu';

export interface BenchmarkResult {
    scenario: string;
    stack: Stack;
    metric: BenchmarkMetric;
    value: number;
    unit: 'req/s' | 'ms' | 'MB' | 'MiB' | '%';
    isLowerBound: boolean;
}

export interface BenchmarkTest {
    slug: string;
    title: string;
    author: string;
    publishedOn: string | null;
    sourceUrl: string;
    historicalSourceUrl: string | null;
    isOfficialLaravel: boolean;
    isVendor: boolean;
    phpRuntime: string | null;
    phpSetup: string | null;
    machine: string | null;
    workload: string | null;
    caveat: string | null;
    ratioRustVsPhp: number | null;
    ratioGoVsPhp: number | null;
    ratioIsMinimum: boolean;
    hasGo: boolean;
    verificationStatus:
        | 'verified'
        | 'verified-historical'
        | 'verified-with-caveat'
        | 'unverified';
    verificationNote: string | null;
    results: BenchmarkResult[];
}

export interface BenchmarkDataset {
    slug: string;
    name: string;
    origin: 'own' | 'attributed';
    attribution: null | {
        compiler: string;
        compilerUrl: string;
        license: string;
        licenseUrl: string;
        credit: string;
        changesNote: string;
    };
    tests: BenchmarkTest[];
}

export interface BenchmarksPageProps {
    locale: Locale;
    seo: SeoProps;
    lastUpdated: LastUpdated;
    datasets: BenchmarkDataset[];
    filters: {
        dataset: string | null;
        compare: 'rust-php' | 'go-php' | 'rust-go' | 'all';
        metric: BenchmarkMetric;
        phpRuntime: string | null;
        sourceType: 'all' | 'official' | 'independent' | 'vendor';
        sort: 'ratio' | 'date';
    };
    summary: {
        testCount: number;
        independentMinRatio: number | null;
        independentMaxRatio: number | null;
        officialRatio: number | null;
        testsWithGo: number;
    };
    relatedArticles: { title: string; url: string }[];
}

export interface RepoStats {
    fullName: string;
    framework: Framework;
    role: 'starter' | 'framework';
    url: string;
    stars: number;
    forks: number;
    openIssues: number | null;
    openPullRequests: number | null;
    openIssuesAndPrs: number;
    contributors: number | null;
    capturedAt: string;
}

export interface StatsPageProps {
    locale: Locale;
    seo: SeoProps;
    lastUpdated: LastUpdated;
    framework: 'all' | Framework;
    repos: RepoStats[];
    crate: null | {
        name: 'laravel-rust';
        totalDownloads: number;
        versionsPublished: number;
        newestVersion: string;
        lastFullDay: { date: string; downloads: number } | null;
        previousFullDay: { date: string; downloads: number } | null;
        busiestFullDay: { date: string; downloads: number } | null;
        daily: {
            date: string;
            downloads: number;
            partialDay: boolean;
            releases: string[];
        }[];
        versions: {
            version: string;
            publishedAt: string;
            downloads: number;
            share: number;
            yanked: boolean;
        }[];
    };
    goModule: {
        module: 'go.laravel.com';
        latestVersion: string | null;
        versionsPublished: number;
        downloadCount: null;
        importedByModules: number | null;
    };
    releaseCounts: Record<Framework, number>;
    starHistory: { date: string; values: Record<string, number> }[];
}

export interface ReleaseEntry {
    framework: Framework;
    version: string;
    tag: string | null;
    releasedAt: string;
    channel: 'beta' | 'stable';
    isLatest: boolean;
    highlights: string[];
    breakingChanges: string[];
    needsSummary: boolean;
    changesVerified: boolean;
    links: {
        source: string | null;
        compare: string | null;
        changelog: string | null;
        upgradeGuide: string | null;
        package: string | null;
    };
}

export interface ReleasesPageProps {
    locale: Locale;
    seo: SeoProps;
    lastUpdated: LastUpdated;
    framework: 'all' | Framework;
    current: Partial<Record<Framework, ReleaseEntry>>;
    releases: ReleaseEntry[];
}

export interface NewsItemProps {
    slug: string;
    kind:
        | 'announcement'
        | 'release'
        | 'benchmark'
        | 'article'
        | 'video'
        | 'package';
    tracks: string[];
    publishedAt: string;
    sourceName: string;
    sourceUrl: string;
    title: string;
    summary: string;
    tags: string[];
}

export interface NewsPageProps {
    locale: Locale;
    seo: SeoProps;
    items: NewsItemProps[];
    filters: { track: string | null; kind: string | null; tag: string | null };
    pagination: {
        currentPage: number;
        lastPage: number;
        total: number;
        nextUrl: string | null;
        prevUrl: string | null;
    };
    availableTags: { tag: string; count: number }[];
}

export interface ResourceProps {
    slug: string;
    category: string;
    tracks: string[];
    url: string;
    domain: string;
    title: string;
    description: string | null;
    isOfficial: boolean;
    isFeatured: boolean;
}

export interface ResourcesPageProps {
    locale: Locale;
    seo: SeoProps;
    track: 'all' | Framework | 'shared';
    groups: { category: string; label: string; items: ResourceProps[] }[];
}

export type BlogEntryType = 'post' | 'external' | 'news';

export interface BlogItemProps {
    slug: string;
    entryType: BlogEntryType;
    isOwn: boolean;
    platform: string | null;
    kind:
        | 'announcement'
        | 'release'
        | 'benchmark'
        | 'article'
        | 'video'
        | 'package';
    tracks: string[];
    publishedAt: string;
    sourceName: string;
    sourceUrl: string | null;
    url: string;
    title: string;
    summary: string;
    coverUrl: string | null;
    readingTimeMin: number | null;
    tags: string[];
}

export interface BlogPageProps {
    locale: Locale;
    seo: SeoProps;
    items: BlogItemProps[];
    filters: {
        type: 'all' | 'own' | 'news';
        track: string | null;
        kind: string | null;
        tag: string | null;
    };
    pagination: {
        currentPage: number;
        lastPage: number;
        total: number;
        nextUrl: string | null;
        prevUrl: string | null;
    };
    availableTags: { tag: string; count: number }[];
}

export interface BlogPostPageProps {
    locale: Locale;
    fallbackLocale: Locale | null;
    seo: SeoProps;
    post: {
        slug: string;
        title: string;
        summary: string;
        bodyHtml: string;
        toc: {
            id: string;
            text: string;
            level: number;
            children: { id: string; text: string; level: number }[];
        }[];
        publishedAt: string;
        readingTimeMin: number | null;
        coverUrl: string | null;
        canonicalUrl: string | null;
        authorName: string;
        tracks: string[];
        tags: string[];
    };
    prevPost: { title: string; url: string } | null;
    nextPost: { title: string; url: string } | null;
    relatedArticles: { title: string; url: string }[];
}
