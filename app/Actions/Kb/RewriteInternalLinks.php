<?php

declare(strict_types=1);

namespace App\Actions\Kb;

use DOMDocument;
use DOMElement;
use DOMXPath;

class RewriteInternalLinks
{
    /**
     * @param  array<string, array{track: string, content_type: string, is_public: bool}>  $articleLookup
     * @return list<string> Warnings generated for non-public or unresolvable internal links
     */
    public function execute(DOMDocument $dom, DOMXPath $xpath, array $articleLookup, string $sourcePath = '', string $locale = 'bn'): array
    {
        $warnings = [];
        $links = $xpath->query('//div[@id="__root__"]//a[@href]');
        if ($links === false) {
            return $warnings;
        }

        $linkNodes = [];
        foreach ($links as $link) {
            if ($link instanceof DOMElement) {
                $linkNodes[] = $link;
            }
        }

        $prefix = $locale === 'en' ? '/en' : '';

        foreach ($linkNodes as $link) {
            $href = trim($link->getAttribute('href'));

            if (preg_match('~^/(?:content|bn|en)/([^/]+)/([a-z0-9-]+)\.md(#.*)?$~', $href, $matches) === 1) {
                $type = $matches[1];
                $slug = $matches[2];
                $fragment = $matches[3] ?? '';

                $target = $articleLookup[$slug] ?? null;
                if ($target !== null && $target['is_public']) {
                    $resolvedUrl = ($type === 'quick-tip' || $target['content_type'] === 'quick-tip')
                        ? "{$prefix}/tips/{$slug}{$fragment}"
                        : "{$prefix}/{$target['track']}/{$slug}{$fragment}";
                    $link->setAttribute('href', $resolvedUrl);
                } else {
                    $label = $sourcePath !== '' ? "{$sourcePath}: " : '';
                    $warnings[] = "{$label}Unlinked non-public or missing internal target '{$slug}' ({$href}).";

                    $textNode = $dom->createTextNode($link->textContent);
                    $link->parentNode?->replaceChild($textNode, $link);
                }

                continue;
            }

            if (str_starts_with($href, 'http://') || str_starts_with($href, 'https://')) {
                $existingRel = array_filter(explode(' ', $link->getAttribute('rel')));
                if (! in_array('noopener', $existingRel, true)) {
                    $existingRel[] = 'noopener';
                }
                $link->setAttribute('rel', implode(' ', $existingRel));
            }
        }

        return $warnings;
    }
}
