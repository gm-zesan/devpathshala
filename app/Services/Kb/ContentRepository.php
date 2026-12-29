<?php

declare(strict_types=1);

namespace App\Services\Kb;

use Illuminate\Support\Facades\File;
use RuntimeException;

class ContentRepository
{
    public function __construct(
        private readonly ?string $basePath = null,
    ) {}

    public function basePath(): string
    {
        return rtrim($this->basePath ?? (string) config('kb.path', base_path('kb')), '/');
    }

    /**
     * @return list<string> Relative paths like bn/guide/routing-for-laravel-developers.md or en/...
     */
    public function listMarkdownFiles(): array
    {
        $files = [];
        $hasLocaleDirs = false;

        foreach (['bn', 'en'] as $localeDir) {
            $dir = $this->basePath().'/'.$localeDir;
            if (! File::isDirectory($dir)) {
                continue;
            }
            $hasLocaleDirs = true;
            foreach (File::allFiles($dir) as $file) {
                if ($file->getExtension() !== 'md') {
                    continue;
                }

                $relative = ltrim(str_replace($this->basePath(), '', $file->getPathname()), '/');
                $files[] = str_replace('\\', '/', $relative);
            }
        }

        if (! $hasLocaleDirs) {
            $contentDir = $this->basePath().'/content';
            if (File::isDirectory($contentDir)) {
                foreach (File::allFiles($contentDir) as $file) {
                    if ($file->getExtension() !== 'md') {
                        continue;
                    }

                    $relative = ltrim(str_replace($this->basePath(), '', $file->getPathname()), '/');
                    $files[] = str_replace('\\', '/', $relative);
                }
            }
        }

        sort($files);

        return $files;
    }

    public function readFile(string $relativePath): string
    {
        $fullPath = $this->basePath().'/'.ltrim($relativePath, '/');

        if (! File::isFile($fullPath)) {
            throw new RuntimeException("KB file not found: {$relativePath}");
        }

        return File::get($fullPath);
    }

    /**
     * @return array<string, mixed>
     */
    public function readJson(string $relativePath): array
    {
        $contents = $this->readFile($relativePath);
        $decoded = json_decode($contents, true, 512, JSON_THROW_ON_ERROR);

        if (! is_array($decoded)) {
            throw new RuntimeException("Invalid JSON object in {$relativePath}");
        }

        return $decoded;
    }
}
