<?php

declare(strict_types=1);

namespace App\Enums;

enum Track: string
{
    case LaravelRust = 'laravel-rust';
    case LaravelGo = 'laravel-go';
    case Shared = 'shared';

    public function labelBn(): string
    {
        return match ($this) {
            self::LaravelRust => 'Laravel Rust',
            self::LaravelGo => 'Laravel Go',
            self::Shared => 'শেয়ার্ড: Rust, Go আর PHP',
        };
    }

    public function labelEn(): string
    {
        return match ($this) {
            self::LaravelRust => 'Laravel Rust',
            self::LaravelGo => 'Laravel Go',
            self::Shared => 'Shared: Rust, Go and PHP',
        };
    }

    public function labelFor(string $locale): string
    {
        return $locale === 'en' ? $this->labelEn() : $this->labelBn();
    }
}
