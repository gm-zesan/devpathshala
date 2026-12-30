<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BlogFeed extends Model
{
    protected $fillable = [
        'name',
        'platform',
        'feed_url',
        'locale',
        'auto_publish',
        'is_active',
        'last_fetched_at',
        'last_status',
        'last_error',
    ];

    protected function casts(): array
    {
        return [
            'auto_publish' => 'boolean',
            'is_active' => 'boolean',
            'last_fetched_at' => 'datetime',
        ];
    }
}
