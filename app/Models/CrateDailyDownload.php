<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CrateDailyDownload extends Model
{
    protected $fillable = [
        'crate',
        'date',
        'downloads',
        'is_partial',
        'fetched_at',
    ];

    protected function casts(): array
    {
        return [
            'downloads' => 'integer',
            'is_partial' => 'boolean',
            'fetched_at' => 'datetime',
        ];
    }
}
