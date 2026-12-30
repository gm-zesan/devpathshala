<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateReleaseRequest extends FormRequest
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
        return [
            'highlights_bn' => ['required', 'array'],
            'highlights_bn.*' => ['string', 'max:1000'],
            'highlights_en' => ['required', 'array'],
            'highlights_en.*' => ['string', 'max:1000'],
            'breaking_changes_bn' => ['nullable', 'array'],
            'breaking_changes_bn.*' => ['string', 'max:1000'],
            'breaking_changes_en' => ['nullable', 'array'],
            'breaking_changes_en.*' => ['string', 'max:1000'],
        ];
    }
}
