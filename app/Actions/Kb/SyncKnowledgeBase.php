<?php

declare(strict_types=1);

namespace App\Actions\Kb;

use App\Data\ParsedArticle;
use App\Data\SyncReport;
use App\Enums\ArticleStatus;
use App\Enums\ContentType;
use App\Enums\SyncStatus;
use App\Models\Article;
use App\Models\ArticleSource;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\SyncRun;
use App\Models\Tag;
use App\Models\Track;
use App\Services\Kb\ContentRepository;
use App\Services\Kb\FrontmatterValidator;
use DateTimeInterface;
use Illuminate\Support\Facades\DB;
use Throwable;

class SyncKnowledgeBase
{
    public function __construct(
        private readonly ContentRepository $repository,
        private readonly ParseMarkdownFile $parser,
        private readonly FrontmatterValidator $validator,
        private readonly RenderArticleHtml $renderer,
        private readonly UpdateSearchIndex $searchIndex,
        private readonly InvalidateKbCache $cacheInvalidator,
    ) {}

    public function execute(
        bool $dryRun = false,
        bool $strict = false,
        bool $force = false,
        bool $prune = false,
        string $trigger = 'cli',
        ?int $triggeredBy = null,
    ): SyncReport {
        $startedAt = now();
        $startMicro = microtime(true);

        $warnings = [];
        $errors = [];
        $parsedArticles = [];

        $markdownFiles = $this->repository->listMarkdownFiles();
        $filesSeen = count($markdownFiles);

        try {
            $tracksData = $this->repository->readJson('data/tracks.json');
            $navigationData = $this->repository->readJson('data/navigation.json');
            $quickTipsData = $this->repository->readJson('data/quick-tips.json');
        } catch (Throwable $exception) {
            $errors[] = 'Failed to read KB metadata JSON files: '.$exception->getMessage();

            return $this->recordFailedRun($trigger, $triggeredBy, $filesSeen, $warnings, $errors, $startedAt, $startMicro, $dryRun);
        }

        foreach ($markdownFiles as $relativePath) {
            try {
                $rawContents = $this->repository->readFile($relativePath);
                $raw = $this->parser->extractRaw($relativePath, $rawContents);
                $validation = $this->validator->validateFile($raw, $strict);

                foreach ($validation['warnings'] as $warning) {
                    $warnings[] = $warning;
                }
                foreach ($validation['errors'] as $error) {
                    $errors[] = $error;
                }

                if ($validation['article'] instanceof ParsedArticle) {
                    $parsedArticles[] = $validation['article'];
                }
            } catch (Throwable $exception) {
                $errors[] = $exception->getMessage();
            }
        }

        if ($errors === []) {
            $batchValidation = $this->validator->validateBatch($parsedArticles, $navigationData);
            foreach ($batchValidation['warnings'] as $warning) {
                $warnings[] = $warning;
            }
            foreach ($batchValidation['errors'] as $error) {
                $errors[] = $error;
            }
        }

        if ($errors !== []) {
            return $this->recordFailedRun($trigger, $triggeredBy, $filesSeen, $warnings, $errors, $startedAt, $startMicro, $dryRun);
        }

        $quickTipOrderMap = [];
        foreach ($quickTipsData['tips'] ?? [] as $tipEntry) {
            if (isset($tipEntry['slug'], $tipEntry['order'])) {
                $quickTipOrderMap[(string) $tipEntry['slug']] = (int) $tipEntry['order'];
            }
        }

        /** @var array<string, Article> $existingByLocaleSlug */
        $existingByLocaleSlug = Article::query()
            ->get()
            ->keyBy(fn (Article $a): string => ($a->locale ?: 'bn').':'.$a->slug)
            ->all();

        $articleLookup = [];
        foreach ($parsedArticles as $parsed) {
            $compositeKey = "{$parsed->locale}:{$parsed->slug}";
            $existing = $existingByLocaleSlug[$compositeKey] ?? null;
            $effectiveStatus = ($existing !== null ? $existing->admin_status_override : null) ?? $parsed->status;
            if (! isset($articleLookup[$parsed->slug]) || $parsed->locale === 'bn') {
                $articleLookup[$parsed->slug] = [
                    'track' => $parsed->track->value,
                    'content_type' => $parsed->contentType->value,
                    'is_public' => $effectiveStatus->isPublic(),
                ];
            }
        }

        $createdCount = 0;
        $updatedCount = 0;
        $unchangedCount = 0;
        $removedCount = 0;

        if ($dryRun) {
            foreach ($parsedArticles as $parsed) {
                $compositeKey = "{$parsed->locale}:{$parsed->slug}";
                $existing = $existingByLocaleSlug[$compositeKey] ?? null;
                if ($existing === null) {
                    $createdCount++;
                } elseif ($force || $existing->content_hash !== $parsed->contentHash) {
                    $updatedCount++;
                } else {
                    $unchangedCount++;
                }
            }

            $durationMs = (int) round((microtime(true) - $startMicro) * 1000);

            return new SyncReport(
                status: SyncStatus::Success,
                filesSeen: $filesSeen,
                createdCount: $createdCount,
                updatedCount: $updatedCount,
                unchangedCount: $unchangedCount,
                removedCount: $removedCount,
                warningCount: count($warnings),
                errorCount: 0,
                warnings: $warnings,
                errors: [],
                durationMs: $durationMs,
            );
        }

        /** @var SyncRun $syncRun */
        $syncRun = DB::transaction(function () use (
            $parsedArticles,
            $existingByLocaleSlug,
            $articleLookup,
            $quickTipOrderMap,
            $tracksData,
            $navigationData,
            $force,
            $prune,
            $trigger,
            $triggeredBy,
            $filesSeen,
            $startedAt,
            $startMicro,
            &$warnings,
            &$createdCount,
            &$updatedCount,
            &$unchangedCount,
            &$removedCount,
        ): SyncRun {
            $syncedPaths = [];
            $syncedArticlesBySlug = [];

            foreach ($parsedArticles as $parsed) {
                $syncedPaths[$parsed->sourcePath] = true;
                $compositeKey = "{$parsed->locale}:{$parsed->slug}";
                $existing = $existingByLocaleSlug[$compositeKey] ?? null;

                if ($existing !== null && ! $force && $existing->content_hash === $parsed->contentHash) {
                    $unchangedCount++;
                    if (! isset($syncedArticlesBySlug[$parsed->slug]) || $parsed->locale === 'bn') {
                        $syncedArticlesBySlug[$parsed->slug] = $existing;
                    }

                    continue;
                }

                $rendered = $this->renderer->execute(
                    markdownBody: $parsed->markdownBody,
                    articleLookup: $articleLookup,
                    sourcePath: $parsed->sourcePath,
                    locale: $parsed->locale,
                );

                foreach ($rendered->warnings as $renderWarning) {
                    $warnings[] = $renderWarning;
                }

                $attributes = [
                    'slug' => $parsed->slug,
                    'locale' => $parsed->locale,
                    'translation_key' => $parsed->translationKey,
                    'source_path' => $parsed->sourcePath,
                    'track' => $parsed->track,
                    'content_type' => $parsed->contentType,
                    'category' => $parsed->category,
                    'difficulty' => $parsed->difficulty,
                    'status' => $parsed->status,
                    'title_bn' => $parsed->titleBn,
                    'title_en' => $parsed->titleEn,
                    'summary_bn' => $parsed->summaryBn,
                    'framework_version' => $parsed->frameworkVersion,
                    'verified_at' => $parsed->verifiedAt,
                    'content_updated_at' => $parsed->updatedAt,
                    'read_time_min' => $parsed->readTimeMin,
                    'computed_read_time_min' => $rendered->computedReadTimeMin,
                    'prerequisites' => $parsed->prerequisites,
                    'frontmatter' => $parsed->frontmatter,
                    'markdown_body' => $parsed->markdownBody,
                    'html' => $rendered->html,
                    'toc' => $rendered->toc,
                    'headings_text' => $rendered->headingsText,
                    'plain_text' => $rendered->plainText,
                    'content_hash' => $parsed->contentHash,
                    'synced_at' => now(),
                ];

                if ($existing === null) {
                    $attributes['sort_order'] = $quickTipOrderMap[$parsed->slug] ?? 0;
                    $attributes['is_listed'] = true;
                    $article = Article::query()->create($attributes);
                    $createdCount++;
                } else {
                    $existing->fill($attributes);
                    $existing->save();
                    $article = $existing;
                    $updatedCount++;
                }

                $this->syncArticleSources($article, $parsed->sources);
                $this->syncArticleTags($article, $parsed->tags);

                if (! isset($syncedArticlesBySlug[$parsed->slug]) || $parsed->locale === 'bn') {
                    $syncedArticlesBySlug[$parsed->slug] = $article;
                }
            }

            // Handle removed files
            $staleArticles = Article::query()
                ->whereNotIn('source_path', array_keys($syncedPaths))
                ->get();

            foreach ($staleArticles as $stale) {
                $removedCount++;
                if ($prune) {
                    $this->searchIndex->removeArticle($stale->id);
                    $stale->delete();
                    $warnings[] = "Pruned removed source file: {$stale->source_path}";
                } else {
                    $stale->update([
                        'status' => ArticleStatus::Draft,
                        'is_listed' => false,
                    ]);
                    $warnings[] = "Removed source file '{$stale->source_path}'; marked draft and unlisted.";
                }
            }

            $this->syncCurriculum($tracksData, $navigationData, $syncedArticlesBySlug);
            $this->searchIndex->rebuildAll();

            $durationMs = (int) round((microtime(true) - $startMicro) * 1000);

            return SyncRun::query()->create([
                'trigger' => $trigger,
                'triggered_by' => $triggeredBy,
                'status' => SyncStatus::Success,
                'files_seen' => $filesSeen,
                'created_count' => $createdCount,
                'updated_count' => $updatedCount,
                'unchanged_count' => $unchangedCount,
                'removed_count' => $removedCount,
                'warning_count' => count($warnings),
                'error_count' => 0,
                'warnings' => $warnings,
                'errors' => [],
                'output' => $this->formatSummaryOutput($filesSeen, $createdCount, $updatedCount, $unchangedCount, $removedCount, count($warnings), 0),
                'started_at' => $startedAt,
                'finished_at' => now(),
                'duration_ms' => $durationMs,
            ]);
        });

        $this->cacheInvalidator->execute();

        return new SyncReport(
            status: SyncStatus::Success,
            filesSeen: $filesSeen,
            createdCount: $createdCount,
            updatedCount: $updatedCount,
            unchangedCount: $unchangedCount,
            removedCount: $removedCount,
            warningCount: count($warnings),
            errorCount: 0,
            warnings: $warnings,
            errors: [],
            durationMs: $syncRun->duration_ms,
            syncRunId: $syncRun->id,
        );
    }

    /**
     * @param  list<array{label: string, url: string, kind: ?string}>  $sources
     */
    private function syncArticleSources(Article $article, array $sources): void
    {
        $article->sources()->delete();

        foreach ($sources as $index => $source) {
            ArticleSource::query()->create([
                'article_id' => $article->id,
                'label' => $source['label'],
                'url' => $source['url'],
                'kind' => $source['kind'],
                'sort_order' => $index + 1,
            ]);
        }
    }

    /**
     * @param  list<string>  $tagNames
     */
    private function syncArticleTags(Article $article, array $tagNames): void
    {
        $tagIds = [];
        foreach (array_unique($tagNames) as $name) {
            $tag = Tag::query()->firstOrCreate(
                ['slug' => $name],
                ['name' => $name],
            );
            $tagIds[] = $tag->id;
        }

        $article->tags()->sync($tagIds);
    }

    /**
     * @param  array<string, mixed>  $tracksData
     * @param  array<string, mixed>  $navigationData
     * @param  array<string, Article>  $articlesBySlug
     */
    private function syncCurriculum(array $tracksData, array $navigationData, array $articlesBySlug): void
    {
        $trackDescriptions = [];
        $trackDescriptionsEn = [];
        foreach ($tracksData['tracks'] ?? [] as $trackMeta) {
            $slug = (string) ($trackMeta['slug'] ?? '');
            if ($slug !== '') {
                $trackDescriptions[$slug] = $trackMeta['description_bn'] ?? null;
                $trackDescriptionsEn[$slug] = $trackMeta['description_en'] ?? null;
            }
        }

        foreach ($navigationData['tracks'] ?? [] as $trackEntry) {
            $trackSlug = (string) $trackEntry['slug'];
            $trackModel = Track::query()->firstOrNew(['slug' => $trackSlug]);
            $isNewTrack = ! $trackModel->exists;

            $trackModel->fill([
                'title_en' => (string) $trackEntry['title_en'],
                'title_bn' => (string) $trackEntry['title_bn'],
                'description_bn' => $trackDescriptions[$trackSlug] ?? $trackModel->description_bn,
                'description_en' => $trackDescriptionsEn[$trackSlug] ?? $trackModel->description_en,
                'sort_order' => $isNewTrack ? (int) ($trackEntry['order'] ?? 0) : $trackModel->sort_order,
                'is_visible' => $isNewTrack ? true : $trackModel->is_visible,
            ]);
            $trackModel->save();

            $activeModuleKeys = [];

            foreach ($trackEntry['modules'] ?? [] as $moduleEntry) {
                $moduleKey = (string) $moduleEntry['module_id'];
                $activeModuleKeys[] = $moduleKey;

                $moduleModel = Module::query()->firstOrNew([
                    'track_id' => $trackModel->id,
                    'module_key' => $moduleKey,
                ]);
                $isNewModule = ! $moduleModel->exists;

                $moduleModel->fill([
                    'slug' => (string) $moduleEntry['slug'],
                    'title_en' => (string) $moduleEntry['title_en'],
                    'title_bn' => (string) $moduleEntry['title_bn'],
                    'sort_order' => $isNewModule ? (int) ($moduleEntry['order'] ?? 0) : $moduleModel->sort_order,
                ]);
                $moduleModel->save();

                $flattenedLessons = [];
                foreach ($moduleEntry['lessons'] ?? [] as $lessonEntry) {
                    $flattenedLessons[] = [
                        'lesson' => $lessonEntry,
                        'group_key' => null,
                        'group_title_bn' => null,
                        'sort_order' => (int) ($lessonEntry['order'] ?? 0),
                    ];
                }

                $runningOrder = count($flattenedLessons);
                foreach ($moduleEntry['groups'] ?? [] as $groupEntry) {
                    foreach ($groupEntry['lessons'] ?? [] as $lessonEntry) {
                        $runningOrder++;
                        $flattenedLessons[] = [
                            'lesson' => $lessonEntry,
                            'group_key' => (string) $groupEntry['group_id'],
                            'group_title_bn' => (string) $groupEntry['title_bn'],
                            'sort_order' => $runningOrder,
                        ];
                    }
                }

                $activeLessonKeys = [];

                foreach ($flattenedLessons as $item) {
                    $lessonEntry = $item['lesson'];
                    $lessonKey = (string) ($lessonEntry['id'] ?? $lessonEntry['slug']);
                    $lessonSlug = (string) ($lessonEntry['slug'] ?? $lessonKey);
                    $activeLessonKeys[] = $lessonKey;

                    $article = $articlesBySlug[$lessonSlug] ?? null;
                    $contentType = ContentType::tryFrom((string) ($lessonEntry['content_type'] ?? 'guide')) ?? ContentType::Guide;

                    $lessonModel = Lesson::query()->firstOrNew([
                        'module_id' => $moduleModel->id,
                        'lesson_key' => $lessonKey,
                    ]);
                    $isNewLesson = ! $lessonModel->exists;

                    $lessonModel->fill([
                        'group_key' => $item['group_key'],
                        'group_title_bn' => $item['group_title_bn'],
                        'article_id' => $article?->id,
                        'title_en' => (string) $lessonEntry['title_en'],
                        'title_bn' => (string) $lessonEntry['title_bn'],
                        'content_type' => $contentType,
                        'kind' => isset($lessonEntry['kind']) ? (string) $lessonEntry['kind'] : null,
                        'curriculum_status' => (string) ($lessonEntry['status'] ?? 'planned'),
                        'sort_order' => $isNewLesson ? $item['sort_order'] : $lessonModel->sort_order,
                    ]);
                    $lessonModel->save();
                }

                $moduleModel->lessons()
                    ->whereNotIn('lesson_key', $activeLessonKeys)
                    ->delete();
            }

            $trackModel->modules()
                ->whereNotIn('module_key', $activeModuleKeys)
                ->delete();
        }
    }

    /**
     * @param  list<string>  $warnings
     * @param  list<string>  $errors
     */
    private function recordFailedRun(
        string $trigger,
        ?int $triggeredBy,
        int $filesSeen,
        array $warnings,
        array $errors,
        DateTimeInterface $startedAt,
        float $startMicro,
        bool $dryRun,
    ): SyncReport {
        $durationMs = (int) round((microtime(true) - $startMicro) * 1000);
        $syncRunId = null;

        if (! $dryRun) {
            $syncRun = SyncRun::query()->create([
                'trigger' => $trigger,
                'triggered_by' => $triggeredBy,
                'status' => SyncStatus::Failed,
                'files_seen' => $filesSeen,
                'created_count' => 0,
                'updated_count' => 0,
                'unchanged_count' => 0,
                'removed_count' => 0,
                'warning_count' => count($warnings),
                'error_count' => count($errors),
                'warnings' => $warnings,
                'errors' => $errors,
                'output' => $this->formatSummaryOutput($filesSeen, 0, 0, 0, 0, count($warnings), count($errors)),
                'started_at' => $startedAt,
                'finished_at' => now(),
                'duration_ms' => $durationMs,
            ]);
            $syncRunId = $syncRun->id;
        }

        return new SyncReport(
            status: SyncStatus::Failed,
            filesSeen: $filesSeen,
            createdCount: 0,
            updatedCount: 0,
            unchangedCount: 0,
            removedCount: 0,
            warningCount: count($warnings),
            errorCount: count($errors),
            warnings: $warnings,
            errors: $errors,
            durationMs: $durationMs,
            syncRunId: $syncRunId,
        );
    }

    private function formatSummaryOutput(
        int $seen,
        int $created,
        int $updated,
        int $unchanged,
        int $removed,
        int $warnings,
        int $errors,
    ): string {
        return sprintf(
            'seen=%d created=%d updated=%d unchanged=%d removed=%d warnings=%d errors=%d',
            $seen,
            $created,
            $updated,
            $unchanged,
            $removed,
            $warnings,
            $errors,
        );
    }
}
