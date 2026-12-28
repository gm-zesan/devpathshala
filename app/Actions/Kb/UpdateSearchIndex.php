<?php

declare(strict_types=1);

namespace App\Actions\Kb;

use App\Models\Article;
use Illuminate\Support\Facades\DB;
use Normalizer;

class UpdateSearchIndex
{
    public function rebuildAll(): int
    {
        DB::statement('DELETE FROM article_search');

        $articles = Article::query()
            ->public()
            ->listed()
            ->with('tags:id,name')
            ->get();

        foreach ($articles as $article) {
            $this->upsertArticle($article);
        }

        return $articles->count();
    }

    public function upsertArticle(Article $article): void
    {
        DB::delete('DELETE FROM article_search WHERE rowid = ?', [$article->id]);

        if (! $article->isPublic() || ! $article->is_listed) {
            return;
        }

        $article->loadMissing('tags:id,name');
        $tagsText = $article->tags->pluck('name')->implode(' ');

        DB::insert(
            'INSERT INTO article_search(rowid, slug, title_bn, title_en, summary_bn, headings_text, tags, plain_text) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [
                $article->id,
                $article->slug,
                $this->nfc($article->title_bn),
                $this->nfc($article->title_en),
                $this->nfc($article->summary_bn),
                $this->nfc($article->headings_text),
                $this->nfc($tagsText),
                $this->nfc($article->plain_text),
            ],
        );
    }

    public function removeArticle(int $articleId): void
    {
        DB::delete('DELETE FROM article_search WHERE rowid = ?', [$articleId]);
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
