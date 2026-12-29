<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ArticleStatus;
use App\Enums\ContentType;
use App\Enums\Difficulty;
use App\Enums\Track as TrackEnum;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $slug
 * @property string $locale
 * @property string $translation_key
 * @property string $source_path
 * @property TrackEnum $track
 * @property ContentType $content_type
 * @property string $category
 * @property Difficulty $difficulty
 * @property ArticleStatus $status
 * @property ArticleStatus|null $admin_status_override
 * @property string $title_bn
 * @property string $title_en
 * @property string $summary_bn
 * @property string|null $framework_version
 * @property Carbon|null $verified_at
 * @property Carbon|null $content_updated_at
 * @property int $read_time_min
 * @property int $computed_read_time_min
 * @property array<int, string> $prerequisites
 * @property array<string, mixed> $frontmatter
 * @property string $markdown_body
 * @property string $html
 * @property array<int, array<string, mixed>> $toc
 * @property string $headings_text
 * @property string $plain_text
 * @property string $content_hash
 * @property int $sort_order
 * @property bool $is_listed
 * @property string|null $seo_title
 * @property string|null $seo_description
 * @property Carbon|null $synced_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Article extends Model
{
    protected $fillable = [
        'slug',
        'locale',
        'translation_key',
        'source_path',
        'track',
        'content_type',
        'category',
        'difficulty',
        'status',
        'admin_status_override',
        'title_bn',
        'title_en',
        'summary_bn',
        'framework_version',
        'verified_at',
        'content_updated_at',
        'read_time_min',
        'computed_read_time_min',
        'prerequisites',
        'frontmatter',
        'markdown_body',
        'html',
        'toc',
        'headings_text',
        'plain_text',
        'content_hash',
        'sort_order',
        'is_listed',
        'seo_title',
        'seo_description',
        'synced_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'track' => TrackEnum::class,
            'content_type' => ContentType::class,
            'difficulty' => Difficulty::class,
            'status' => ArticleStatus::class,
            'admin_status_override' => ArticleStatus::class,
            'verified_at' => 'date',
            'content_updated_at' => 'date',
            'read_time_min' => 'integer',
            'computed_read_time_min' => 'integer',
            'prerequisites' => 'array',
            'frontmatter' => 'array',
            'toc' => 'array',
            'sort_order' => 'integer',
            'is_listed' => 'boolean',
            'synced_at' => 'datetime',
        ];
    }

    /**
     * @return HasMany<ArticleSource, $this>
     */
    public function sources(): HasMany
    {
        return $this->hasMany(ArticleSource::class)->orderBy('sort_order');
    }

    /**
     * @return BelongsToMany<Tag, $this>
     */
    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class);
    }

    /**
     * @return HasMany<Lesson, $this>
     */
    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class);
    }

    /**
     * @param  Builder<Article>  $query
     * @return Builder<Article>
     */
    public function scopePublic(Builder $query): Builder
    {
        $public = ArticleStatus::publicValues();
        $placeholders = implode(', ', array_fill(0, count($public), '?'));

        return $query->whereRaw("COALESCE(admin_status_override, status) IN ({$placeholders})", $public);
    }

    /**
     * @param  Builder<Article>  $query
     * @return Builder<Article>
     */
    public function scopeListed(Builder $query): Builder
    {
        return $query->where('is_listed', true);
    }

    /**
     * @param  Builder<Article>  $query
     * @return Builder<Article>
     */
    public function scopeArticles(Builder $query): Builder
    {
        return $query->where('content_type', '!=', ContentType::QuickTip->value);
    }

    /**
     * @param  Builder<Article>  $query
     * @return Builder<Article>
     */
    public function scopeQuickTips(Builder $query): Builder
    {
        return $query->where('content_type', ContentType::QuickTip->value);
    }

    /**
     * @param  Builder<Article>  $query
     * @return Builder<Article>
     */
    public function scopeForLocale(Builder $query, string $locale): Builder
    {
        return $query->where('locale', $locale);
    }

    public function effectiveStatus(): ArticleStatus
    {
        return $this->admin_status_override ?? $this->status;
    }

    public function isPublic(): bool
    {
        return $this->effectiveStatus()->isPublic();
    }

    public function publicUrl(?string $locale = null): string
    {
        $resolvedLocale = $locale ?? $this->locale ?? 'bn';
        $prefix = $resolvedLocale === 'en' ? '/en' : '';

        if ($this->content_type->isQuickTip()) {
            return $prefix.'/tips/'.$this->slug;
        }

        return $prefix.'/'.$this->track->value.'/'.$this->slug;
    }
}
