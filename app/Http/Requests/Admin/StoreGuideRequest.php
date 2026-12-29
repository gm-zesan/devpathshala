<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\ContentType;
use App\Enums\Difficulty;
use App\Enums\Track;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class StoreGuideRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() === true;
    }

    protected function prepareForValidation(): void
    {
        $rawSlug = trim((string) $this->input('slug', ''));

        if ($rawSlug === '') {
            $generated = Str::slug((string) $this->input('title_en', ''));
            $this->merge([
                'slug' => $generated !== '' ? $generated : 'guide-'.now()->format('Ymd-His'),
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'locale' => ['required', 'string', 'in:bn,en'],
            'track' => ['required', 'string', Rule::enum(Track::class)],
            'content_type' => ['required', 'string', Rule::enum(ContentType::class)],
            'category' => ['required', 'string', 'max:80'],
            'difficulty' => ['required', 'string', Rule::enum(Difficulty::class)],
            'slug' => [
                'required',
                'string',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                'max:120',
                Rule::unique('articles', 'slug')->where('locale', $this->input('locale', 'bn')),
            ],
            'title_bn' => ['required', 'string', 'max:180'],
            'title_en' => ['required', 'string', 'max:180'],
            'summary_bn' => ['required', 'string', 'max:400'],
            'framework_version' => ['nullable', 'string', 'max:40'],
            'markdown_body' => ['required', 'string'],
        ];
    }
}
