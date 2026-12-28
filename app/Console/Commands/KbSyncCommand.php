<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Actions\Kb\SyncKnowledgeBase;
use Illuminate\Console\Command;

class KbSyncCommand extends Command
{
    protected $signature = 'kb:sync
        {--dry-run : Validate and preview counts without writing to the database}
        {--strict : Fail on em-dash or en-dash characters in Bangla prose}
        {--force : Re-render all articles even if content hash is unchanged}
        {--prune : Delete articles whose source files were removed}';

    protected $description = 'Sync the Bangla Markdown knowledgebase into the database';

    public function handle(SyncKnowledgeBase $sync): int
    {
        $report = $sync->execute(
            dryRun: (bool) $this->option('dry-run'),
            strict: (bool) $this->option('strict'),
            force: (bool) $this->option('force'),
            prune: (bool) $this->option('prune'),
            trigger: 'cli',
        );

        $this->table(
            ['Seen', 'Created', 'Updated', 'Unchanged', 'Removed', 'Warnings', 'Errors', 'Duration'],
            [[
                $report->filesSeen,
                $report->createdCount,
                $report->updatedCount,
                $report->unchangedCount,
                $report->removedCount,
                $report->warningCount,
                $report->errorCount,
                "{$report->durationMs}ms",
            ]],
        );

        foreach ($report->warnings as $warning) {
            $this->warn($warning);
        }

        foreach ($report->errors as $error) {
            $this->error($error);
        }

        if (! $report->succeeded()) {
            $this->error('Knowledgebase sync failed; previous database state was preserved.');

            return self::FAILURE;
        }

        $this->info($this->option('dry-run') ? 'Dry-run completed cleanly.' : 'Knowledgebase sync completed.');

        return self::SUCCESS;
    }
}
