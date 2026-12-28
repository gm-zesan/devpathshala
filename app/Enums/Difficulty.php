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
}
