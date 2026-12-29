<?php

declare(strict_types=1);

namespace App\Services\Kb;

use App\Data\ParsedArticle;
use App\Enums\ArticleStatus;
use App\Enums\ContentType;
use App\Enums\Difficulty;
use App\Enums\Track;

class FrontmatterValidator
{
    private const REQUIRED_KEYS = [
        'id',
        'slug',
        'title_bn',
        'title_en',
        'summary_bn',
        'content_type',
        'track',
        'category',
        'tags',
        'difficulty',
        'framework_version',
        'verified_at',
        'read_time_min',
        'prerequisites',
        'updated_at',
        'status',
        'sources',
    ];

    private const OPTIONAL_KEYS = [
        'locale',
        'translation_key',
        'summary_en',
        'module',
        'keywords_bn',
        'keywords_en',
        'next',
        'related',
        'laravel_equivalent',
        'verified_versions',
        'published_at',
        'verification',
        'reference_url',
        'seo',
    ];

    private const ALLOWED_SOURCE_KINDS = [
        'official-docs',
        'github',
        'registry',
        'release-notes',
        'reference-site',
        'community',
        'benchmark',
    ];

    /**
     * @param  array{
     *     frontmatter: array<string, mixed>,
     *     body: string,
     *     hash: string,
     *     locale?: string,
     *     folderType: string,
     *     filenameSlug: string,
     *     sourcePath: string
     * }  $raw
     * @return array{article: ?ParsedArticle, errors: list<string>, warnings: list<string>}
     */
    public function validateFile(array $raw, bool $strict = false): array
    {
        $fm = $raw['frontmatter'];
        $path = $raw['sourcePath'];
        $body = $raw['body'];
        $errors = [];
        $warnings = [];

        foreach (self::REQUIRED_KEYS as $key) {
            if (! array_key_exists($key, $fm)) {
                $errors[] = "{$path}: Missing required frontmatter key '{$key}'.";
            }
        }

        $knownKeys = array_merge(self::REQUIRED_KEYS, self::OPTIONAL_KEYS);
        $unknownKeys = [];
        foreach (array_keys($fm) as $key) {
            $keyStr = (string) $key;
            if (! in_array($keyStr, $knownKeys, true)) {
                $unknownKeys[] = $keyStr;
                $warnings[] = "{$path}: Unknown frontmatter key '{$keyStr}'.";
            }
        }

        $id = $this->requireNonEmptyString($fm, 'id', $path, $errors);
        $slug = $this->requireNonEmptyString($fm, 'slug', $path, $errors);
        $pathLocale = ($raw['locale'] ?? 'bn') === 'en' ? 'en' : 'bn';
        $locale = $pathLocale;
        if (array_key_exists('locale', $fm)) {
            if (! is_string($fm['locale']) || ! in_array($fm['locale'], ['bn', 'en'], true)) {
                $errors[] = "{$path}: 'locale' must be 'bn' or 'en'.";
            } elseif ($fm['locale'] !== $pathLocale) {
                $errors[] = "{$path}: Frontmatter locale '{$fm['locale']}' does not match directory locale '{$pathLocale}'.";
            } else {
                $locale = $fm['locale'];
            }
        }
        $translationKey = (is_string($fm['translation_key'] ?? null) && trim($fm['translation_key']) !== '')
            ? trim($fm['translation_key'])
            : (string) $slug;
        $titleBn = $this->requireNonEmptyString($fm, 'title_bn', $path, $errors);
        $titleEn = $this->requireNonEmptyString($fm, 'title_en', $path, $errors);
        $summaryBn = $this->requireNonEmptyString($fm, 'summary_bn', $path, $errors);
        $category = $this->requireNonEmptyString($fm, 'category', $path, $errors);
        $frameworkVersion = $this->requireNonEmptyString($fm, 'framework_version', $path, $errors);

        if ($slug !== null && preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/', $slug) !== 1) {
            $errors[] = "{$path}: Invalid slug format '{$slug}'.";
        }

        if ($slug !== null && $raw['filenameSlug'] !== $slug) {
            $errors[] = "{$path}: Filename slug '{$raw['filenameSlug']}' does not match frontmatter slug '{$slug}'.";
        }

        $track = null;
        if (isset($fm['track']) && is_string($fm['track'])) {
            $track = Track::tryFrom($fm['track']);
            if ($track === null) {
                $errors[] = "{$path}: Invalid track '{$fm['track']}'.";
            }
        } elseif (array_key_exists('track', $fm)) {
            $errors[] = "{$path}: 'track' must be a string.";
        }

        $contentType = null;
        if (isset($fm['content_type']) && is_string($fm['content_type'])) {
            $contentType = ContentType::tryFrom($fm['content_type']);
            if ($contentType === null) {
                $errors[] = "{$path}: Invalid content_type '{$fm['content_type']}'.";
            } elseif ($raw['folderType'] !== $contentType->value) {
                $errors[] = "{$path}: Folder '{$raw['folderType']}' does not match content_type '{$contentType->value}'.";
            }
        } elseif (array_key_exists('content_type', $fm)) {
            $errors[] = "{$path}: 'content_type' must be a string.";
        }

        if ($contentType === ContentType::QuickTip && $slug !== null && ! str_starts_with($slug, 'tip-')) {
            $errors[] = "{$path}: Quick tip slug '{$slug}' must start with 'tip-'.";
        }

        $difficulty = null;
        if (isset($fm['difficulty']) && is_string($fm['difficulty'])) {
            $difficulty = Difficulty::tryFrom($fm['difficulty']);
            if ($difficulty === null) {
                $errors[] = "{$path}: Invalid difficulty '{$fm['difficulty']}'.";
            }
        } elseif (array_key_exists('difficulty', $fm)) {
            $errors[] = "{$path}: 'difficulty' must be a string.";
        }

        $status = null;
        if (isset($fm['status']) && is_string($fm['status'])) {
            $status = ArticleStatus::tryFrom($fm['status']);
            if ($status === null) {
                $errors[] = "{$path}: Invalid status '{$fm['status']}'.";
            }
        } elseif (array_key_exists('status', $fm)) {
            $errors[] = "{$path}: 'status' must be a string.";
        }

        $verifiedAt = $this->validateDate($fm['verified_at'] ?? null, 'verified_at', $path, $errors);
        $updatedAt = $this->validateDate($fm['updated_at'] ?? null, 'updated_at', $path, $errors);

        $readTimeMin = null;
        if (isset($fm['read_time_min']) && is_int($fm['read_time_min']) && $fm['read_time_min'] > 0) {
            $readTimeMin = $fm['read_time_min'];
        } elseif (array_key_exists('read_time_min', $fm)) {
            $errors[] = "{$path}: 'read_time_min' must be a positive integer.";
        }

        $tags = [];
        if (isset($fm['tags']) && is_array($fm['tags'])) {
            foreach ($fm['tags'] as $tag) {
                if (! is_string($tag) || preg_match('/^[a-z0-9][a-z0-9+.-]*$/', $tag) !== 1) {
                    $errors[] = "{$path}: Invalid tag value '".(is_scalar($tag) ? (string) $tag : gettype($tag))."'.";
                } else {
                    $tags[] = $tag;
                }
            }
        } elseif (array_key_exists('tags', $fm)) {
            $errors[] = "{$path}: 'tags' must be an array.";
        }

        $prerequisites = [];
        if (isset($fm['prerequisites']) && is_array($fm['prerequisites'])) {
            foreach ($fm['prerequisites'] as $prereq) {
                if (! is_string($prereq) || trim($prereq) === '') {
                    $errors[] = "{$path}: Invalid prerequisite value.";
                } else {
                    $prerequisites[] = $prereq;
                }
            }
        } elseif (array_key_exists('prerequisites', $fm)) {
            $errors[] = "{$path}: 'prerequisites' must be an array.";
        }

        $sources = [];
        if (isset($fm['sources']) && is_array($fm['sources']) && count($fm['sources']) > 0) {
            foreach ($fm['sources'] as $source) {
                if (! is_array($source)) {
                    $errors[] = "{$path}: Each source must be an object.";

                    continue;
                }
                $label = isset($source['label']) && is_string($source['label']) ? trim($source['label']) : '';
                $url = isset($source['url']) && is_string($source['url']) ? trim($source['url']) : '';
                $kind = isset($source['kind']) && is_string($source['kind']) ? trim($source['kind']) : null;

                if ($label === '' || $url === '' || filter_var($url, FILTER_VALIDATE_URL) === false) {
                    $errors[] = "{$path}: Source must have valid 'label' and 'url'.";

                    continue;
                }

                if ($kind !== null && ! in_array($kind, self::ALLOWED_SOURCE_KINDS, true)) {
                    $errors[] = "{$path}: Invalid source kind '{$kind}'.";

                    continue;
                }

                $sources[] = [
                    'label' => $label,
                    'url' => $url,
                    'kind' => $kind,
                ];
            }
        } elseif (array_key_exists('sources', $fm)) {
            $errors[] = "{$path}: 'sources' must be a non-empty array.";
        }

        if (! $this->hasBalancedCodeFences($body)) {
            $errors[] = "{$path}: Unbalanced fenced code block in Markdown body.";
        }

        if ($strict) {
            $prose = $this->stripCodeFromMarkdown($body);
            if ($locale === 'bn' && preg_match('/[\x{2013}\x{2014}]/u', $prose) === 1) {
                $errors[] = "{$path}: Found em-dash or en-dash in Bangla prose (--strict mode).";
            }
        }

        if ($errors !== []) {
            return [
                'article' => null,
                'errors' => $errors,
                'warnings' => $warnings,
            ];
        }

        /** @var Track $track */
        /** @var ContentType $contentType */
        /** @var Difficulty $difficulty */
        /** @var ArticleStatus $status */
        $article = new ParsedArticle(
            id: (string) $id,
            slug: (string) $slug,
            locale: $locale,
            translationKey: $translationKey,
            sourcePath: $path,
            folderType: $raw['folderType'],
            filenameSlug: $raw['filenameSlug'],
            track: $track,
            contentType: $contentType,
            category: (string) $category,
            difficulty: $difficulty,
            status: $status,
            titleBn: (string) $titleBn,
            titleEn: (string) $titleEn,
            summaryBn: (string) $summaryBn,
            frameworkVersion: (string) $frameworkVersion,
            verifiedAt: (string) $verifiedAt,
            updatedAt: (string) $updatedAt,
            readTimeMin: (int) $readTimeMin,
            tags: $tags,
            prerequisites: $prerequisites,
            sources: $sources,
            frontmatter: $fm,
            markdownBody: $body,
            contentHash: $raw['hash'],
            unknownKeys: $unknownKeys,
        );

        return [
            'article' => $article,
            'errors' => [],
            'warnings' => $warnings,
        ];
    }

    /**
     * Cross-file and navigation.json consistency validation.
     *
     * @param  list<ParsedArticle>  $articles
     * @param  array<string, mixed>  $navigation
     * @return array{errors: list<string>, warnings: list<string>}
     */
    public function validateBatch(array $articles, array $navigation): array
    {
        $errors = [];
        $warnings = [];

        $localeSlugs = [];
        $slugs = [];
        foreach ($articles as $article) {
            $compositeKey = "{$article->locale}:{$article->slug}";
            if (isset($localeSlugs[$compositeKey])) {
                $errors[] = "Duplicate slug '{$article->slug}' for locale '{$article->locale}' in {$article->sourcePath} and {$localeSlugs[$compositeKey]->sourcePath}.";
            }
            $localeSlugs[$compositeKey] = $article;
            if (! isset($slugs[$article->slug]) || $article->locale === 'bn') {
                $slugs[$article->slug] = $article;
            }
        }

        $navLessonIds = [];
        $navVerifiedSlugs = [];

        foreach ($navigation['tracks'] ?? [] as $trackData) {
            foreach ($trackData['modules'] ?? [] as $moduleData) {
                $lessons = $moduleData['lessons'] ?? [];
                foreach ($moduleData['groups'] ?? [] as $groupData) {
                    foreach ($groupData['lessons'] ?? [] as $groupLesson) {
                        $lessons[] = $groupLesson;
                    }
                }

                foreach ($lessons as $lesson) {
                    $lessonSlug = (string) ($lesson['slug'] ?? $lesson['id'] ?? '');
                    if ($lessonSlug === '') {
                        continue;
                    }
                    $navLessonIds[$lessonSlug] = true;

                    if (($lesson['status'] ?? 'planned') === 'verified') {
                        $navVerifiedSlugs[$lessonSlug] = true;
                        if (! isset($slugs[$lessonSlug])) {
                            $errors[] = "navigation.json verified lesson '{$lessonSlug}' has no Markdown file.";
                        }
                    }
                }
            }
        }

        foreach ($articles as $article) {
            if (! isset($navLessonIds[$article->slug])) {
                $errors[] = "{$article->sourcePath}: Slug '{$article->slug}' is missing from navigation.json.";
            }

            foreach ($article->prerequisites as $prereq) {
                if (! isset($slugs[$prereq]) && ! isset($navLessonIds[$prereq])) {
                    $errors[] = "{$article->sourcePath}: Unknown prerequisite '{$prereq}'.";
                }
            }

            $prose = $this->stripCodeFromMarkdown($article->markdownBody);
            if (preg_match_all('/\(\/(?:content|bn|en)\/[^\/]+\/([a-z0-9-]+)\.md(?:#[^)]*)?\)/', $prose, $linkMatches)) {
                foreach ($linkMatches[1] as $targetSlug) {
                    if (! isset($slugs[$targetSlug]) && ! isset($navLessonIds[$targetSlug])) {
                        $errors[] = "{$article->sourcePath}: Unknown internal link target '{$targetSlug}'.";
                    }
                }
            }
        }

        return [
            'errors' => $errors,
            'warnings' => $warnings,
        ];
    }

    /**
     * @param  array<string, mixed>  $fm
     * @param  list<string>  $errors
     */
    private function requireNonEmptyString(array $fm, string $key, string $path, array &$errors): ?string
    {
        if (! array_key_exists($key, $fm)) {
            return null;
        }

        $value = $fm[$key];
        if (! is_string($value) || trim($value) === '') {
            $errors[] = "{$path}: '{$key}' must be a non-empty string.";

            return null;
        }

        return trim($value);
    }

    /**
     * @param  list<string>  $errors
     */
    private function validateDate(mixed $value, string $key, string $path, array &$errors): ?string
    {
        if ($value === null) {
            return null;
        }

        if (! is_string($value) || preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) !== 1) {
            $errors[] = "{$path}: '{$key}' must be formatted as YYYY-MM-DD.";

            return null;
        }

        return $value;
    }

    private function hasBalancedCodeFences(string $markdown): bool
    {
        $lines = explode("\n", $markdown);
        $openChar = null;
        $openLen = 0;

        foreach ($lines as $line) {
            if ($openChar === null) {
                if (preg_match('/^ {0,3}(`{3,}|~{3,})/', $line, $m) === 1) {
                    $openChar = $m[1][0];
                    $openLen = strlen($m[1]);
                }
            } elseif (preg_match('/^ {0,3}('.preg_quote($openChar, '/').'{'.$openLen.',})\s*$/', $line) === 1) {
                $openChar = null;
                $openLen = 0;
            }
        }

        return $openChar === null;
    }

    private function stripCodeFromMarkdown(string $markdown): string
    {
        $noFence = preg_replace('/^ {0,3}(`{3,}|~{3,}).*?^ {0,3}\1\s*$/ms', '', $markdown) ?? $markdown;

        return preg_replace('/`[^`\n]+`/', '', $noFence) ?? $noFence;
    }
}
