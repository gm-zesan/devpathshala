<?php

declare(strict_types=1);

namespace App\Enums;

enum Difficulty: string
{
    case Beginner = 'beginner';
    case Intermediate = 'intermediate';
    case Advanced = 'advanced';

    public function labelBn(): string
    {
        return match ($this) {
            self::Beginner => 'শুরুর স্তর',
            self::Intermediate => 'মধ্যম',
            self::Advanced => 'অ্যাডভান্সড',
        };
    }

    public function labelEn(): string
    {
        return match ($this) {
            self::Beginner => 'Beginner',
            self::Intermediate => 'Intermediate',
            self::Advanced => 'Advanced',
        };
    }

    public function labelFor(string $locale): string
    {
        return $locale === 'en' ? $this->labelEn() : $this->labelBn();
    }
}
