<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\ArticleStatus;
use App\Enums\ContentType;
use App\Enums\Difficulty;
use App\Enums\Track;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ArticleFilterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() === true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'track' => ['nullable', 'string', Rule::enum(Track::class)],
            'content_type' => ['nullable', 'string', Rule::enum(ContentType::class)],
            'status' => ['nullable', 'string', Rule::enum(ArticleStatus::class)],
            'difficulty' => ['nullable', 'string', Rule::enum(Difficulty::class)],
            'category' => ['nullable', 'string', 'max:100'],
            'locale' => ['nullable', 'string', 'in:bn,en'],
            'q' => ['nullable', 'string', 'max:100'],
            'sort' => ['nullable', 'string', 'in:sort_order,title,status,verified_at'],
            'dir' => ['nullable', 'string', 'in:asc,desc'],
        ];
    }
}
