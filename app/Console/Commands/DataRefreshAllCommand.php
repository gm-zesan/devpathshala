<?php

declare(strict_types=1);

namespace App\Console\Commands;

use Illuminate\Console\Command;

class DataRefreshAllCommand extends Command
{
    protected $signature = 'data:refresh-all';

    protected $description = 'Run stats, releases, news, and link check refresh commands in order';

    public function handle(): int
    {
        $this->call('data:refresh-stats');
        $this->call('data:refresh-releases');
        $this->call('data:refresh-news');
        $this->call('data:check-links');

        return self::SUCCESS;
    }
}
