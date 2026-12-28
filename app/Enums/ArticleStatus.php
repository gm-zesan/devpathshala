<?php

declare(strict_types=1);

namespace App\Enums;

enum ArticleStatus: string
{
    case Draft = 'draft';
    case Review = 'review';
    case Verified = 'verified';
    case Published = 'published';
    case NeedsUpdate = 'needs-update';

    public function isPublic(): bool
    {
        return in_array($this, [self::Verified, self::Published], true);
    }

    /**
     * @return list<string>
     */
    public static function publicValues(): array
    {
        return [self::Verified->value, self::Published->value];
    }

    public function labelBn(): string
    {
        return match ($this) {
            self::Draft => 'ড্রাফট',
            self::Review => 'রিভিউ',
            self::Verified => 'ভেরিফায়েড',
            self::Published => 'প্রকাশিত',
            self::NeedsUpdate => 'আপডেট দরকার',
        };
    }
}
