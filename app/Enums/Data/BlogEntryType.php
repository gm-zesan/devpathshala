<?php

declare(strict_types=1);

namespace App\Enums\Data;

enum BlogEntryType: string
{
    case Post = 'post';
    case External = 'external';
    case News = 'news';

    public function label(string $locale = 'bn'): string
    {
        return match ($this) {
            self::Post => $locale === 'en' ? 'Post' : 'নিবন্ধ',
            self::External => $locale === 'en' ? 'External' : 'বাইরের লেখা',
            self::News => $locale === 'en' ? 'News' : 'খবর',
        };
    }
}
