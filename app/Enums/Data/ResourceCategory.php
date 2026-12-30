<?php

declare(strict_types=1);

namespace App\Enums\Data;

enum ResourceCategory: string
{
    case Documentation = 'documentation';
    case SourceCode = 'source-code';
    case Packages = 'packages';
    case Releases = 'releases';
    case Benchmarks = 'benchmarks';
    case Language = 'language';
    case Announcements = 'announcements';
    case Community = 'community';
    case Video = 'video';

    public function label(string $locale = 'bn'): string
    {
        return match ($this) {
            self::Documentation => $locale === 'en' ? 'Documentation' : 'Official ডকুমেন্টেশন',
            self::SourceCode => $locale === 'en' ? 'Source code' : 'সোর্স কোড ও রিপোজিটরি',
            self::Packages => $locale === 'en' ? 'Packages & registries' : 'প্যাকেজ ও রেজিস্ট্রি',
            self::Releases => $locale === 'en' ? 'Release notes & upgrades' : 'রিলিজ নোট ও আপগ্রেড',
            self::Benchmarks => $locale === 'en' ? 'Benchmarks' : 'বেঞ্চমার্ক',
            self::Language => $locale === 'en' ? 'Language basics' : 'ভাষার মৌলিক ভিত্তি',
            self::Announcements => $locale === 'en' ? 'Announcements' : 'অফিশিয়াল ঘোষণা',
            self::Community => $locale === 'en' ? 'Community' : 'কমিউনিটি',
            self::Video => $locale === 'en' ? 'Videos' : 'ভিডিও',
        };
    }
}
