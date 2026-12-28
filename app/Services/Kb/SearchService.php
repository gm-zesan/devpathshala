<?php

declare(strict_types=1);

namespace App\Services\Kb;

use App\Enums\ContentType;
use App\Enums\Difficulty;
use App\Enums\Track;
use App\Models\Article;
use Illuminate\Support\Facades\DB;
use Normalizer;
use stdClass;

class SearchService
{
    /**
     * @param  array{q?: ?string, track?: ?string, content_type?: ?string, difficulty?: ?string}  $filters
     * @return list<array<string, mixed>>
     */
    public function search(array $filters, int $limit = 30): array
    {
        $rawQuery = trim((string) ($filters['q'] ?? ''));
        $track = $filters['track'] ?? null;
        $contentType = $filters['content_type'] ?? null;
        $difficulty = $filters['difficulty'] ?? null;

        if ($rawQuery === '') {
            if ($track === null && $contentType === null && $difficulty === null) {
                return [];
            }

            return $this->filterOnly($track, $contentType, $difficulty, $limit);
        }

        $ftsQuery = $this->buildFtsQuery($rawQuery);
        if ($ftsQuery === '') {
            return [];
        }

        $where = ['article_search MATCH ?'];
        $bindings = [$ftsQuery];

        if ($track !== null && $track !== '') {
            $where[] = 'a.track = ?';
            $bindings[] = $track;
        }
        if ($contentType !== null && $contentType !== '') {
            $where[] = 'a.content_type = ?';
            $bindings[] = $contentType;
        }
        if ($difficulty !== null && $difficulty !== '') {
            $where[] = 'a.difficulty = ?';
            $bindings[] = $difficulty;
        }

        $bindings[] = $limit;
        $whereSql = implode(' AND ', $where);

        /** @var list<stdClass> $rows */
        $rows = DB::select(
            "SELECT
                a.id,
                a.slug,
                a.track,
                a.content_type,
                a.category,
                a.difficulty,
                a.title_bn,
                a.title_en,
                a.summary_bn,
                a.framework_version,
                a.read_time_min,
                bm25(article_search, 0, 10, 8, 5, 4, 3, 1) AS rank_score,
                snippet(article_search, 6, '[[H]]', '[[/H]]', '...', 20) AS snippet_raw
            FROM article_search
            INNER JOIN articles AS a ON a.id = article_search.rowid
            WHERE {$whereSql}
              AND a.is_listed = 1
              AND COALESCE(a.admin_status_override, a.status) IN ('verified', 'published')
            ORDER BY rank_score ASC
            LIMIT ?",
            $bindings,
        );

        return array_map(fn (stdClass $row): array => $this->formatRow($row), $rows);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function suggestions(string $query, int $limit = 8): array
    {
        return $this->search(['q' => $query], $limit);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function filterOnly(?string $track, ?string $contentType, ?string $difficulty, int $limit): array
    {
        $query = Article::query()
            ->public()
            ->listed()
            ->orderByDesc('verified_at')
            ->orderBy('id')
            ->limit($limit);

        if ($track !== null && $track !== '') {
            $query->where('track', $track);
        }
        if ($contentType !== null && $contentType !== '') {
            $query->where('content_type', $contentType);
        }
        if ($difficulty !== null && $difficulty !== '') {
            $query->where('difficulty', $difficulty);
        }

        return array_values($query->get([
            'id', 'slug', 'track', 'content_type', 'category', 'difficulty',
            'title_bn', 'title_en', 'summary_bn', 'framework_version', 'read_time_min',
        ])->map(fn (Article $article): array => [
            'slug' => $article->slug,
            'track' => $article->track->value,
            'track_bn' => $article->track->labelBn(),
            'content_type' => $article->content_type->value,
            'content_type_bn' => $article->content_type->labelBn(),
            'category' => $article->category,
            'difficulty' => $article->difficulty->value,
            'difficulty_bn' => $article->difficulty->labelBn(),
            'title_bn' => $article->title_bn,
            'title_en' => $article->title_en,
            'summary_bn' => $article->summary_bn,
            'snippet' => $article->summary_bn,
            'framework_version' => $article->framework_version,
            'read_time_min' => $article->read_time_min,
            'url' => $article->publicUrl(),
        ])->all());
    }

    private function buildFtsQuery(string $input): string
    {
        $normalized = $this->nfc($input);
        $cleaned = preg_replace('/["*()^:+<>~{}\[\]\\\\-]+/u', ' ', $normalized) ?? '';
        $tokens = preg_split('/\s+/u', trim($cleaned), -1, PREG_SPLIT_NO_EMPTY);
        if (! is_array($tokens) || $tokens === []) {
            return '';
        }

        $safeTokens = [];
        foreach ($tokens as $token) {
            $upper = strtoupper($token);
            if (in_array($upper, ['AND', 'OR', 'NOT', 'NEAR'], true)) {
                continue;
            }
            $stripped = preg_replace('/[^\p{L}\p{N}\p{M}_]/u', '', $token) ?? '';
            if ($stripped !== '') {
                $safeTokens[] = $stripped.'*';
            }
        }

        return implode(' ', array_slice($safeTokens, 0, 10));
    }

    /**
     * @return array<string, mixed>
     */
    private function formatRow(stdClass $row): array
    {
        $url = $row->content_type === 'quick-tip'
            ? "/tips/{$row->slug}"
            : "/{$row->track}/{$row->slug}";

        $rawSnippet = is_string($row->snippet_raw ?? null) ? $row->snippet_raw : '';
        $safeSnippet = htmlspecialchars($rawSnippet, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $safeSnippet = str_replace(['[[H]]', '[[/H]]'], ['<mark>', '</mark>'], $safeSnippet);

        $trackEnum = Track::tryFrom((string) $row->track);
        $typeEnum = ContentType::tryFrom((string) $row->content_type);
        $diffEnum = Difficulty::tryFrom((string) $row->difficulty);

        return [
            'slug' => (string) $row->slug,
            'track' => (string) $row->track,
            'track_bn' => $trackEnum?->labelBn() ?? (string) $row->track,
            'content_type' => (string) $row->content_type,
            'content_type_bn' => $typeEnum?->labelBn() ?? (string) $row->content_type,
            'category' => (string) $row->category,
            'difficulty' => (string) $row->difficulty,
            'difficulty_bn' => $diffEnum?->labelBn() ?? (string) $row->difficulty,
            'title_bn' => (string) $row->title_bn,
            'title_en' => (string) $row->title_en,
            'summary_bn' => (string) $row->summary_bn,
            'snippet' => $safeSnippet !== '' ? $safeSnippet : htmlspecialchars((string) $row->summary_bn, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'),
            'framework_version' => $row->framework_version,
            'read_time_min' => (int) $row->read_time_min,
            'url' => $url,
        ];
    }

    private function nfc(string $text): string
    {
        if (class_exists(Normalizer::class)) {
            $normalized = Normalizer::normalize($text, Normalizer::FORM_C);
            if (is_string($normalized)) {
                return $normalized;
            }
        }

        return $text;
    }
}
