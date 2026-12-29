<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreNewsletterCampaignRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'subject' => ['required', 'string', 'max:200'],
            'locale' => ['required', 'string', 'in:all,bn,en'],
            'body_markdown' => ['required', 'string', 'max:50000'],
            'action' => ['nullable', 'string', 'in:draft,send'],
        ];
    }
}
