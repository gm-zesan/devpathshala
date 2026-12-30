<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Data\DatasetOrigin;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BenchmarkDataset extends Model
{
    protected $fillable = [
        'slug',
        'name_bn',
        'name_en',
        'origin',
        'compiler_name',
        'compiler_url',
        'license',
        'license_url',
        'attribution_bn',
        'attribution_en',
        'changes_note_bn',
        'changes_note_en',
        'source_url',
        'fetched_at',
        'is_published',
    ];

    protected function casts(): array
    {
        return [
            'origin' => DatasetOrigin::class,
            'fetched_at' => 'datetime',
            'is_published' => 'boolean',
        ];
    }

    /**
     * @return HasMany<BenchmarkTest, $this>
     */
    public function tests(): HasMany
    {
        return $this->hasMany(BenchmarkTest::class, 'benchmark_dataset_id')
            ->orderBy('sort_order')
            ->orderBy('id');
    }
}
