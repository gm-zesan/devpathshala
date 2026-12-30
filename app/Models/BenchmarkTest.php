<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BenchmarkTest extends Model
{
    protected $fillable = [
        'benchmark_dataset_id',
        'slug',
        'title',
        'author',
        'published_on',
        'source_url',
        'historical_source_url',
        'is_official_laravel',
        'is_vendor',
        'php_runtime',
        'php_setup',
        'machine',
        'workload',
        'caveat_en',
        'caveat_bn',
        'ratio_rust_vs_php',
        'ratio_go_vs_php',
        'ratio_is_minimum',
        'verification_status',
        'verification_note',
        'source_checked_at',
        'fetched_at',
        'sort_order',
        'is_published',
    ];

    protected function casts(): array
    {
        return [
            'published_on' => 'date',
            'is_official_laravel' => 'boolean',
            'is_vendor' => 'boolean',
            'ratio_rust_vs_php' => 'float',
            'ratio_go_vs_php' => 'float',
            'ratio_is_minimum' => 'boolean',
            'source_checked_at' => 'datetime',
            'fetched_at' => 'datetime',
            'sort_order' => 'integer',
            'is_published' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<BenchmarkDataset, $this>
     */
    public function dataset(): BelongsTo
    {
        return $this->belongsTo(BenchmarkDataset::class, 'benchmark_dataset_id');
    }

    /**
     * @return HasMany<BenchmarkResult, $this>
     */
    public function results(): HasMany
    {
        return $this->hasMany(BenchmarkResult::class, 'benchmark_test_id');
    }
}
