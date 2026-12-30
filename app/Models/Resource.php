<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Data\ResourceCategory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class Resource extends Model
{
    protected $fillable = [
        'slug',
        'category',
        'tracks',
        'url',
        'title_bn',
        'title_en',
        'description_bn',
        'description_en',
        'is_official',
        'is_featured',
        'sort_order',
        'is_published',
        'http_status',
        'link_checked_at',
        'source_url',
        'fetched_at',
    ];

    protected function casts(): array
    {
        return [
            'category' => ResourceCategory::class,
            'tracks' => 'array',
            'is_official' => 'boolean',
            'is_featured' => 'boolean',
            'sort_order' => 'integer',
            'is_published' => 'boolean',
            'http_status' => 'integer',
            'link_checked_at' => 'datetime',
            'fetched_at' => 'datetime',
        ];
    }

    /**
     * @param  Builder<resource>  $query
     * @return Builder<resource>
     */
    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }
}
