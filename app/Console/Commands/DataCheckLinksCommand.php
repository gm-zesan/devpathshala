<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Actions\Data\CheckLinksAction;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTrigger;
use Illuminate\Console\Command;

class DataCheckLinksCommand extends Command
{
    protected $signature = 'data:check-links {--trigger=cli}';

    protected $description = 'Check HTTP status of resource and news source links';

    public function handle(CheckLinksAction $action): int
    {
        $trigger = RefreshTrigger::tryFrom((string) $this->option('trigger')) ?? RefreshTrigger::Cli;
        $result = $action->execute($trigger);

        $this->info("[{$result->status->value}] {$result->message}");

        return $result->status === RefreshStatus::Failed ? self::FAILURE : self::SUCCESS;
    }
}
