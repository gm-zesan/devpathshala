<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Actions\Data\RefreshReleasesAction;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTrigger;
use Illuminate\Console\Command;

class DataRefreshReleasesCommand extends Command
{
    protected $signature = 'data:refresh-releases {--overwrite-summaries} {--trigger=cli}';

    protected $description = 'Refresh Laravel Rust and Laravel Go releases from git tags, crates.io, and Go module proxy';

    public function handle(RefreshReleasesAction $action): int
    {
        $overwrite = (bool) $this->option('overwrite-summaries');
        $trigger = RefreshTrigger::tryFrom((string) $this->option('trigger')) ?? RefreshTrigger::Cli;
        $result = $action->execute($overwrite, $trigger);

        $this->info("[{$result->status->value}] {$result->message}");

        return $result->status === RefreshStatus::Failed ? self::FAILURE : self::SUCCESS;
    }
}
