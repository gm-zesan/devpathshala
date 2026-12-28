<?php

declare(strict_types=1);

return [
    'path' => base_path((string) env('KB_PATH', 'kb')),
    'public_statuses' => ['verified', 'published'],
];
