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
     * @var array<string, string>
     */
    private const BANGLA_TERM_MAP = [
        'কিউ' => 'queue',
        'রাউট' => 'route',
        'মিডলওয়্যার' => 'middleware',
        'মিডলওয়্যার' => 'middleware',
        'ভ্যালিডেশন' => 'validation',
        'ক্যাশ' => 'cache',
        'মাইগ্রেশন' => 'migration',
    ];

    /**
     * @param  array{q?: ?string, track?: ?string, content_type?: ?string, difficulty?: ?string, locale?: ?string}  $filters
     * @return list<array<string, mixed>>
     */
    public function search(array $filters, int $limit = 30): array
    {
        $rawQuery = trim((string) ($filters['q'] ?? ''));
        $track = $filters['track'] ?? null;
        $contentType = $filters['content_type'] ?? null;
        $difficulty = $filters['difficulty'] ?? null;
        $locale = ($filters['locale'] ?? 'bn') === 'en' ? 'en' : 'bn';

        if ($rawQuery === '') {
            if ($track === null && $contentType === null && $difficulty === null) {
                return [];
            }

            return $this->filterOnly($track, $contentType, $difficulty, $locale, $limit);
        }

        $normalized = $this->nfc($rawQuery);
        $mappedTerms = $this->mappedEnglishTerms($normalized);

        if (DB::getDriverName() !== 'sqlite') {
            return $this->searchRelational($rawQuery, $mappedTerms, $track, $contentType, $difficulty, $locale, $limit);
        }

        $ftsQuery = $this->buildFtsQuery($rawQuery, $mappedTerms);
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

        $like = $this->escapeLike($normalized);
        $titleChecks = ['a.title_bn LIKE ?', 'a.title_en LIKE ?', 'a.slug LIKE ?'];
        $titleBindings = [$like, $like, $like];
        foreach ($mappedTerms as $term) {
            $mLike = $this->escapeLike($term);
            $titleChecks[] = 'a.title_bn LIKE ?';
            $titleChecks[] = 'a.title_en LIKE ?';
            $titleChecks[] = 'a.slug LIKE ?';
            $titleBindings[] = $mLike;
            $titleBindings[] = $mLike;
            $titleBindings[] = $mLike;
        }

        $bindings[] = $locale;
        foreach ($titleBindings as $tb) {
            $bindings[] = $tb;
        }
        $bindings[] = $limit * 2;
        $whereSql = implode(' AND ', $where);
        $titleSql = implode(' OR ', $titleChecks);

        /** @var list<stdClass> $rows */
        $rows = DB::select(
            "SELECT
                a.id,
                a.slug,
                a.locale,
                a.translation_key,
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
            ORDER BY (CASE WHEN a.locale = ? THEN 0 ELSE 1 END) ASC,
                     (CASE WHEN {$titleSql} THEN 0 ELSE 1 END) ASC,
                     rank_score ASC
            LIMIT ?",
            $bindings,
        );

        $seenKeys = [];
        $results = [];
        foreach ($rows as $row) {
            $dedupeKey = (string) ($row->translation_key ?: $row->slug);
            if (isset($seenKeys[$dedupeKey])) {
                continue;
            }
            $seenKeys[$dedupeKey] = true;
            $results[] = $this->formatRow($row, $locale);
            if (count($results) >= $limit) {
                break;
            }
        }

        return $results;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function suggestions(string $query, string $locale = 'bn', int $limit = 8): array
    {
        return $this->search(['q' => $query, 'locale' => $locale], $limit);
    }

    /**
     * @param  list<string>  $mappedTerms
     * @return list<array<string, mixed>>
     */
    private function searchRelational(
        string $rawQuery,
        array $mappedTerms,
        ?string $track,
        ?string $contentType,
        ?string $difficulty,
        string $locale,
        int $limit,
    ): array {
        $normalized = $this->nfc($rawQuery);
        $like = $this->escapeLike($normalized);

        $orClauses = [
            's.title_bn LIKE ?',
            's.title_en LIKE ?',
            's.slug LIKE ?',
            's.summary_bn LIKE ?',
            's.headings_text LIKE ?',
            's.tags LIKE ?',
            's.plain_text LIKE ?',
        ];
        $bindings = [$like, $like, $like, $like, $like, $like, $like];

        $titleChecks = ['s.title_bn LIKE ?', 's.title_en LIKE ?', 's.slug LIKE ?'];
        $titleBindings = [$like, $like, $like];
        $headingChecks = ['s.headings_text LIKE ?', 's.tags LIKE ?'];
        $headingBindings = [$like, $like];

        foreach ($mappedTerms as $term) {
            $mLike = $this->escapeLike($term);
            $orClauses[] = 's.title_bn LIKE ?';
            $orClauses[] = 's.title_en LIKE ?';
            $orClauses[] = 's.slug LIKE ?';
            $orClauses[] = 's.summary_bn LIKE ?';
            $orClauses[] = 's.headings_text LIKE ?';
            $orClauses[] = 's.tags LIKE ?';
            array_push($bindings, $mLike, $mLike, $mLike, $mLike, $mLike, $mLike);

            $titleChecks[] = 's.title_bn LIKE ?';
            $titleChecks[] = 's.title_en LIKE ?';
            $titleChecks[] = 's.slug LIKE ?';
            array_push($titleBindings, $mLike, $mLike, $mLike);

            $headingChecks[] = 's.headings_text LIKE ?';
            $headingChecks[] = 's.tags LIKE ?';
            array_push($headingBindings, $mLike, $mLike);
        }

        $where = ['('.implode(' OR ', $orClauses).')'];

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

        $bindings[] = $locale;
        array_push($bindings, ...$titleBindings, ...$headingBindings);
        $bindings[] = $limit * 2;
        $whereSql = implode(' AND ', $where);
        $titleSql = implode(' OR ', $titleChecks);
        $headingSql = implode(' OR ', $headingChecks);

        /** @var list<stdClass> $rows */
        $rows = DB::select(
            "SELECT
                a.id,
                a.slug,
                a.locale,
                a.translation_key,
                a.track,
                a.content_type,
                a.category,
                a.difficulty,
                a.title_bn,
                a.title_en,
                a.summary_bn,
                a.framework_version,
                a.read_time_min,
                a.summary_bn AS snippet_raw
            FROM article_search AS s
            INNER JOIN articles AS a ON a.id = s.rowid
            WHERE {$whereSql}
              AND a.is_listed = 1
              AND COALESCE(a.admin_status_override, a.status) IN ('verified', 'published')
            ORDER BY (CASE WHEN a.locale = ? THEN 0 ELSE 1 END) ASC,
                     (CASE WHEN {$titleSql} THEN 0 WHEN {$headingSql} THEN 1 ELSE 2 END) ASC,
                     a.id ASC
            LIMIT ?",
            $bindings,
        );

        $seenKeys = [];
        $results = [];
        foreach ($rows as $row) {
            $dedupeKey = (string) ($row->translation_key ?: $row->slug);
            if (isset($seenKeys[$dedupeKey])) {
                continue;
            }
            $seenKeys[$dedupeKey] = true;
            $results[] = $this->formatRow($row, $locale);
            if (count($results) >= $limit) {
                break;
            }
        }

        return $results;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function filterOnly(?string $track, ?string $contentType, ?string $difficulty, string $locale, int $limit): array
    {
        $query = Article::query()
            ->public()
            ->listed()
            ->orderByRaw('CASE WHEN locale = ? THEN 0 ELSE 1 END', [$locale])
            ->orderByDesc('verified_at')
            ->orderBy('id')
            ->limit($limit * 2);

        if ($track !== null && $track !== '') {
            $query->where('track', $track);
        }
        if ($contentType !== null && $contentType !== '') {
            $query->where('content_type', $contentType);
        }
        if ($difficulty !== null && $difficulty !== '') {
            $query->where('difficulty', $difficulty);
        }

        $articles = $query->get([
            'id', 'slug', 'locale', 'translation_key', 'track', 'content_type', 'category', 'difficulty',
            'title_bn', 'title_en', 'summary_bn', 'framework_version', 'read_time_min',
        ]);

        $seen = [];
        $results = [];
        foreach ($articles as $article) {
            $dedupeKey = $article->translation_key ?: $article->slug;
            if (isset($seen[$dedupeKey])) {
                continue;
            }
            $seen[$dedupeKey] = true;

            $isFallback = $locale === 'en' && $article->locale !== 'en';
            $targetLocale = $locale === 'en' ? 'en' : ($article->locale ?: 'bn');

            $results[] = [
                'slug' => $article->slug,
                'locale' => $article->locale ?: 'bn',
                'is_fallback' => $isFallback,
                'track' => $article->track->value,
                'track_bn' => $article->track->labelBn(),
                'track_label' => $article->track->labelFor($locale),
                'content_type' => $article->content_type->value,
                'content_type_bn' => $article->content_type->labelBn(),
                'content_type_label' => $article->content_type->labelFor($locale),
                'category' => $article->category,
                'difficulty' => $article->difficulty->value,
                'difficulty_bn' => $article->difficulty->labelBn(),
                'difficulty_label' => $article->difficulty->labelFor($locale),
                'title' => $locale === 'en' ? ($article->title_en ?: $article->title_bn) : $article->title_bn,
                'title_bn' => $article->title_bn,
                'title_en' => $article->title_en,
                'summary_bn' => $article->summary_bn,
                'snippet' => $article->summary_bn,
                'framework_version' => $article->framework_version,
                'read_time_min' => $article->read_time_min,
                'url' => $article->publicUrl($targetLocale),
            ];

            if (count($results) >= $limit) {
                break;
            }
        }

        return $results;
    }

    /**
     * @param  list<string>  $mappedTerms
     */
    private function buildFtsQuery(string $input, array $mappedTerms = []): string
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
                $mapped = self::BANGLA_TERM_MAP[$stripped] ?? null;
                $safeTokens[] = $mapped !== null
                    ? "({$stripped}* OR {$mapped}*)"
                    : $stripped.'*';
            }
        }

        if ($safeTokens === [] && $mappedTerms !== []) {
            foreach ($mappedTerms as $term) {
                $safeTokens[] = $term.'*';
            }
        }

        return implode(' ', array_slice($safeTokens, 0, 10));
    }

    /**
     * @return list<string>
     */
    private function mappedEnglishTerms(string $normalized): array
    {
        $tokens = preg_split('/\s+/u', trim($normalized), -1, PREG_SPLIT_NO_EMPTY);
        if (! is_array($tokens) || $tokens === []) {
            return [];
        }

        $mapped = [];
        foreach ($tokens as $token) {
            if (isset(self::BANGLA_TERM_MAP[$token])) {
                $mapped[] = self::BANGLA_TERM_MAP[$token];
            }
        }

        return array_values(array_unique($mapped));
    }

    private function escapeLike(string $value): string
    {
        return '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $value).'%';
    }

    /**
     * @return array<string, mixed>
     */
    private function formatRow(stdClass $row, string $locale): array
    {
        $rowLocale = is_string($row->locale ?? null) && $row->locale !== '' ? $row->locale : 'bn';
        $isFallback = $locale === 'en' && $rowLocale !== 'en';
        $prefix = $locale === 'en' || $rowLocale === 'en' ? '/en' : '';
        $url = $row->content_type === 'quick-tip'
            ? "{$prefix}/tips/{$row->slug}"
            : "{$prefix}/{$row->track}/{$row->slug}";

        $rawSnippet = is_string($row->snippet_raw ?? null) ? $row->snippet_raw : '';
        $safeSnippet = htmlspecialchars($rawSnippet, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $safeSnippet = str_replace(['[[H]]', '[[/H]]'], ['<mark>', '</mark>'], $safeSnippet);

        $trackEnum = Track::tryFrom((string) $row->track);
        $typeEnum = ContentType::tryFrom((string) $row->content_type);
        $diffEnum = Difficulty::tryFrom((string) $row->difficulty);

        $titleBn = (string) $row->title_bn;
        $titleEn = (string) $row->title_en;

        return [
            'slug' => (string) $row->slug,
            'locale' => $rowLocale,
            'is_fallback' => $isFallback,
            'track' => (string) $row->track,
            'track_bn' => $trackEnum?->labelBn() ?? (string) $row->track,
            'track_label' => $trackEnum?->labelFor($locale) ?? (string) $row->track,
            'content_type' => (string) $row->content_type,
            'content_type_bn' => $typeEnum?->labelBn() ?? (string) $row->content_type,
            'content_type_label' => $typeEnum?->labelFor($locale) ?? (string) $row->content_type,
            'category' => (string) $row->category,
            'difficulty' => (string) $row->difficulty,
            'difficulty_bn' => $diffEnum?->labelBn() ?? (string) $row->difficulty,
            'difficulty_label' => $diffEnum?->labelFor($locale) ?? (string) $row->difficulty,
            'title' => $locale === 'en' ? ($titleEn !== '' ? $titleEn : $titleBn) : $titleBn,
            'title_bn' => $titleBn,
            'title_en' => $titleEn,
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
