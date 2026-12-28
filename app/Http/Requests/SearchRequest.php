<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Enums\ContentType;
use App\Enums\Difficulty;
use App\Enums\Track;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SearchRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'q' => ['nullable', 'string', 'max:120'],
            'track' => ['nullable', 'string', Rule::enum(Track::class)],
            'content_type' => ['nullable', 'string', Rule::enum(ContentType::class)],
            'difficulty' => ['nullable', 'string', Rule::enum(Difficulty::class)],
        ];
    }
}
