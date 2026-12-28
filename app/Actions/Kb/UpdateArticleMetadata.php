<?php

declare(strict_types=1);

namespace App\Actions\Kb;

use App\Enums\ArticleStatus;
use App\Models\Article;

class UpdateArticleMetadata
{
    public function __construct(
        private readonly UpdateSearchIndex $searchIndex,
        private readonly InvalidateKbCache $cacheInvalidator,
    ) {}

    /**
     * @param  array{seo_title?: ?string, seo_description?: ?string, sort_order: int, is_listed: bool}  $data
     */
    public function updateOverrides(Article $article, array $data): Article
    {
        $article->update([
            'seo_title' => isset($data['seo_title']) && trim($data['seo_title']) !== '' ? trim($data['seo_title']) : null,
            'seo_description' => isset($data['seo_description']) && trim($data['seo_description']) !== '' ? trim($data['seo_description']) : null,
            'sort_order' => $data['sort_order'],
            'is_listed' => $data['is_listed'],
        ]);

        $fresh = $article->fresh();
        if ($fresh !== null) {
            $this->searchIndex->upsertArticle($fresh);
            $this->cacheInvalidator->execute();

            return $fresh;
        }

        $this->cacheInvalidator->execute();

        return $article;
    }

    public function updateStatus(Article $article, ?ArticleStatus $override): Article
    {
        $article->update([
            'admin_status_override' => $override?->value,
        ]);

        $fresh = $article->fresh();
        if ($fresh !== null) {
            $this->searchIndex->upsertArticle($fresh);
            $this->cacheInvalidator->execute();

            return $fresh;
        }

        $this->cacheInvalidator->execute();

        return $article;
    }
}
