<?php

declare(strict_types=1);

namespace App\Data;

use App\Enums\SyncStatus;

final readonly class SyncReport
{
    /**
     * @param  list<string>  $warnings
     * @param  list<string>  $errors
     */
    public function __construct(
        public SyncStatus $status,
        public int $filesSeen,
        public int $createdCount,
        public int $updatedCount,
        public int $unchangedCount,
        public int $removedCount,
        public int $warningCount,
        public int $errorCount,
        public array $warnings,
        public array $errors,
        public int $durationMs,
        public ?int $syncRunId = null,
    ) {}

    public function succeeded(): bool
    {
        return $this->status === SyncStatus::Success;
    }
}
