<?php

declare(strict_types=1);

namespace App\Data;

use App\Enums\ArticleStatus;
use App\Enums\ContentType;
use App\Enums\Difficulty;
use App\Enums\Track;

final readonly class ParsedArticle
{
    /**
     * @param  list<string>  $tags
     * @param  list<string>  $prerequisites
     * @param  list<array{label: string, url: string, kind: ?string}>  $sources
     * @param  array<string, mixed>  $frontmatter
     * @param  list<string>  $unknownKeys
     */
    public function __construct(
        public string $id,
        public string $slug,
        public string $locale,
        public string $translationKey,
        public string $sourcePath,
        public string $folderType,
        public string $filenameSlug,
        public Track $track,
        public ContentType $contentType,
        public string $category,
        public Difficulty $difficulty,
        public ArticleStatus $status,
        public string $titleBn,
        public string $titleEn,
        public string $summaryBn,
        public string $frameworkVersion,
        public string $verifiedAt,
        public string $updatedAt,
        public int $readTimeMin,
        public array $tags,
        public array $prerequisites,
        public array $sources,
        public array $frontmatter,
        public string $markdownBody,
        public string $contentHash,
        public array $unknownKeys = [],
    ) {}
}
