<?php

declare(strict_types=1);

namespace App\Actions\Kb;

use App\Data\RenderedArticle;
use App\Services\Kb\CodeHighlighter;
use DOMDocument;
use DOMElement;
use DOMText;
use DOMXPath;
use League\CommonMark\Environment\Environment;
use League\CommonMark\Extension\CommonMark\CommonMarkCoreExtension;
use League\CommonMark\Extension\GithubFlavoredMarkdownExtension;
use League\CommonMark\MarkdownConverter;
use Normalizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;

class RenderArticleHtml
{
    /**
     * @var array<string, array<string, string>>
     */
    private const CALLOUT_LABELS = [
        'bn' => [
            'tip' => 'টিপস',
            'warning' => 'সতর্কতা',
            'note' => 'জেনে রাখো',
            'important' => 'গুরুত্বপূর্ণ',
            'caution' => 'সাবধান',
        ],
        'en' => [
            'tip' => 'Tip',
            'warning' => 'Warning',
            'note' => 'Note',
            'important' => 'Important',
            'caution' => 'Caution',
        ],
    ];

    /**
     * @var array<string, string>
     */
    private const COMPARE_LABELS = [
        'php' => 'Laravel PHP',
        'rust' => 'Laravel Rust',
        'go' => 'Laravel Go',
    ];

    private readonly MarkdownConverter $converter;

    private readonly HtmlSanitizer $sanitizer;

    public function __construct(
        private readonly CodeHighlighter $highlighter,
        private readonly BuildTableOfContents $tocBuilder,
        private readonly RewriteInternalLinks $linkRewriter,
    ) {
        $environment = new Environment([
            'html_input' => 'strip',
            'allow_unsafe_links' => false,
        ]);
        $environment->addExtension(new CommonMarkCoreExtension);
        $environment->addExtension(new GithubFlavoredMarkdownExtension);

        $this->converter = new MarkdownConverter($environment);

        $config = (new HtmlSanitizerConfig)
            ->allowSafeElements()
            ->allowRelativeLinks(true)
            ->allowLinkSchemes(['http', 'https', 'mailto'])
            ->allowElement('aside', ['class', 'role', 'data-callout'])
            ->allowElement('section', ['class', 'data-lang', 'data-label'])
            ->allowElement('figure', ['class'])
            ->allowElement('figcaption', ['class'])
            ->allowElement('button', ['type', 'class', 'aria-label', 'data-copy-code'])
            ->allowAttribute('class', '*')
            ->allowAttribute('id', '*')
            ->allowAttribute('role', '*')
            ->allowAttribute('aria-label', '*')
            ->allowAttribute('aria-hidden', '*')
            ->allowAttribute('data-callout', '*')
            ->allowAttribute('data-code-compare', '*')
            ->allowAttribute('data-code-block', '*')
            ->allowAttribute('data-lang', '*')
            ->allowAttribute('data-label', '*')
            ->allowAttribute('data-copy-code', '*')
            ->allowAttribute('rel', ['a'])
            ->withMaxInputLength(-1);

        $this->sanitizer = new HtmlSanitizer($config);
    }

    /**
     * @param  array<string, array{track: string, content_type: string, is_public: bool}>  $articleLookup
     */
    public function execute(
        string $markdownBody,
        array $articleLookup = [],
        string $sourcePath = '',
        bool $stripLeadingH1 = true,
        string $locale = 'bn',
    ): RenderedArticle {
        $body = str_replace(["\r\n", "\r"], "\n", $markdownBody);
        if ($stripLeadingH1) {
            $body = preg_replace('/\A\s*#\s+[^\n]+\n*/u', '', $body) ?? $body;
        }

        $rawHtml = $this->converter->convert($body)->getContent();

        $dom = new DOMDocument('1.0', 'UTF-8');
        $previousErrors = libxml_use_internal_errors(true);
        $dom->loadHTML(
            '<?xml encoding="utf-8" ?><div id="__root__">'.$rawHtml.'</div>',
            LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD,
        );
        libxml_clear_errors();
        libxml_use_internal_errors($previousErrors);

        $xpath = new DOMXPath($dom);

        $this->transformCallouts($dom, $xpath, $locale);
        $this->transformCodeBlocks($dom, $xpath);
        $this->wrapTables($dom, $xpath);

        $tocResult = $this->tocBuilder->execute($dom, $xpath);
        $linkWarnings = $this->linkRewriter->execute($dom, $xpath, $articleLookup, $sourcePath, $locale);

        $root = $dom->getElementById('__root__');
        $processedHtml = '';
        if ($root instanceof DOMElement) {
            foreach ($root->childNodes as $child) {
                $processedHtml .= $dom->saveHTML($child);
            }
        }

        $sanitizedHtml = $this->sanitizer->sanitize($processedHtml);

        $plainText = $this->extractPlainText($sanitizedHtml);
        $wordCount = $this->countWords($plainText);
        $computedReadTime = max(1, (int) ceil($wordCount / 180));

        return new RenderedArticle(
            html: $sanitizedHtml,
            toc: $tocResult['toc'],
            headingsText: $this->normalizeNfc($tocResult['headingsText']),
            plainText: $plainText,
            computedReadTimeMin: $computedReadTime,
            warnings: $linkWarnings,
        );
    }

    private function transformCallouts(DOMDocument $dom, DOMXPath $xpath, string $locale = 'bn'): void
    {
        $blockquotes = $xpath->query('//div[@id="__root__"]//blockquote');
        if ($blockquotes === false) {
            return;
        }

        $nodes = [];
        foreach ($blockquotes as $bq) {
            if ($bq instanceof DOMElement) {
                $nodes[] = $bq;
            }
        }

        foreach ($nodes as $blockquote) {
            $firstP = null;
            foreach ($blockquote->childNodes as $child) {
                if ($child instanceof DOMElement && $child->tagName === 'p') {
                    $firstP = $child;

                    break;
                }
            }

            if ($firstP === null) {
                continue;
            }

            $firstText = ltrim($firstP->textContent);
            if (preg_match('/^\[!(TIP|WARNING|NOTE|IMPORTANT|CAUTION)\](?:\s+|$)/i', $firstText, $match) !== 1) {
                continue;
            }

            $type = strtolower($match[1]);
            $resolvedLocale = $locale === 'en' ? 'en' : 'bn';
            $label = self::CALLOUT_LABELS[$resolvedLocale][$type] ?? ($resolvedLocale === 'en' ? 'Note' : 'নোট');

            $this->stripCalloutMarkerFromParagraph($firstP);
            if (trim($firstP->textContent) === '' && $firstP->getElementsByTagName('*')->length === 0) {
                $blockquote->removeChild($firstP);
            }

            $aside = $dom->createElement('aside');
            $aside->setAttribute('class', "callout callout-{$type}");
            $aside->setAttribute('role', 'note');
            $aside->setAttribute('data-callout', $type);

            $titleDiv = $dom->createElement('div');
            $titleDiv->setAttribute('class', 'callout-title');

            $labelSpan = $dom->createElement('span');
            $labelSpan->setAttribute('class', 'callout-label');
            $labelSpan->appendChild($dom->createTextNode($label));
            $titleDiv->appendChild($labelSpan);

            $aside->appendChild($titleDiv);

            $bodyDiv = $dom->createElement('div');
            $bodyDiv->setAttribute('class', 'callout-body');
            while ($blockquote->firstChild !== null) {
                $bodyDiv->appendChild($blockquote->firstChild);
            }
            $aside->appendChild($bodyDiv);

            $blockquote->parentNode?->replaceChild($aside, $blockquote);
        }
    }

    private function stripCalloutMarkerFromParagraph(DOMElement $paragraph): void
    {
        $firstChild = $paragraph->firstChild;
        if (! $firstChild instanceof DOMText) {
            return;
        }

        $updated = preg_replace('/^\s*\[!(TIP|WARNING|NOTE|IMPORTANT|CAUTION)\][ \t]*\n?/i', '', $firstChild->data) ?? $firstChild->data;
        $firstChild->data = ltrim($updated);

        while ($paragraph->firstChild instanceof DOMElement && $paragraph->firstChild->tagName === 'br') {
            $paragraph->removeChild($paragraph->firstChild);
        }
    }

    private function transformCodeBlocks(DOMDocument $dom, DOMXPath $xpath): void
    {
        $root = $dom->getElementById('__root__');
        if (! $root instanceof DOMElement) {
            return;
        }

        $this->processContainerCodeBlocks($dom, $root);
    }

    private function processContainerCodeBlocks(DOMDocument $dom, DOMElement $container): void
    {
        $children = [];
        foreach ($container->childNodes as $child) {
            $children[] = $child;
        }

        $i = 0;
        $count = count($children);

        while ($i < $count) {
            $node = $children[$i];

            if ($node instanceof DOMElement && $this->isPreCodeBlock($node)) {
                $lang = $this->extractCodeLanguage($node);

                if (isset(self::COMPARE_LABELS[$lang])) {
                    $group = [$node];
                    $groupLangs = [$lang => true];
                    $j = $i + 1;

                    while ($j < $count) {
                        $next = $children[$j];
                        if ($next instanceof DOMText && trim($next->data) === '') {
                            $j++;

                            continue;
                        }
                        if ($next instanceof DOMElement && $this->isPreCodeBlock($next)) {
                            $nextLang = $this->extractCodeLanguage($next);
                            if (isset(self::COMPARE_LABELS[$nextLang])) {
                                $group[] = $next;
                                $groupLangs[$nextLang] = true;
                                $j++;

                                continue;
                            }
                        }

                        break;
                    }

                    if (count($group) >= 2 && count($groupLangs) >= 2) {
                        $compareDiv = $this->buildCodeCompareGroup($dom, $group);
                        $container->replaceChild($compareDiv, $group[0]);

                        for ($k = $i + 1; $k < $j; $k++) {
                            if ($children[$k]->parentNode === $container) {
                                $container->removeChild($children[$k]);
                            }
                        }

                        $i = $j;

                        continue;
                    }
                }

                $replacement = $this->buildSingleCodeWrapper($dom, $node, $lang);
                $container->replaceChild($replacement, $node);
                $i++;

                continue;
            }

            if ($node instanceof DOMElement) {
                $this->processContainerCodeBlocks($dom, $node);
            }

            $i++;
        }
    }

    private function isPreCodeBlock(DOMElement $element): bool
    {
        if ($element->tagName !== 'pre') {
            return false;
        }

        foreach ($element->childNodes as $child) {
            if ($child instanceof DOMElement && $child->tagName === 'code') {
                return true;
            }
        }

        return false;
    }

    private function extractCodeLanguage(DOMElement $pre): string
    {
        foreach ($pre->childNodes as $child) {
            if ($child instanceof DOMElement && $child->tagName === 'code') {
                $class = $child->getAttribute('class');
                if (preg_match('/language-([a-zA-Z0-9_-]+)/', $class, $m) === 1) {
                    return strtolower($m[1]);
                }
            }
        }

        return '';
    }

    private function extractCodeText(DOMElement $pre): string
    {
        foreach ($pre->childNodes as $child) {
            if ($child instanceof DOMElement && $child->tagName === 'code') {
                return rtrim($child->textContent, "\r\n");
            }
        }

        return rtrim($pre->textContent, "\r\n");
    }

    /**
     * @param  list<DOMElement>  $group
     */
    private function buildCodeCompareGroup(DOMDocument $dom, array $group): DOMElement
    {
        $wrapper = $dom->createElement('div');
        $wrapper->setAttribute('class', 'code-compare');
        $wrapper->setAttribute('data-code-compare', '');

        foreach ($group as $pre) {
            $lang = $this->extractCodeLanguage($pre);
            $label = self::COMPARE_LABELS[$lang] ?? $this->highlighter->labelFor($lang);
            $rawCode = $this->extractCodeText($pre);

            $section = $dom->createElement('section');
            $section->setAttribute('class', 'code-compare-panel');
            $section->setAttribute('data-lang', $lang);
            $section->setAttribute('data-label', $label);

            $section->appendChild($this->buildCodeHeader($dom, $label));
            $section->appendChild($this->buildHighlightedPre($dom, $rawCode, $lang));

            $wrapper->appendChild($section);
        }

        return $wrapper;
    }

    private function buildSingleCodeWrapper(DOMDocument $dom, DOMElement $pre, string $lang): DOMElement
    {
        $rawCode = $this->extractCodeText($pre);

        if ($lang === 'mermaid') {
            $figure = $dom->createElement('figure');
            $figure->setAttribute('class', 'mermaid-diagram');

            $mermaidPre = $dom->createElement('pre');
            $mermaidPre->setAttribute('class', 'mermaid');
            $mermaidPre->appendChild($dom->createTextNode($rawCode));
            $figure->appendChild($mermaidPre);

            return $figure;
        }

        $label = $this->highlighter->labelFor($lang);
        $wrapper = $dom->createElement('div');
        $wrapper->setAttribute('class', 'code-block');
        $wrapper->setAttribute('data-code-block', '');
        if ($lang !== '') {
            $wrapper->setAttribute('data-lang', $lang);
        }

        $wrapper->appendChild($this->buildCodeHeader($dom, $label));
        $wrapper->appendChild($this->buildHighlightedPre($dom, $rawCode, $lang));

        return $wrapper;
    }

    private function buildCodeHeader(DOMDocument $dom, string $label): DOMElement
    {
        $header = $dom->createElement('div');
        $header->setAttribute('class', 'code-header');

        $langSpan = $dom->createElement('span');
        $langSpan->setAttribute('class', 'code-lang');
        $langSpan->appendChild($dom->createTextNode($label));
        $header->appendChild($langSpan);

        $copyButton = $dom->createElement('button');
        $copyButton->setAttribute('type', 'button');
        $copyButton->setAttribute('class', 'code-copy-btn');
        $copyButton->setAttribute('data-copy-code', '');
        $copyButton->setAttribute('aria-label', 'কোড কপি করো');
        $copyButton->appendChild($dom->createTextNode('কপি'));
        $header->appendChild($copyButton);

        return $header;
    }

    private function buildHighlightedPre(DOMDocument $dom, string $rawCode, string $lang): DOMElement
    {
        $pre = $dom->createElement('pre');
        $code = $dom->createElement('code');
        if ($lang !== '') {
            $code->setAttribute('class', "language-{$lang}");
        }

        $highlightedHtml = $this->highlighter->highlight($rawCode, $lang);
        $tempDom = new DOMDocument('1.0', 'UTF-8');
        $prev = libxml_use_internal_errors(true);
        $tempDom->loadHTML(
            '<?xml encoding="utf-8" ?><pre id="__hl__">'.$highlightedHtml.'</pre>',
            LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD,
        );
        libxml_clear_errors();
        libxml_use_internal_errors($prev);

        $container = $tempDom->getElementById('__hl__');
        if ($container instanceof DOMElement) {
            foreach ($container->childNodes as $child) {
                $code->appendChild($dom->importNode($child, true));
            }
        } else {
            $code->appendChild($dom->createTextNode($rawCode));
        }

        $pre->appendChild($code);

        return $pre;
    }

    private function wrapTables(DOMDocument $dom, DOMXPath $xpath): void
    {
        $tables = $xpath->query('//div[@id="__root__"]//table');
        if ($tables === false) {
            return;
        }

        $tableNodes = [];
        foreach ($tables as $table) {
            if ($table instanceof DOMElement) {
                $tableNodes[] = $table;
            }
        }

        foreach ($tableNodes as $table) {
            $parent = $table->parentNode;
            if ($parent instanceof DOMElement && str_contains($parent->getAttribute('class'), 'table-scroll')) {
                continue;
            }

            $scrollDiv = $dom->createElement('div');
            $scrollDiv->setAttribute('class', 'table-scroll');
            $parent?->replaceChild($scrollDiv, $table);
            $scrollDiv->appendChild($table);
        }
    }

    private function extractPlainText(string $html): string
    {
        $withoutButtons = preg_replace('/<button\b[^>]*>.*?<\/button>/is', ' ', $html) ?? $html;
        $stripped = strip_tags($withoutButtons);
        $decoded = html_entity_decode($stripped, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $collapsed = trim(preg_replace('/\s+/u', ' ', $decoded) ?? '');

        return $this->normalizeNfc($collapsed);
    }

    private function countWords(string $text): int
    {
        if ($text === '') {
            return 0;
        }

        $parts = preg_split('/\s+/u', $text, -1, PREG_SPLIT_NO_EMPTY);

        return is_array($parts) ? count($parts) : 0;
    }

    private function normalizeNfc(string $text): string
    {
        if (class_exists(Normalizer::class)) {
            $normalized = Normalizer::normalize($text, Normalizer::FORM_C);
            if (is_string($normalized)) {
                return $normalized;
            }
        }

        return $text;
    }
}
