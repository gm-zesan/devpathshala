<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CrateVersion extends Model
{
    protected $fillable = [
        'crate',
        'version',
        'published_at',
        'downloads',
        'yanked',
        'fetched_at',
    ];

    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
            'downloads' => 'integer',
            'yanked' => 'boolean',
            'fetched_at' => 'datetime',
        ];
    }
}
