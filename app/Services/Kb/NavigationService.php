<?php

declare(strict_types=1);

namespace App\Services\Kb;

use App\Enums\Track as TrackEnum;
use App\Models\Article;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\Track;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class NavigationService
{
    /**
     * @return list<array<string, mixed>>
     */
    public function tree(): array
    {
        /** @var list<array<string, mixed>> */
        return Cache::rememberForever('kb:navigation', function (): array {
            $tracks = Track::query()
                ->where('is_visible', true)
                ->orderBy('sort_order')
                ->with([
                    'modules' => fn ($q) => $q->orderBy('sort_order'),
                    'modules.lessons' => fn ($q) => $q->orderBy('sort_order'),
                    'modules.lessons.article:id,slug,track,content_type,category,difficulty,status,admin_status_override,framework_version,read_time_min,is_listed',
                ])
                ->get();

            /** @return list<array<string, mixed>> */
            return $tracks->map(function (Track $track): array {
                /** @var list<array<string, mixed>> $modules */
                $modules = $track->modules->map(function (Module $module): array {
                    $lessons = $module->lessons->map(fn (Lesson $lesson): array => $this->formatLesson($lesson))->values()->all();
                    $verifiedCount = collect($lessons)->where('status', 'verified')->count();

                    return [
                        'id' => $module->id,
                        'module_key' => $module->module_key,
                        'slug' => $module->slug,
                        'title_en' => $module->title_en,
                        'title_bn' => $module->title_bn,
                        'verified_count' => $verifiedCount,
                        'total_count' => count($lessons),
                        'lessons' => $lessons,
                    ];
                })->values()->all();

                $totalLessons = collect($modules)->sum('total_count');
                $verifiedLessons = collect($modules)->sum('verified_count');

                return [
                    'slug' => $track->slug,
                    'title_en' => $track->title_en,
                    'title_bn' => $track->title_bn,
                    'description_bn' => $track->description_bn,
                    'url' => "/tracks/{$track->slug}",
                    'verified_count' => $verifiedLessons,
                    'total_count' => $totalLessons,
                    'modules' => $modules,
                ];
            })->values()->all();
        });
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function trackSummaries(): array
    {
        /** @var list<array<string, mixed>> */
        return Cache::rememberForever('kb:tracks', function (): array {
            return collect($this->tree())
                ->map(fn (array $track): array => [
                    'slug' => $track['slug'],
                    'title_en' => $track['title_en'],
                    'title_bn' => $track['title_bn'],
                    'description_bn' => $track['description_bn'],
                    'url' => $track['url'],
                    'module_count' => count($track['modules']),
                    'verified_count' => $track['verified_count'],
                    'total_count' => $track['total_count'],
                ])
                ->values()
                ->all();
        });
    }

    /**
     * @return array<string, mixed>|null
     */
    public function findTrack(string $slug): ?array
    {
        foreach ($this->tree() as $track) {
            if ($track['slug'] === $slug) {
                return $track;
            }
        }

        return null;
    }

    /**
     * @return array{prev: ?array{title_bn: string, url: string}, next: ?array{title_bn: string, url: string}}
     */
    public function adjacentLessons(TrackEnum $track, Article $article): array
    {
        $trackNode = $this->findTrack($track->value);
        if ($trackNode === null) {
            return ['prev' => null, 'next' => null];
        }

        /** @var list<array{slug: string, title_bn: string, url: string}> $verified */
        $verified = [];
        foreach ($trackNode['modules'] as $module) {
            foreach ($module['lessons'] as $lesson) {
                if ($lesson['status'] === 'verified' && is_string($lesson['url'])) {
                    $verified[] = [
                        'slug' => $lesson['slug'],
                        'title_bn' => $lesson['title_bn'],
                        'url' => $lesson['url'],
                    ];
                }
            }
        }

        $currentIndex = null;
        foreach ($verified as $index => $item) {
            if ($item['slug'] === $article->slug) {
                $currentIndex = $index;

                break;
            }
        }

        if ($currentIndex === null) {
            return ['prev' => null, 'next' => null];
        }

        $prev = $currentIndex > 0 ? [
            'title_bn' => $verified[$currentIndex - 1]['title_bn'],
            'url' => $verified[$currentIndex - 1]['url'],
        ] : null;

        $next = isset($verified[$currentIndex + 1]) ? [
            'title_bn' => $verified[$currentIndex + 1]['title_bn'],
            'url' => $verified[$currentIndex + 1]['url'],
        ] : null;

        return ['prev' => $prev, 'next' => $next];
    }

    /**
     * @return list<array{slug: string, title_bn: string, status: string, url: ?string}>
     */
    public function prerequisitesFor(Article $article): array
    {
        $slugs = $article->prerequisites;
        if ($slugs === []) {
            return [];
        }

        /** @var Collection<string, Article> $articlesBySlug */
        $articlesBySlug = Article::query()
            ->whereIn('slug', $slugs)
            ->get(['id', 'slug', 'track', 'content_type', 'title_bn', 'status', 'admin_status_override', 'is_listed'])
            ->keyBy('slug');

        /** @var Collection<string, Lesson> $lessonsByKey */
        $lessonsByKey = Lesson::query()
            ->whereIn('lesson_key', $slugs)
            ->get(['id', 'lesson_key', 'title_bn'])
            ->keyBy('lesson_key');

        $result = [];
        foreach ($slugs as $slug) {
            $prereqArticle = $articlesBySlug->get($slug);
            if ($prereqArticle !== null && $prereqArticle->isPublic() && $prereqArticle->is_listed) {
                $result[] = [
                    'slug' => $slug,
                    'title_bn' => $prereqArticle->title_bn,
                    'status' => 'verified',
                    'url' => $prereqArticle->publicUrl(),
                ];

                continue;
            }

            $lesson = $lessonsByKey->get($slug);
            $titleBn = $prereqArticle !== null
                ? $prereqArticle->title_bn
                : ($lesson !== null ? $lesson->title_bn : $slug);

            $result[] = [
                'slug' => $slug,
                'title_bn' => $titleBn,
                'status' => 'planned',
                'url' => null,
            ];
        }

        return $result;
    }

    /**
     * @return array<string, mixed>
     */
    private function formatLesson(Lesson $lesson): array
    {
        $article = $lesson->article;
        $isAvailable = $article !== null && $article->isPublic() && $article->is_listed;

        return [
            'id' => $lesson->id,
            'lesson_key' => $lesson->lesson_key,
            'slug' => $article !== null ? $article->slug : $lesson->lesson_key,
            'group_key' => $lesson->group_key,
            'group_title_bn' => $lesson->group_title_bn,
            'title_en' => $lesson->title_en,
            'title_bn' => $lesson->title_bn,
            'content_type' => $lesson->content_type->value,
            'kind' => $lesson->kind,
            'status' => $isAvailable ? 'verified' : 'planned',
            'url' => $isAvailable ? $article->publicUrl() : null,
            'difficulty' => $isAvailable ? $article->difficulty->value : null,
            'difficulty_bn' => $isAvailable ? $article->difficulty->labelBn() : null,
            'framework_version' => $isAvailable ? $article->framework_version : null,
            'read_time_min' => $isAvailable ? $article->read_time_min : null,
        ];
    }
}
