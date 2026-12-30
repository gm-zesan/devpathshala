<?php

declare(strict_types=1);

namespace App\Enums\Data;

enum BenchmarkStack: string
{
    case LaravelPhp = 'laravel-php';
    case LaravelGo = 'laravel-go';
    case LaravelRust = 'laravel-rust';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::LaravelPhp => 'Laravel PHP',
            self::LaravelGo => 'Laravel Go',
            self::LaravelRust => 'Laravel Rust',
            self::Other => 'Other',
        };
    }
}
