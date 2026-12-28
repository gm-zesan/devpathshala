<?php

declare(strict_types=1);

namespace App\Services\Kb;

class CodeHighlighter
{
    /**
     * @var array<string, string>
     */
    private const LANGUAGE_LABELS = [
        'php' => 'Laravel PHP',
        'rust' => 'Laravel Rust',
        'go' => 'Laravel Go',
        'bash' => 'Bash',
        'sh' => 'Shell',
        'powershell' => 'PowerShell',
        'ini' => 'INI',
        'toml' => 'TOML',
        'json' => 'JSON',
        'sql' => 'SQL',
        'yaml' => 'YAML',
        'yml' => 'YAML',
        'dockerfile' => 'Dockerfile',
        'env' => '.env',
        'cron' => 'Cron',
        'text' => 'Text',
    ];

    /**
     * @var array<string, list<string>>
     */
    private const KEYWORDS = [
        'rust' => [
            'as', 'async', 'await', 'break', 'const', 'continue', 'crate', 'dyn',
            'else', 'enum', 'extern', 'false', 'fn', 'for', 'if', 'impl', 'in',
            'let', 'loop', 'match', 'mod', 'move', 'mut', 'pub', 'ref', 'return',
            'self', 'Self', 'static', 'struct', 'super', 'trait', 'true', 'type',
            'unsafe', 'use', 'where', 'while',
        ],
        'php' => [
            'abstract', 'and', 'array', 'as', 'break', 'callable', 'case', 'catch',
            'class', 'clone', 'const', 'continue', 'declare', 'default', 'do',
            'echo', 'else', 'elseif', 'empty', 'enum', 'extends', 'false', 'final',
            'finally', 'fn', 'for', 'foreach', 'function', 'global', 'if',
            'implements', 'include', 'instanceof', 'interface', 'isset', 'list',
            'match', 'namespace', 'new', 'null', 'or', 'private', 'protected',
            'public', 'readonly', 'require', 'return', 'self', 'static', 'switch',
            'throw', 'trait', 'true', 'try', 'unset', 'use', 'var', 'while', 'yield',
        ],
        'go' => [
            'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else',
            'fallthrough', 'false', 'for', 'func', 'go', 'goto', 'if', 'import',
            'interface', 'map', 'nil', 'package', 'range', 'return', 'select',
            'struct', 'switch', 'true', 'type', 'var',
        ],
        'bash' => [
            'case', 'do', 'done', 'elif', 'else', 'esac', 'export', 'fi', 'for',
            'function', 'if', 'in', 'local', 'return', 'then', 'until', 'while',
        ],
        'powershell' => [
            'begin', 'break', 'catch', 'continue', 'else', 'elseif', 'end', 'false',
            'for', 'foreach', 'function', 'if', 'in', 'param', 'return', 'switch',
            'throw', 'true', 'try', 'while',
        ],
        'sql' => [
            'ADD', 'ALL', 'ALTER', 'AND', 'AS', 'ASC', 'BY', 'CASCADE', 'CREATE',
            'DEFAULT', 'DELETE', 'DESC', 'DROP', 'EXISTS', 'FOREIGN', 'FROM',
            'GROUP', 'IF', 'IN', 'INDEX', 'INNER', 'INSERT', 'INTO', 'IS', 'JOIN',
            'KEY', 'LEFT', 'LIMIT', 'NOT', 'NULL', 'ON', 'OR', 'ORDER', 'PRIMARY',
            'REFERENCES', 'SELECT', 'SET', 'TABLE', 'UNIQUE', 'UPDATE', 'VALUES',
            'WHERE',
        ],
    ];

    /**
     * @var array<string, list<string>>
     */
    private const TYPES = [
        'rust' => [
            'bool', 'char', 'f32', 'f64', 'i8', 'i16', 'i32', 'i64', 'i128', 'isize',
            'str', 'u8', 'u16', 'u32', 'u64', 'u128', 'usize', 'String', 'Vec',
            'Option', 'Result', 'Some', 'None', 'Ok', 'Err', 'Box', 'Arc', 'Rc',
            'Params', 'Query', 'Valid', 'Form', 'Json', 'Response', 'Redirect',
            'Router', 'Application', 'ApplicationBuilder', 'Request', 'Next',
            'Authenticated', 'Model', 'HasMany', 'HasOne', 'BelongsTo', 'BelongsToMany',
            'DateTime', 'Utc', 'Uuid', 'Carbon', 'Inertia', 'Schema', 'Blueprint',
        ],
        'php' => [
            'int', 'float', 'string', 'bool', 'array', 'object', 'void', 'mixed',
            'never', 'iterable', 'callable', 'Route', 'Request', 'Response', 'Model',
            'Schema', 'Blueprint', 'DB', 'Auth', 'Gate', 'Hash', 'Carbon', 'Collection',
            'RedirectResponse', 'JsonResponse', 'Builder', 'FormRequest',
        ],
        'go' => [
            'bool', 'byte', 'complex64', 'complex128', 'error', 'float32', 'float64',
            'int', 'int8', 'int16', 'int32', 'int64', 'rune', 'string', 'uint',
            'uint8', 'uint16', 'uint32', 'uint64', 'uintptr', 'any', 'context',
        ],
    ];

    public function labelFor(string $language): string
    {
        $normalized = strtolower(trim($language));

        if ($normalized === '') {
            return 'Code';
        }

        return self::LANGUAGE_LABELS[$normalized] ?? strtoupper($normalized);
    }

    public function highlight(string $code, string $language): string
    {
        $lang = strtolower(trim($language));

        if ($lang === '' || $lang === 'text' || $lang === 'plaintext') {
            return $this->escape($code);
        }

        $pattern = $this->patternFor($lang);
        if ($pattern === null) {
            return $this->escape($code);
        }

        $keywords = array_flip(self::KEYWORDS[$lang] ?? []);
        $types = array_flip(self::TYPES[$lang] ?? []);

        $result = '';
        $offset = 0;
        $length = strlen($code);

        while ($offset < $length && preg_match($pattern, $code, $matches, PREG_OFFSET_CAPTURE, $offset) === 1) {
            $matchOffset = (int) $matches[0][1];
            $matchText = $matches[0][0];

            if ($matchOffset > $offset) {
                $result .= $this->escape(substr($code, $offset, $matchOffset - $offset));
            }

            $tokenClass = $this->classifyMatch($matches, $lang, $keywords, $types);
            if ($tokenClass !== null) {
                $result .= '<span class="'.$tokenClass.'">'.$this->escape($matchText).'</span>';
            } else {
                $result .= $this->escape($matchText);
            }

            $offset = $matchOffset + strlen($matchText);
        }

        if ($offset < $length) {
            $result .= $this->escape(substr($code, $offset));
        }

        return $result;
    }

    private function patternFor(string $lang): ?string
    {
        return match ($lang) {
            'rust', 'php', 'go' => '/(?P<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/|#\[[^\]]*\]|#[^\n]*)|(?P<string>"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\')|(?P<variable>\$[A-Za-z_][A-Za-z0-9_]*)|(?P<macro>[a-zA-Z_][a-zA-Z0-9_]*!)|(?P<number>\b0[xXbBoO][0-9a-fA-F_]+|\b\d[\d_]*(?:\.[\d_]+)?)|(?P<ident>\b[A-Za-z_][A-Za-z0-9_]*\b)/',
            'bash', 'sh', 'powershell' => '/(?P<comment>#[^\n]*)|(?P<string>"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\')|(?P<variable>\$\{?[A-Za-z_][A-Za-z0-9_]*\}?)|(?P<flag>(?<!\S)--?[A-Za-z0-9][A-Za-z0-9_-]*)|(?P<number>\b\d+(?:\.\d+)?\b)|(?P<ident>\b[A-Za-z_][A-Za-z0-9_-]*\b)/',
            'ini', 'toml', 'env' => '/(?P<comment>[;#][^\n]*)|(?P<section>^\[[^\]]+\])|(?P<string>"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\')|(?P<key>^[A-Za-z0-9_.-]+(?=\s*=))|(?P<number>\b\d+(?:\.\d+)?\b)/m',
            'dockerfile' => '/(?P<comment>#[^\n]*)|(?P<keyword>\b(?:FROM|RUN|CMD|LABEL|EXPOSE|ENV|ADD|COPY|ENTRYPOINT|VOLUME|USER|WORKDIR|ARG|ONBUILD|STOPSIGNAL|HEALTHCHECK|SHELL|AS)\b)|(?P<string>"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\')|(?P<variable>\$\{?[A-Za-z_][A-Za-z0-9_]*\}?)/',
            'cron' => '/(?P<comment>#[^\n]*)|(?P<number>(?:\*\/\d+|\b\d+\b|\*))/',
            'json' => '/(?P<key>"(?:\\\\.|[^"\\\\])*"(?=\s*:))|(?P<string>"(?:\\\\.|[^"\\\\])*")|(?P<keyword>\b(?:true|false|null)\b)|(?P<number>-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)/',
            'sql' => '/(?P<comment>--[^\n]*|\/\*[\s\S]*?\*\/)|(?P<string>\'(?:\'\'|[^\'\\\\])*\')|(?P<number>\b\d+(?:\.\d+)?\b)|(?P<ident>\b[A-Za-z_][A-Za-z0-9_]*\b)/',
            default => null,
        };
    }

    /**
     * @param  array<int|string, array{0: string, 1: int}>  $matches
     * @param  array<string, int>  $keywords
     * @param  array<string, int>  $types
     */
    private function classifyMatch(array $matches, string $lang, array $keywords, array $types): ?string
    {
        if (isset($matches['comment']) && $matches['comment'][1] !== -1) {
            $text = $matches['comment'][0];
            if (($lang === 'rust' || $lang === 'php') && str_starts_with($text, '#[')) {
                return 'hl-attribute';
            }

            if ($lang === 'php' && str_starts_with($text, '#') && ! str_starts_with($text, '#[')) {
                return 'hl-comment';
            }

            return 'hl-comment';
        }

        if (isset($matches['section']) && $matches['section'][1] !== -1) {
            return 'hl-attribute';
        }

        if (isset($matches['key']) && $matches['key'][1] !== -1) {
            return 'hl-attribute';
        }

        if (isset($matches['string']) && $matches['string'][1] !== -1) {
            return 'hl-string';
        }

        if (isset($matches['variable']) && $matches['variable'][1] !== -1) {
            return 'hl-variable';
        }

        if (isset($matches['flag']) && $matches['flag'][1] !== -1) {
            return 'hl-attribute';
        }

        if (isset($matches['macro']) && $matches['macro'][1] !== -1) {
            return 'hl-macro';
        }

        if (isset($matches['keyword']) && $matches['keyword'][1] !== -1) {
            return 'hl-keyword';
        }

        if (isset($matches['number']) && $matches['number'][1] !== -1) {
            return 'hl-number';
        }

        if (isset($matches['ident']) && $matches['ident'][1] !== -1) {
            $ident = $matches['ident'][0];
            $lookup = $lang === 'sql' ? strtoupper($ident) : $ident;

            if (isset($keywords[$lookup])) {
                return 'hl-keyword';
            }

            if (isset($types[$ident])) {
                return 'hl-type';
            }
        }

        return null;
    }

    private function escape(string $text): string
    {
        return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
