<?php

declare(strict_types=1);

namespace App\Enums\Data;

enum DatasetOrigin: string
{
    case Own = 'own';
    case Attributed = 'attributed';
}
