<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\Data\NewsKind;
use App\Enums\Data\NewsStatus;
use App\Models\NewsItem;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateNewsItemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->isAdmin();
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var NewsItem $newsItem */
        $newsItem = $this->route('newsItem');

        return [
            'slug' => ['required', 'string', 'max:200', Rule::unique('news_items', 'slug')->ignore($newsItem->id)],
            'kind' => ['required', Rule::enum(NewsKind::class)],
            'tracks' => ['required', 'array', 'min:1'],
            'tracks.*' => ['string', Rule::in(['laravel-rust', 'laravel-go', 'shared'])],
            'published_at' => ['required', 'date'],
            'source_name' => ['required', 'string', 'max:180'],
            'source_url' => ['required', 'url', 'max:500'],
            'title_bn' => ['required', 'string', 'max:255'],
            'title_en' => ['required', 'string', 'max:255'],
            'summary_bn' => ['required', 'string', 'max:2000'],
            'summary_en' => ['required', 'string', 'max:2000'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:60'],
            'status' => ['required', Rule::enum(NewsStatus::class)],
        ];
    }
}
