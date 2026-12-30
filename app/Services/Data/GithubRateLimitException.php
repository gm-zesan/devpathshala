<?php

declare(strict_types=1);

namespace App\Services\Data;

use RuntimeException;

class GithubRateLimitException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly ?int $rateLimitRemaining = 0,
        public readonly ?int $resetTimestamp = null,
    ) {
        parent::__construct($message);
    }
}
