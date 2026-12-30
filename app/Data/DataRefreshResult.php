<?php

declare(strict_types=1);

namespace App\Data;

use App\Enums\Data\RefreshStatus;

final readonly class DataRefreshResult
{
    /**
     * @param  list<string>  $errors
     */
    public function __construct(
        public RefreshStatus $status,
        public int $created = 0,
        public int $updated = 0,
        public int $requestsMade = 0,
        public ?int $rateLimitRemaining = null,
        public ?string $message = null,
        public array $errors = [],
    ) {}
}
