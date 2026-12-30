<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Data\BlogEntryType;
use App\Enums\Data\Framework;
use App\Enums\Data\NewsKind;
use App\Enums\Data\NewsStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NewsItem extends Model
{
    protected $fillable = [
        'slug',
        'entry_type',
        'is_own',
        'platform',
        'kind',
        'tracks',
        'framework',
        'version',
        'published_at',
        'source_name',
        'source_url',
        'title_bn',
        'title_en',
        'summary_bn',
        'summary_en',
        'body_markdown_bn',
        'body_markdown_en',
        'body_html_bn',
        'body_html_en',
        'toc_bn',
        'toc_en',
        'cover_image_path',
        'cover_image_url',
        'reading_time_min',
        'author_user_id',
        'seo_title_bn',
        'seo_title_en',
        'seo_description_bn',
        'seo_description_en',
        'canonical_url',
        'tags',
        'status',
        'is_official_source',
        'http_status',
        'link_checked_at',
        'fetched_at',
    ];

    protected function casts(): array
    {
        return [
            'entry_type' => BlogEntryType::class,
            'is_own' => 'boolean',
            'kind' => NewsKind::class,
            'tracks' => 'array',
            'framework' => Framework::class,
            'published_at' => 'datetime',
            'toc_bn' => 'array',
            'toc_en' => 'array',
            'reading_time_min' => 'integer',
            'tags' => 'array',
            'status' => NewsStatus::class,
            'is_official_source' => 'boolean',
            'http_status' => 'integer',
            'link_checked_at' => 'datetime',
            'fetched_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_user_id');
    }

    /**
     * @param  Builder<NewsItem>  $query
     * @return Builder<NewsItem>
     */
    public function scopePublished(Builder $query): Builder
    {
        return $query
            ->where('status', NewsStatus::Published)
            ->where('published_at', '<=', now());
    }

    public function hasLocale(string $locale): bool
    {
        if ($locale === 'en') {
            return is_string($this->body_html_en) && trim($this->body_html_en) !== '';
        }

        return is_string($this->body_html_bn) && trim($this->body_html_bn) !== '';
    }

    public function resolvedCoverUrl(): ?string
    {
        if (is_string($this->cover_image_path) && $this->cover_image_path !== '') {
            return '/storage/'.ltrim($this->cover_image_path, '/');
        }

        return $this->cover_image_url;
    }
}
