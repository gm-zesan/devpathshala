<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTarget;
use App\Enums\Data\RefreshTrigger;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DataRefreshRun extends Model
{
    protected $fillable = [
        'target',
        'trigger',
        'status',
        'started_at',
        'finished_at',
        'items_created',
        'items_updated',
        'requests_made',
        'rate_limit_remaining',
        'message',
        'errors',
        'triggered_by_user_id',
    ];

    protected function casts(): array
    {
        return [
            'target' => RefreshTarget::class,
            'trigger' => RefreshTrigger::class,
            'status' => RefreshStatus::class,
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
            'items_created' => 'integer',
            'items_updated' => 'integer',
            'requests_made' => 'integer',
            'rate_limit_remaining' => 'integer',
            'errors' => 'array',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function triggeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'triggered_by_user_id');
    }
}
