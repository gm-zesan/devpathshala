<?php

declare(strict_types=1);

namespace App\Actions\Kb;

use App\Data\SyncReport;
use App\Models\User;

class TriggerSyncFromAdmin
{
    public function __construct(
        private readonly SyncKnowledgeBase $sync,
    ) {}

    public function execute(User $admin, bool $force = false, bool $strict = true): SyncReport
    {
        return $this->sync->execute(
            dryRun: false,
            strict: $strict,
            force: $force,
            prune: false,
            trigger: 'admin',
            triggeredBy: $admin->id,
        );
    }
}
