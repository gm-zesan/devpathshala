<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Models\BlogFeed;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBlogFeedRequest extends FormRequest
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
        /** @var BlogFeed $feed */
        $feed = $this->route('blogFeed');

        return [
            'name' => ['required', 'string', 'max:180'],
            'platform' => ['required', 'string', 'max:64'],
            'feed_url' => ['required', 'url', 'max:500', Rule::unique('blog_feeds', 'feed_url')->ignore($feed->id)],
            'locale' => ['required', Rule::in(['bn', 'en'])],
            'auto_publish' => ['boolean'],
            'is_active' => ['boolean'],
        ];
    }
}
