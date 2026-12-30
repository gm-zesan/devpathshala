<?php

declare(strict_types=1);

namespace App\Enums\Data;

enum RefreshStatus: string
{
    case Running = 'running';
    case Success = 'success';
    case Partial = 'partial';
    case Failed = 'failed';
}
