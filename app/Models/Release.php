<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Data\Framework;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class Release extends Model
{
    protected $fillable = [
        'framework',
        'version',
        'tag',
        'released_at',
        'released_at_source',
        'git_tag_date',
        'git_tag_kind',
        'commit_sha',
        'changelog_date',
        'channel',
        'yanked',
        'has_changelog_entry',
        'highlights_bn',
        'highlights_en',
        'breaking_changes_bn',
        'breaking_changes_en',
        'compare_url',
        'upgrade_guide_url',
        'source_url',
        'links',
        'changes_verified',
        'summary_locked',
        'needs_summary',
        'is_published',
        'fetched_at',
    ];

    protected function casts(): array
    {
        return [
            'framework' => Framework::class,
            'released_at' => 'datetime',
            'git_tag_date' => 'datetime',
            'changelog_date' => 'date',
            'yanked' => 'boolean',
            'has_changelog_entry' => 'boolean',
            'highlights_bn' => 'array',
            'highlights_en' => 'array',
            'breaking_changes_bn' => 'array',
            'breaking_changes_en' => 'array',
            'links' => 'array',
            'changes_verified' => 'boolean',
            'summary_locked' => 'boolean',
            'needs_summary' => 'boolean',
            'is_published' => 'boolean',
            'fetched_at' => 'datetime',
        ];
    }

    /**
     * @param  Builder<Release>  $query
     * @return Builder<Release>
     */
    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }
}
