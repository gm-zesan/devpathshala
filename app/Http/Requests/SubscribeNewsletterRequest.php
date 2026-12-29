<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SubscribeNewsletterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email', 'max:255'],
            'source' => ['nullable', 'string', 'in:footer,homepage,guide,tips'],
            'website' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        $isEn = app()->getLocale() === 'en';

        return [
            'email.required' => $isEn ? 'Please enter your email address.' : 'তোমার ইমেইল ঠিকানা লিখো।',
            'email.email' => $isEn ? 'Please enter a valid email address.' : 'একটি সঠিক ইমেইল ঠিকানা দাও।',
            'email.max' => $isEn ? 'Email must not exceed 255 characters.' : 'ইমেইল ২৫৫ অক্ষরের মধ্যে হতে হবে।',
        ];
    }
}
