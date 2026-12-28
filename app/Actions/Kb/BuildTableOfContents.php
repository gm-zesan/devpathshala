<?php

declare(strict_types=1);

namespace App\Actions\Kb;

use DOMDocument;
use DOMElement;
use DOMXPath;

class BuildTableOfContents
{
    /**
     * Mutates heading elements in-place to attach unique Bangla-safe IDs,
     * and returns structured TOC + plain headings text.
     *
     * @return array{
     *     toc: list<array{id: string, text: string, level: int, children: list<array{id: string, text: string, level: int}>}>,
     *     headingsText: string
     * }
     */
    public function execute(DOMDocument $dom, DOMXPath $xpath): array
    {
        $nodes = $xpath->query('//div[@id="__root__"]//h2 | //div[@id="__root__"]//h3');
        if ($nodes === false) {
            return ['toc' => [], 'headingsText' => ''];
        }

        $usedIds = [];
        /** @var list<array{id: string, text: string, level: int, children: list<array{id: string, text: string, level: int}>}> $toc */
        $toc = [];
        $headingTexts = [];
        $currentH2Index = null;

        foreach ($nodes as $node) {
            if (! $node instanceof DOMElement) {
                continue;
            }

            $text = trim(preg_replace('/\s+/u', ' ', $node->textContent) ?? '');
            if ($text === '') {
                continue;
            }

            $baseId = $this->slugifyHeading($text);
            $id = $baseId;
            $suffix = 2;
            while (isset($usedIds[$id])) {
                $id = "{$baseId}-{$suffix}";
                $suffix++;
            }
            $usedIds[$id] = true;

            $node->setAttribute('id', $id);
            $headingTexts[] = $text;

            $level = $node->tagName === 'h2' ? 2 : 3;
            if ($level === 2) {
                $toc[] = [
                    'id' => $id,
                    'text' => $text,
                    'level' => 2,
                    'children' => [],
                ];
                $currentH2Index = count($toc) - 1;
            } elseif ($currentH2Index !== null) {
                $children = $toc[$currentH2Index]['children'];
                $children[] = [
                    'id' => $id,
                    'text' => $text,
                    'level' => 3,
                ];
                $toc[$currentH2Index]['children'] = $children;
            } else {
                $toc[] = [
                    'id' => $id,
                    'text' => $text,
                    'level' => 3,
                    'children' => [],
                ];
            }
        }

        return [
            'toc' => $toc,
            'headingsText' => implode(' ', $headingTexts),
        ];
    }

    private function slugifyHeading(string $text): string
    {
        $lower = mb_strtolower($text, 'UTF-8');
        $slug = preg_replace('/[^\p{L}\p{N}\p{M}]+/u', '-', $lower) ?? '';
        $slug = trim($slug, '-');

        return $slug !== '' ? $slug : 'section';
    }
}
