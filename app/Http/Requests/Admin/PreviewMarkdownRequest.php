<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class PreviewMarkdownRequest extends FormRequest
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
            'article_id' => ['nullable', 'integer', 'exists:articles,id', 'required_without:markdown'],
            'markdown' => ['nullable', 'string', 'max:150000', 'required_without:article_id'],
        ];
    }
}
