<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Actions\Kb\SyncKnowledgeBase;
use Illuminate\Console\Command;

class KbValidateCommand extends Command
{
    protected $signature = 'kb:validate {--strict : Fail on em-dash or en-dash characters in Bangla prose}';

    protected $description = 'Validate kb/content and kb/data without writing to the database';

    public function handle(SyncKnowledgeBase $sync): int
    {
        $report = $sync->execute(
            dryRun: true,
            strict: (bool) $this->option('strict'),
            trigger: 'cli',
        );

        $this->info("Validated {$report->filesSeen} Markdown files in {$report->durationMs}ms.");

        foreach ($report->warnings as $warning) {
            $this->warn($warning);
        }

        foreach ($report->errors as $error) {
            $this->error($error);
        }

        if (! $report->succeeded()) {
            $this->error("Validation failed with {$report->errorCount} error(s).");

            return self::FAILURE;
        }

        $this->info('All knowledgebase files passed validation.');

        return self::SUCCESS;
    }
}
