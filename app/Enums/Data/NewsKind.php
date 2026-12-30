<?php

declare(strict_types=1);

namespace App\Enums\Data;

enum NewsKind: string
{
    case Announcement = 'announcement';
    case Release = 'release';
    case Benchmark = 'benchmark';
    case Article = 'article';
    case Video = 'video';
    case Package = 'package';

    public function label(string $locale = 'bn'): string
    {
        return match ($this) {
            self::Announcement => $locale === 'en' ? 'Announcement' : 'ঘোষণা',
            self::Release => $locale === 'en' ? 'Release' : 'রিলিজ',
            self::Benchmark => $locale === 'en' ? 'Benchmark' : 'বেঞ্চমার্ক',
            self::Article => $locale === 'en' ? 'Article' : 'নিবন্ধ',
            self::Video => $locale === 'en' ? 'Video' : 'ভিডিও',
            self::Package => $locale === 'en' ? 'Package' : 'প্যাকেজ',
        };
    }
}
