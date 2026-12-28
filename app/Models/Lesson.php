<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ContentType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $module_id
 * @property string|null $group_key
 * @property string|null $group_title_bn
 * @property int|null $article_id
 * @property string $lesson_key
 * @property string $title_en
 * @property string $title_bn
 * @property ContentType $content_type
 * @property string|null $kind
 * @property string $curriculum_status
 * @property int $sort_order
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class Lesson extends Model
{
    protected $fillable = [
        'module_id',
        'group_key',
        'group_title_bn',
        'article_id',
        'lesson_key',
        'title_en',
        'title_bn',
        'content_type',
        'kind',
        'curriculum_status',
        'sort_order',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'module_id' => 'integer',
            'article_id' => 'integer',
            'content_type' => ContentType::class,
            'sort_order' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Module, $this>
     */
    public function module(): BelongsTo
    {
        return $this->belongsTo(Module::class);
    }

    /**
     * @return BelongsTo<Article, $this>
     */
    public function article(): BelongsTo
    {
        return $this->belongsTo(Article::class);
    }
}
