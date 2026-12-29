<?php

declare(strict_types=1);

namespace App\Actions\Kb;

use DateTimeInterface;
use RuntimeException;
use Symfony\Component\Yaml\Exception\ParseException;
use Symfony\Component\Yaml\Yaml;

class ParseMarkdownFile
{
    /**
     * @return array{
     *     frontmatter: array<string, mixed>,
     *     body: string,
     *     hash: string,
     *     locale: string,
     *     folderType: string,
     *     filenameSlug: string,
     *     sourcePath: string
     * }
     */
    public function extractRaw(string $relativePath, string $rawContents): array
    {
        $normalized = str_replace(["\r\n", "\r"], "\n", $rawContents);
        $hash = hash('sha256', $rawContents);

        if (! preg_match('/\A---\n(.*?)\n---\n?(.*)\z/s', $normalized, $matches)) {
            throw new RuntimeException("Missing or malformed YAML frontmatter in {$relativePath}");
        }

        try {
            $parsedYaml = Yaml::parse($matches[1]);
        } catch (ParseException $exception) {
            throw new RuntimeException(
                "YAML parse error in {$relativePath}: {$exception->getMessage()}",
                previous: $exception,
            );
        }

        if (! is_array($parsedYaml)) {
            throw new RuntimeException("Frontmatter must be a YAML mapping in {$relativePath}");
        }

        $frontmatter = $this->normalizeDates($parsedYaml);
        $parts = explode('/', ltrim($relativePath, '/'));
        $locale = $parts[0] === 'en' ? 'en' : 'bn';
        $folderType = count($parts) >= 3 ? $parts[1] : '';
        $filenameSlug = pathinfo($relativePath, PATHINFO_FILENAME);

        return [
            'frontmatter' => $frontmatter,
            'body' => ltrim($matches[2], "\n"),
            'hash' => $hash,
            'locale' => $locale,
            'folderType' => $folderType,
            'filenameSlug' => $filenameSlug,
            'sourcePath' => $relativePath,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function normalizeDates(array $data): array
    {
        foreach (['verified_at', 'updated_at', 'published_at'] as $dateKey) {
            if (! array_key_exists($dateKey, $data)) {
                continue;
            }

            $value = $data[$dateKey];
            if ($value instanceof DateTimeInterface) {
                $data[$dateKey] = $value->format('Y-m-d');
            } elseif (is_int($value)) {
                $data[$dateKey] = gmdate('Y-m-d', $value);
            }
        }

        return $data;
    }
}
