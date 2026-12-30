<?php

declare(strict_types=1);

namespace App\Enums\Data;

enum RefreshTrigger: string
{
    case Schedule = 'schedule';
    case Admin = 'admin';
    case Cli = 'cli';
}
