<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Actions\Data\ImportBlogFeedsAction;
use App\Enums\Data\RefreshStatus;
use App\Enums\Data\RefreshTrigger;
use Illuminate\Console\Command;

class BlogImportFeedsCommand extends Command
{
    protected $signature = 'blog:import-feeds {--trigger=cli}';

    protected $description = 'Import external blog posts from configured RSS/Atom feeds';

    public function handle(ImportBlogFeedsAction $action): int
    {
        $trigger = RefreshTrigger::tryFrom((string) $this->option('trigger')) ?? RefreshTrigger::Cli;
        $result = $action->execute($trigger);

        $this->info("[{$result->status->value}] {$result->message}");

        return $result->status === RefreshStatus::Failed ? self::FAILURE : self::SUCCESS;
    }
}
