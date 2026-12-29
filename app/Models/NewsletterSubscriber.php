<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property string $email
 * @property string $locale
 * @property string $source
 * @property string|null $unsubscribe_token
 * @property Carbon $subscribed_at
 * @property Carbon|null $confirmed_at
 * @property Carbon|null $unsubscribed_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class NewsletterSubscriber extends Model
{
    protected $fillable = [
        'email',
        'locale',
        'source',
        'unsubscribe_token',
        'subscribed_at',
        'confirmed_at',
        'unsubscribed_at',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $subscriber): void {
            if (! is_string($subscriber->unsubscribe_token) || $subscriber->unsubscribe_token === '') {
                $subscriber->unsubscribe_token = Str::random(48);
            }
        });
    }

    public function ensureUnsubscribeToken(): string
    {
        if (is_string($this->unsubscribe_token) && $this->unsubscribe_token !== '') {
            return $this->unsubscribe_token;
        }

        $token = Str::random(48);
        $this->forceFill(['unsubscribe_token' => $token])->save();

        return $token;
    }

    /**
     * @param  Builder<self>  $query
     * @return Builder<self>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query
            ->whereNull('unsubscribed_at')
            ->whereNotNull('confirmed_at');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'subscribed_at' => 'datetime',
            'confirmed_at' => 'datetime',
            'unsubscribed_at' => 'datetime',
        ];
    }
}
