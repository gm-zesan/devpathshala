<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Actions\Data\RefreshNewsAction;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTrigger;
use Illuminate\Console\Command;

class DataRefreshNewsCommand extends Command
{
    protected $signature = 'data:refresh-news {--trigger=cli}';

    protected $description = 'Fetch official Laravel blog and release news into draft news_items for editorial review';

    public function handle(RefreshNewsAction $action): int
    {
        $trigger = RefreshTrigger::tryFrom((string) $this->option('trigger')) ?? RefreshTrigger::Cli;
        $result = $action->execute($trigger);

        $this->info("[{$result->status->value}] {$result->message}");

        return $result->status === RefreshStatus::Failed ? self::FAILURE : self::SUCCESS;
    }
}
