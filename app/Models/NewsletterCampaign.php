<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $subject
 * @property string $locale
 * @property string $body_markdown
 * @property string $status
 * @property int $recipients_count
 * @property int $sent_count
 * @property int $failed_count
 * @property Carbon|null $sent_at
 * @property int|null $created_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class NewsletterCampaign extends Model
{
    protected $fillable = [
        'subject',
        'locale',
        'body_markdown',
        'status',
        'recipients_count',
        'sent_count',
        'failed_count',
        'sent_at',
        'created_by',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return HasMany<NewsletterCampaignDelivery, $this>
     */
    public function deliveries(): HasMany
    {
        return $this->hasMany(NewsletterCampaignDelivery::class, 'campaign_id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'recipients_count' => 'integer',
            'sent_count' => 'integer',
            'failed_count' => 'integer',
            'sent_at' => 'datetime',
        ];
    }
}
