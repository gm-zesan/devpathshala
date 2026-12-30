<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Data\BenchmarkMetric;
use App\Enums\Data\BenchmarkStack;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BenchmarkResult extends Model
{
    protected $fillable = [
        'benchmark_test_id',
        'scenario',
        'stack',
        'stack_label',
        'metric',
        'value',
        'unit',
        'is_lower_bound',
        'notes',
        'source_url',
    ];

    protected function casts(): array
    {
        return [
            'stack' => BenchmarkStack::class,
            'metric' => BenchmarkMetric::class,
            'value' => 'float',
            'is_lower_bound' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<BenchmarkTest, $this>
     */
    public function test(): BelongsTo
    {
        return $this->belongsTo(BenchmarkTest::class, 'benchmark_test_id');
    }
}
