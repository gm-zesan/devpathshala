<?php

declare(strict_types=1);

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('data:refresh-stats --trigger=schedule')->twiceDaily(1, 13)->withoutOverlapping();
Schedule::command('data:refresh-releases --trigger=schedule')->twiceDaily(1, 13)->withoutOverlapping();
Schedule::command('data:refresh-news --trigger=schedule')->dailyAt('02:00')->withoutOverlapping();
Schedule::command('data:check-links --trigger=schedule')->weeklyOn(1, '03:00')->withoutOverlapping();
