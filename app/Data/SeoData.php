<?php

declare(strict_types=1);

namespace App\Data;

final readonly class SeoData
{
    /**
     * @param  array<string, string>  $alternates
     * @param  array<string, mixed>|list<array<string, mixed>>|null  $jsonLd
     */
    public function __construct(
        public string $title,
        public string $description,
        public string $canonical,
        public string $ogType = 'website',
        public string $robots = 'index, follow',
        public ?array $jsonLd = null,
        public array $alternates = [],
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'title' => $this->title,
            'description' => $this->description,
            'canonical' => $this->canonical,
            'ogType' => $this->ogType,
            'robots' => $this->robots,
            'jsonLd' => $this->jsonLd,
            'alternates' => $this->alternates,
        ];
    }
}
