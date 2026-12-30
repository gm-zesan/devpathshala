<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StatSnapshot extends Model
{
    protected $fillable = [
        'subject_type',
        'subject_key',
        'snapshot_date',
        'captured_at',
        'metrics',
        'source_url',
        'is_partial',
    ];

    protected function casts(): array
    {
        return [
            'captured_at' => 'datetime',
            'metrics' => 'array',
            'is_partial' => 'boolean',
        ];
    }
}
