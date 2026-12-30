<?php

declare(strict_types=1);

namespace App\Enums\Data;

enum Framework: string
{
    case LaravelRust = 'laravel-rust';
    case LaravelGo = 'laravel-go';

    public function label(string $locale = 'bn'): string
    {
        return match ($this) {
            self::LaravelRust => 'Laravel Rust',
            self::LaravelGo => 'Laravel Go',
        };
    }

    public function frameworkRepo(): string
    {
        return match ($this) {
            self::LaravelRust => 'laravel/rust-framework',
            self::LaravelGo => 'laravel/go-framework',
        };
    }

    public function starterRepo(): string
    {
        return match ($this) {
            self::LaravelRust => 'laravel/rust',
            self::LaravelGo => 'laravel/go',
        };
    }
}
