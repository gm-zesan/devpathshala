<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Actions\Data\RefreshStatsAction;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTrigger;
use Illuminate\Console\Command;

class DataRefreshStatsCommand extends Command
{
    protected $signature = 'data:refresh-stats {--trigger=cli}';

    protected $description = 'Refresh GitHub, crates.io, Go module proxy, and pkg.go.dev stats';

    public function handle(RefreshStatsAction $action): int
    {
        $trigger = RefreshTrigger::tryFrom((string) $this->option('trigger')) ?? RefreshTrigger::Cli;
        $result = $action->execute($trigger);

        $this->info("[{$result->status->value}] {$result->message}");

        return $result->status === RefreshStatus::Failed ? self::FAILURE : self::SUCCESS;
    }
}
