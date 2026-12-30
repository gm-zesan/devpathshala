<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Actions\Data\ImportSeedAction;
use Illuminate\Console\Command;

class DataImportSeedCommand extends Command
{
    protected $signature = 'data:import-seed {--path=database/data/seed}';

    protected $description = 'Import verified seed data for Benchmarks, Stats, Releases, News and Resources idempotently';

    public function handle(ImportSeedAction $action): int
    {
        $path = is_string($this->option('path')) ? $this->option('path') : 'database/data/seed';
        $summary = $action->execute($path);

        $rows = [];
        foreach ($summary as $file => $counts) {
            $rows[] = [$file, $counts['created'], $counts['updated']];
        }

        $this->table(['File', 'Created', 'Updated'], $rows);

        return self::SUCCESS;
    }
}
