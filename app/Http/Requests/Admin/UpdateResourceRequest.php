<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\Data\ResourceCategory;
use App\Models\Resource;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateResourceRequest extends FormRequest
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
        /** @var resource $resource */
        $resource = $this->route('resource');

        return [
            'slug' => ['required', 'string', 'max:200', Rule::unique('resources', 'slug')->ignore($resource->id)],
            'category' => ['required', Rule::enum(ResourceCategory::class)],
            'tracks' => ['required', 'array', 'min:1'],
            'tracks.*' => ['string', Rule::in(['laravel-rust', 'laravel-go', 'shared'])],
            'url' => ['required', 'url', 'max:500'],
            'title_bn' => ['required', 'string', 'max:255'],
            'title_en' => ['required', 'string', 'max:255'],
            'description_bn' => ['nullable', 'string', 'max:2000'],
            'description_en' => ['nullable', 'string', 'max:2000'],
            'is_official' => ['boolean'],
            'is_featured' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_published' => ['boolean'],
        ];
    }
}
