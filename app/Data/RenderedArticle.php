<?php

declare(strict_types=1);

namespace App\Data;

final readonly class RenderedArticle
{
    /**
     * @param  list<array{id: string, text: string, level: int, children: list<array{id: string, text: string, level: int}>}>  $toc
     * @param  list<string>  $warnings
     */
    public function __construct(
        public string $html,
        public array $toc,
        public string $headingsText,
        public string $plainText,
        public int $computedReadTimeMin,
        public array $warnings = [],
    ) {}
}
