<?php

declare(strict_types=1);

namespace App\Enums;

enum SyncStatus: string
{
    case Running = 'running';
    case Success = 'success';
    case Failed = 'failed';

    public function labelBn(): string
    {
        return match ($this) {
            self::Running => 'চলমান',
            self::Success => 'সফল',
            self::Failed => 'ব্যর্থ',
        };
    }
}
