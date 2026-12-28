<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\SyncStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $trigger
 * @property int|null $triggered_by
 * @property SyncStatus $status
 * @property int $files_seen
 * @property int $created_count
 * @property int $updated_count
 * @property int $unchanged_count
 * @property int $removed_count
 * @property int $warning_count
 * @property int $error_count
 * @property array<int, string> $warnings
 * @property array<int, string> $errors
 * @property string|null $output
 * @property Carbon|null $started_at
 * @property Carbon|null $finished_at
 * @property int $duration_ms
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class SyncRun extends Model
{
    protected $fillable = [
        'trigger',
        'triggered_by',
        'status',
        'files_seen',
        'created_count',
        'updated_count',
        'unchanged_count',
        'removed_count',
        'warning_count',
        'error_count',
        'warnings',
        'errors',
        'output',
        'started_at',
        'finished_at',
        'duration_ms',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'triggered_by' => 'integer',
            'status' => SyncStatus::class,
            'files_seen' => 'integer',
            'created_count' => 'integer',
            'updated_count' => 'integer',
            'unchanged_count' => 'integer',
            'removed_count' => 'integer',
            'warning_count' => 'integer',
            'error_count' => 'integer',
            'warnings' => 'array',
            'errors' => 'array',
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
            'duration_ms' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function triggeredByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'triggered_by');
    }
}
