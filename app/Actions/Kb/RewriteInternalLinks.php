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
            $resolvedMatch = $this->matchInternalTarget($href);

            if ($resolvedMatch !== null) {
                [$slug, $fragment, $isQuickTipHint] = $resolvedMatch;
                $target = $articleLookup[$slug] ?? null;

                if ($target !== null && $target['is_public']) {
                    $resolvedUrl = ($isQuickTipHint || $target['content_type'] === 'quick-tip')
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

    /**
     * @return array{0: string, 1: string, 2: bool}|null
     */
    private function matchInternalTarget(string $href): ?array
    {
        if (preg_match('~^/(?:content|bn|en)/([^/]+)/([a-z0-9-]+)\.md(#.*)?$~', $href, $matches) === 1) {
            return [$matches[2], $matches[3] ?? '', $matches[1] === 'quick-tip'];
        }

        if (preg_match('~^/(?:en/)?(?:tracks|learn)/(?:laravel-rust|laravel-go|shared)/([a-z0-9-]+)(#.*)?$~', $href, $matches) === 1) {
            return [$matches[1], $matches[2] ?? '', false];
        }

        if (preg_match('~^/(?:en/)?guides/([a-z0-9-]+)(#.*)?$~', $href, $matches) === 1) {
            return [$matches[1], $matches[2] ?? '', false];
        }

        if (preg_match('~^/(?:en/)?(?:laravel-rust|laravel-go|shared)/([a-z0-9-]+)(#.*)?$~', $href, $matches) === 1) {
            return [$matches[1], $matches[2] ?? '', false];
        }

        if (preg_match('~^/(?:en/)?tips/([a-z0-9-]+)(#.*)?$~', $href, $matches) === 1) {
            return [$matches[1], $matches[2] ?? '', true];
        }

        return null;
    }
}
