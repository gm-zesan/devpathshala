<?php

declare(strict_types=1);

namespace App\Enums\Data;

enum NewsStatus: string
{
    case Draft = 'draft';
    case Published = 'published';
    case Archived = 'archived';
}
