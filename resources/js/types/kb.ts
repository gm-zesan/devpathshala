export type NavigationLesson = {
    id: number;
    lesson_key: string;
    slug: string;
    group_key: string | null;
    group_title_bn: string | null;
    title: string;
    title_en: string;
    title_bn: string;
    content_type: string;
    kind: string | null;
    status: 'verified' | 'planned';
    is_fallback?: boolean;
    url: string | null;
    difficulty: string | null;
    difficulty_bn: string | null;
    difficulty_label?: string | null;
    framework_version: string | null;
    read_time_min: number | null;
};

export type NavigationModule = {
    id: number;
    module_key: string;
    slug: string;
    title?: string;
    title_en: string;
    title_bn: string;
    verified_count: number;
    total_count: number;
    lessons: NavigationLesson[];
};

export type NavigationTrack = {
    slug: string;
    title?: string;
    title_en: string;
    title_bn: string;
    description?: string | null;
    description_bn: string | null;
    description_en?: string | null;
    url: string;
    verified_count: number;
    total_count: number;
    modules: NavigationModule[];
};

export type TrackSummary = {
    slug: string;
    title?: string;
    title_en: string;
    title_bn: string;
    description?: string | null;
    description_bn: string | null;
    description_en?: string | null;
    url: string;
    module_count: number;
    verified_count: number;
    total_count: number;
};

export type TocChild = {
    id: string;
    text: string;
    level: number;
};

export type TocItem = {
    id: string;
    text: string;
    level: number;
    children: TocChild[];
};

export type ArticleSourceItem = {
    label: string;
    url: string;
    kind?: string | null;
};

export type SeoProps = {
    title: string;
    description: string;
    canonical: string;
    ogType: string;
    robots: string;
    jsonLd?: Record<string, unknown> | Array<Record<string, unknown>> | null;
    alternates?: Record<string, string>;
};

export type SearchResultItem = {
    slug: string;
    locale?: 'bn' | 'en';
    is_fallback?: boolean;
    track: string;
    track_bn: string;
    track_label?: string;
    content_type: string;
    content_type_bn: string;
    content_type_label?: string;
    category: string;
    difficulty: string;
    difficulty_bn: string;
    difficulty_label?: string;
    title?: string;
    title_bn: string;
    title_en: string;
    summary_bn: string;
    snippet: string;
    framework_version: string | null;
    read_time_min: number;
    url: string;
};

export type BreadcrumbItem = {
    label: string;
    url: string;
};

export type SharedKbProps = {
    appName?: string;
    locale?: 'bn' | 'en';
    availableLocales?: Array<'bn' | 'en'>;
    translations?: Record<string, string>;
    navigation?: NavigationTrack[];
    tracks?: TrackSummary[];
    flash?: {
        success?: string | null;
        error?: string | null;
        subscribeStatus?: 'subscribed' | 'already_subscribed' | null;
    };
    auth?: {
        user?: {
            id: number;
            name: string;
            email: string;
            is_admin: boolean;
        } | null;
    };
};
