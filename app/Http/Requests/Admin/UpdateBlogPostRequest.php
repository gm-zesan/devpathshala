<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\Data\BlogEntryType;
use App\Enums\Data\NewsKind;
use App\Enums\Data\NewsStatus;
use App\Models\NewsItem;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateBlogPostRequest extends FormRequest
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
        $entryType = (string) $this->input('entry_type', $newsItem->entry_type->value);

        return [
            'entry_type' => ['required', Rule::enum(BlogEntryType::class)],
            'slug' => ['required', 'string', 'max:200', Rule::unique('news_items', 'slug')->ignore($newsItem->id)],
            'platform' => ['nullable', 'string', 'max:64'],
            'kind' => ['nullable', Rule::enum(NewsKind::class)],
            'tracks' => ['required', 'array', 'min:1'],
            'tracks.*' => ['string', Rule::in(['laravel-rust', 'laravel-go', 'shared'])],
            'published_at' => ['required', 'date'],
            'source_name' => ['nullable', 'string', 'max:180'],
            'source_url' => [
                $entryType === 'post' ? 'nullable' : 'required',
                'url',
                'max:500',
                Rule::unique('news_items', 'source_url')->ignore($newsItem->id),
            ],
            'title_bn' => ['required', 'string', 'max:255'],
            'title_en' => ['required', 'string', 'max:255'],
            'summary_bn' => ['required', 'string', 'max:2000'],
            'summary_en' => ['required', 'string', 'max:2000'],
            'body_markdown_bn' => ['nullable', 'string', 'max:100000'],
            'body_markdown_en' => ['nullable', 'string', 'max:100000'],
            'body_html_bn' => ['nullable', 'string', 'max:200000'],
            'body_html_en' => ['nullable', 'string', 'max:200000'],
            'cover_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'cover_image_url' => ['nullable', 'url', 'max:500'],
            'canonical_url' => ['nullable', 'url', 'max:500'],
            'seo_title_bn' => ['nullable', 'string', 'max:255'],
            'seo_title_en' => ['nullable', 'string', 'max:255'],
            'seo_description_bn' => ['nullable', 'string', 'max:500'],
            'seo_description_en' => ['nullable', 'string', 'max:500'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:60'],
            'status' => ['required', Rule::enum(NewsStatus::class)],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v): void {
            if ($this->input('entry_type') === 'post') {
                $bnMd = trim((string) $this->input('body_markdown_bn', ''));
                $enMd = trim((string) $this->input('body_markdown_en', ''));
                $bnHtml = trim(strip_tags((string) $this->input('body_html_bn', '')));
                $enHtml = trim(strip_tags((string) $this->input('body_html_en', '')));
                if ($bnMd === '' && $enMd === '' && $bnHtml === '' && $enHtml === '') {
                    $v->errors()->add('body_html_en', 'At least one language body (Bangla or English) is required for a post.');
                }
            }
        });
    }
}
