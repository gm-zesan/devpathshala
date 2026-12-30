<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\Data\Framework;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class GithubRepository extends Model
{
    protected $fillable = [
        'full_name',
        'framework',
        'role',
        'html_url',
        'description',
        'default_branch',
        'license',
        'repo_created_at',
    ];

    protected function casts(): array
    {
        return [
            'framework' => Framework::class,
            'repo_created_at' => 'datetime',
        ];
    }

    /**
     * @return HasMany<StatSnapshot, $this>
     */
    public function snapshots(): HasMany
    {
        return $this->hasMany(StatSnapshot::class, 'subject_key', 'full_name')
            ->where('subject_type', 'github_repo');
    }
}
