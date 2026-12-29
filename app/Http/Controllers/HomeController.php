<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\ArticleStatus;
use App\Models\Article;
use App\Services\Kb\NavigationService;
use App\Services\Kb\SeoService;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __invoke(NavigationService $navigation, SeoService $seo): Response
    {
        $locale = app()->getLocale() === 'en' ? 'en' : 'bn';

        $rustArticles = $this->latestByTrack('laravel-rust', $locale, 4);
        $goArticles = $this->latestByTrack('laravel-go', $locale, 4);

        $latestArticles = $rustArticles
            ->concat($goArticles)
            ->sortByDesc(fn (Article $article): string => ($article->verified_at?->toDateString() ?? '').'-'.str_pad((string) $article->id, 6, '0', STR_PAD_LEFT))
            ->values()
            ->map(fn (Article $article): array => [
                'slug' => $article->slug,
                'locale' => $article->locale ?: 'bn',
                'is_fallback' => $locale === 'en' && ($article->locale ?: 'bn') !== 'en',
                'track' => $article->track->value,
                'track_bn' => $article->track->labelBn(),
                'track_label' => $article->track->labelFor($locale),
                'content_type' => $article->content_type->value,
                'content_type_bn' => $article->content_type->labelBn(),
                'content_type_label' => $article->content_type->labelFor($locale),
                'category' => $article->category,
                'title' => $locale === 'en' ? ($article->title_en ?: $article->title_bn) : $article->title_bn,
                'title_bn' => $article->title_bn,
                'title_en' => $article->title_en,
                'summary_bn' => $article->summary_bn,
                'difficulty' => $article->difficulty->value,
                'difficulty_bn' => $article->difficulty->labelBn(),
                'difficulty_label' => $article->difficulty->labelFor($locale),
                'framework_version' => $article->framework_version,
                'read_time_min' => $article->read_time_min,
                'url' => $article->publicUrl($locale),
            ])
            ->values();

        $featuredTips = $this->preferredQuickTips($locale, 6)
            ->map(fn (Article $tip): array => [
                'slug' => $tip->slug,
                'locale' => $tip->locale ?: 'bn',
                'is_fallback' => $locale === 'en' && ($tip->locale ?: 'bn') !== 'en',
                'category' => $tip->category,
                'title' => $locale === 'en' ? ($tip->title_en ?: $tip->title_bn) : $tip->title_bn,
                'title_bn' => $tip->title_bn,
                'title_en' => $tip->title_en,
                'summary_bn' => $tip->summary_bn,
                'difficulty' => $tip->difficulty->value,
                'difficulty_bn' => $tip->difficulty->labelBn(),
                'difficulty_label' => $tip->difficulty->labelFor($locale),
                'framework_version' => $tip->framework_version,
                'read_time_min' => $tip->read_time_min,
                'url' => $tip->publicUrl($locale),
            ])
            ->values();

        $publicArticlesQuery = Article::query()->whereRaw(
            'COALESCE(admin_status_override, status) IN (?, ?)',
            ArticleStatus::publicValues(),
        );

        $publicCount = (clone $publicArticlesQuery)->distinct('translation_key')->count('translation_key');
        $guidesCount = (clone $publicArticlesQuery)->articles()->distinct('translation_key')->count('translation_key');
        $quickTipsCount = (clone $publicArticlesQuery)->quickTips()->distinct('translation_key')->count('translation_key');

        $rustVersion = Article::query()
            ->public()
            ->listed()
            ->where('track', 'laravel-rust')
            ->whereNotNull('framework_version')
            ->orderByDesc('verified_at')
            ->value('framework_version') ?? '0.7.0';

        $heroTopicSpecs = [
            'routing' => [
                'label' => 'Routing',
                'track' => 'laravel-rust',
                'note_bn' => 'টাইপড রাউট প্যারামিটার ও হ্যান্ডলার',
                'note_en' => 'Typed route parameters and handlers',
                'subtopics_bn' => ['Typed params', 'Scoped binding', 'Middleware'],
                'subtopics_en' => ['Typed params', 'Scoped binding', 'Middleware'],
            ],
            'models' => [
                'label' => 'Models',
                'track' => 'laravel-go',
                'note_bn' => 'স্ট্রাক্ট ট্যাগ ও ইগার লোডিং',
                'note_en' => 'Struct tags and eager loading queries',
                'subtopics_bn' => ['Struct tags', 'Eager loading', 'Relations'],
                'subtopics_en' => ['Struct tags', 'Eager loading', 'Relations'],
            ],
            'validation' => [
                'label' => 'Validation',
                'track' => 'laravel-rust',
                'note_bn' => 'টাইপড ইনপুট ও বাধ্যতামূলক অথরাইজেশন',
                'note_en' => 'Typed request input and mandatory authorization',
                'subtopics_bn' => ['FormRequest', 'Serde rules', 'Auth check'],
                'subtopics_en' => ['FormRequest', 'Serde rules', 'Auth check'],
            ],
            'authentication' => [
                'label' => 'Auth',
                'track' => 'laravel-go',
                'note_bn' => 'সেশন লগইন ও অ্যাক্সেস টোকেন',
                'note_en' => 'Session login and access tokens',
                'subtopics_bn' => ['Session login', 'API tokens', 'Guards'],
                'subtopics_en' => ['Session login', 'API tokens', 'Guards'],
            ],
            'queues' => [
                'label' => 'Queues',
                'track' => 'laravel-rust',
                'note_bn' => 'ব্যাকগ্রাউন্ড জব, রিট্রাই ও ব্যাচ',
                'note_en' => 'Background jobs, retries, and batches',
                'subtopics_bn' => ['Async jobs', 'Retries', 'Batches'],
                'subtopics_en' => ['Async jobs', 'Retries', 'Batches'],
            ],
            'cache' => [
                'label' => 'Caching',
                'track' => 'laravel-rust',
                'note_bn' => 'মেমোরাইজেশন ও অ্যাটমিক লক',
                'note_en' => 'Remember helpers and atomic cache locks',
                'subtopics_bn' => ['Remember', 'Atomic locks', 'Redis TTL'],
                'subtopics_en' => ['Remember', 'Atomic locks', 'Redis TTL'],
            ],
            'mail' => [
                'label' => 'Mail',
                'track' => 'laravel-rust',
                'note_bn' => 'মেইলেবল, কিউ ও টেস্টিং ফেক',
                'note_en' => 'Mailables, queued sending, and fakes',
                'subtopics_bn' => ['Mailables', 'Queued mail', 'Mail fake'],
                'subtopics_en' => ['Mailables', 'Queued mail', 'Mail fake'],
            ],
            'testing' => [
                'label' => 'Testing',
                'track' => 'laravel-rust',
                'note_bn' => 'ফ্যাক্টরি ও টাইম ট্রাভেল টেস্ট',
                'note_en' => 'Factories and time-travel assertions',
                'subtopics_bn' => ['Factories', 'Time travel', 'Assertions'],
                'subtopics_en' => ['Factories', 'Time travel', 'Assertions'],
            ],
            'deployment' => [
                'label' => 'Deploy',
                'track' => 'laravel-go',
                'note_bn' => 'সিঙ্গেল বাইনারি প্রোডাকশন ডিপ্লয়',
                'note_en' => 'Single-binary production deployment',
                'subtopics_bn' => ['Single binary', 'Docker', 'Zero downtime'],
                'subtopics_en' => ['Single binary', 'Docker', 'Zero downtime'],
            ],
        ];

        $topicArticles = Article::query()
            ->public()
            ->listed()
            ->articles()
            ->whereIn('category', array_keys($heroTopicSpecs))
            ->orderByRaw('CASE WHEN locale = ? THEN 0 ELSE 1 END', [$locale])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'slug', 'locale', 'translation_key', 'track', 'content_type', 'category', 'title_bn', 'title_en']);

        $heroTopics = collect($heroTopicSpecs)
            ->map(function (array $spec, string $category) use ($topicArticles, $locale): ?array {
                $inCategory = $topicArticles->where('category', $category);
                $match = $inCategory->first(
                    fn (Article $a): bool => $a->track->value === $spec['track'],
                ) ?? $inCategory->first();

                if ($match === null) {
                    return null;
                }

                $uniqueCount = $inCategory
                    ->unique(fn (Article $a): string => $a->translation_key ?: $a->slug)
                    ->count();

                return [
                    'slug' => $match->slug,
                    'category' => $category,
                    'title' => $spec['label'],
                    'track_tag' => $match->track->value === 'laravel-go' ? 'GO' : 'RUST',
                    'note' => $locale === 'en' ? $spec['note_en'] : $spec['note_bn'],
                    'note_bn' => $spec['note_bn'],
                    'note_en' => $spec['note_en'],
                    'guides_count' => $uniqueCount,
                    'subtopics' => $locale === 'en' ? $spec['subtopics_en'] : $spec['subtopics_bn'],
                    'url' => $match->publicUrl($locale),
                ];
            })
            ->filter()
            ->values()
            ->all();

        $globeSeeds = Article::query()
            ->public()
            ->listed()
            ->where('locale', 'bn')
            ->orderBy('id')
            ->limit(40)
            ->pluck('slug')
            ->values()
            ->all();

        return Inertia::render('public/home', [
            'tracks' => $navigation->trackSummaries($locale),
            'latestArticles' => $latestArticles,
            'featuredTips' => $featuredTips,
            'publicCount' => $publicCount,
            'heroStats' => [
                'guidesCount' => $guidesCount,
                'quickTipsCount' => $quickTipsCount,
                'frameworkVersion' => $rustVersion,
            ],
            'heroTopics' => $heroTopics,
            'globeSeeds' => $globeSeeds,
            'seo' => $seo->forHome($locale)->toArray(),
        ]);
    }

    /**
     * @return Collection<int, Article>
     */
    private function latestByTrack(string $track, string $locale, int $limit): Collection
    {
        $candidates = Article::query()
            ->public()
            ->listed()
            ->articles()
            ->where('track', $track)
            ->orderByRaw('CASE WHEN locale = ? THEN 0 ELSE 1 END', [$locale])
            ->orderByDesc('verified_at')
            ->orderBy('id')
            ->limit($limit * 3)
            ->get([
                'id',
                'slug',
                'locale',
                'translation_key',
                'track',
                'content_type',
                'category',
                'title_bn',
                'title_en',
                'summary_bn',
                'difficulty',
                'framework_version',
                'read_time_min',
                'verified_at',
            ]);

        return $candidates
            ->unique(fn (Article $a): string => $a->translation_key ?: $a->slug)
            ->take($limit)
            ->values();
    }

    /**
     * @return Collection<int, Article>
     */
    private function preferredQuickTips(string $locale, int $limit): Collection
    {
        $candidates = Article::query()
            ->public()
            ->listed()
            ->quickTips()
            ->orderByRaw('CASE WHEN locale = ? THEN 0 ELSE 1 END', [$locale])
            ->orderBy('sort_order')
            ->orderBy('id')
            ->limit($limit * 3)
            ->get([
                'id',
                'slug',
                'locale',
                'translation_key',
                'track',
                'content_type',
                'category',
                'title_bn',
                'title_en',
                'summary_bn',
                'difficulty',
                'framework_version',
                'read_time_min',
            ]);

        return $candidates
            ->unique(fn (Article $a): string => $a->translation_key ?: $a->slug)
            ->take($limit)
            ->values();
    }
}
