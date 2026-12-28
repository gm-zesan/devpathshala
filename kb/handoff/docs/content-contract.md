# DevPathshala Content Contract (Markdown + YAML)

This document is the contract between the Bangla knowledgebase authors and the Laravel app. Git-tracked Markdown files with YAML frontmatter are the **single source of truth**. The database is a derived, rebuildable index produced by `php artisan kb:sync`.

- Content lives in the Laravel repo at `kb/content/<content-type>/<slug>.md`.
- Metadata lives at `kb/data/tracks.json`, `kb/data/navigation.json`, `kb/data/quick-tips.json`, `kb/data/content-manifest.json`.
- Batch 1 ships **23 verified files**: 2 `start-here`, 3 `guide`, 1 `cheat-sheet`, 1 `cli-reference`, 16 `quick-tip`.

## 1. Folder structure

```text
kb/
  content/
    start-here/        getting-started-with-laravel-rust.md, rust-basics-for-laravel-developers.md
    guide/             routing-for-laravel-developers.md, typed-models-for-eloquent-developers.md,
                       migrations-and-the-database-in-laravel-rust.md
    cheat-sheet/       php-to-laravel-rust-cheat-sheet.md
    cli-reference/     laravel-rust-cli-cheat-sheet.md
    quick-tip/         tip-*.md (16 files in Batch 1)
    comparison/        (future batches)
    project-tutorial/  (future batches)
    benchmark/         (future batches)
    upgrade-guide/     (future batches)
  data/
    tracks.json
    navigation.json
    quick-tips.json
    content-manifest.json
```

Rules:
- The folder name MUST equal the file's `content_type` frontmatter value.
- The file name (without `.md`) MUST equal the `slug` frontmatter value.
- Slugs are globally unique across all folders and content types.
- Quick tip slugs always start with `tip-`.

## 2. YAML frontmatter

Every Batch 1 file has exactly these 17 keys:

| Key | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | string | yes | Stable kebab-case id, equal to `slug` in Batch 1. |
| `slug` | string | yes | URL slug, `^[a-z0-9]+(-[a-z0-9]+)*$`. |
| `title_bn` | string | yes | Bangla title, English tech terms kept in English. |
| `title_en` | string | yes | English reference title, used for English search and SEO fallback. |
| `summary_bn` | string | yes | 1 to 2 sentence Bangla summary for cards, search snippets, meta description. |
| `content_type` | enum | yes | See ContentType enum below. |
| `track` | enum | yes | `laravel-rust`, `laravel-go`, `shared`. |
| `category` | string | yes | Topic bucket, e.g. `routing`, `models`, `database`, `cli`. Used by Quick Tips filters. |
| `tags` | string[] | yes | Lowercase keywords. Usually kebab-case, but `+` is allowed (e.g. `n+1`). |
| `difficulty` | enum | yes | `beginner`, `intermediate`, `advanced`. |
| `framework_version` | string | yes | Version the article was verified against, e.g. `0.7.0`. Shown as the verified-version badge. |
| `verified_at` | date | yes | `YYYY-MM-DD` of the last primary-source verification. |
| `read_time_min` | int | yes | Author estimate. `kb:sync` also computes its own reading time and stores both. |
| `prerequisites` | string[] | yes (may be empty) | Slugs that should be learned first. May reference planned lessons. |
| `updated_at` | date | yes | `YYYY-MM-DD`. |
| `status` | enum | yes | `draft`, `review`, `verified`, `published`, `needs-update`. Batch 1 is all `verified`. |
| `sources` | object[] | yes | `{ label, url, kind }`, `kind` is one of `official-docs`, `github`, `registry`, `release-notes`, `reference-site`, `community`, `benchmark`. |

Optional keys allowed for future batches (all ignored safely if absent): `summary_en`, `module`, `keywords_bn`, `keywords_en`, `next`, `related`, `laravel_equivalent`, `verified_versions`, `published_at`, `verification`, `reference_url`, `seo`.

Example (structure only):

```yaml
---
id: "routing-for-laravel-developers"
slug: "routing-for-laravel-developers"
title_bn: "..."
title_en: "..."
summary_bn: "..."
content_type: "guide"
track: "laravel-rust"
category: "routing"
tags: ["routing", "typed-params"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 8
prerequisites: ["getting-started-with-laravel-rust", "rust-basics-for-laravel-developers"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Routing"
    url: "https://laravel.com/rust/docs/routing"
    kind: "official-docs"
---
```

### Schema note
The earlier `schemas/article-frontmatter.schema.json` (inventory phase) sets `additionalProperties: false` and does not list `verified_at`, and its tag pattern rejects `n+1`. The real Batch 1 files use `verified_at` in all 23 files and the tag `n+1` in `tip-no-lazy-loading`. **This contract wins:** `verified_at` is required, `+` is allowed in tags, and unknown keys are a sync warning, not a failure. Ship an updated schema as `kb/schemas/article-frontmatter.schema.json` reflecting this.

### Enum values

- `Track`: `laravel-rust`, `laravel-go`, `shared`
- `ContentType`: `start-here`, `guide`, `project-tutorial`, `project-ideas`, `comparison`, `quick-tip`, `benchmark`, `cheat-sheet`, `cli-reference`, `docs-map`, `faq`, `upgrade-guide`, `migration-guide`, `explainer`, `reference`, `news-release`, `troubleshooting`
- `Difficulty`: `beginner`, `intermediate`, `advanced`
- `ArticleStatus`: `draft`, `review`, `verified`, `published`, `needs-update`

Public visibility: an article is public when its status is `verified` or `published`. `draft`, `review` and `needs-update` are visible only in the admin panel (and admin preview).

## 3. Public URLs

| Content | URL |
| --- | --- |
| Home | `/` |
| Track overview | `/tracks/{track}` |
| Article (any non tip type) | `/{track}/{slug}` e.g. `/laravel-rust/routing-for-laravel-developers` |
| Quick Tips hub | `/tips` |
| Quick tip | `/tips/{slug}` e.g. `/tips/tip-bind-by-slug` |
| Search | `/search?q=` |
| Sitemap | `/sitemap.xml` |

## 4. Markdown conventions

### 4.1 Headings
- The body starts with exactly one `# H1` (the article title). The reader page may render the frontmatter `title_bn` as the page H1 and skip the body H1 to avoid duplicates.
- `##` sections feed the sticky Table of Contents; `###` become nested TOC items. `####` and deeper are not in the TOC.
- `kb:sync` generates stable heading anchor ids. Bangla headings keep Bangla characters in ids (URL-encoded in links). Duplicate headings get `-2`, `-3` suffixes.

### 4.2 Callouts (GitHub alert syntax)
A callout is a blockquote whose first line is a marker:

```markdown
> [!TIP]
> Short practical advice.

> [!WARNING]
> A production gotcha or breaking difference.

> [!NOTE]
> Version or verification context.
```

Rendering: `<aside class="callout callout-tip" role="note">` with a Bangla label and icon:
- `[!TIP]` label `টিপস`
- `[!WARNING]` label `সতর্কতা`
- `[!NOTE]` label `জেনে রাখো`
- Also support `[!IMPORTANT]` (label `গুরুত্বপূর্ণ`) and `[!CAUTION]` (label `সাবধান`) for future batches.

Batch 1 uses 12 TIP, 11 WARNING and 7 NOTE callouts. The marker line itself is removed from output.

### 4.3 Code blocks and comparison tabs
- Fenced code blocks always declare a language: `php`, `rust`, `go`, `bash`, `powershell`, `ini`, `json`, `toml`, `mermaid`.
- Syntax highlighting is done **at sync time on the server** (Shiki via a Node helper, or a PHP highlighter such as `tempest/highlight`), producing HTML with light and dark themes. Never ship the highlighter to the browser for article bodies.
- **Comparison tabs:** two or more consecutive fenced blocks whose languages are in {`php`, `rust`, `go`}, separated only by blank lines, form one comparison group. Example pattern in Batch 1:

~~~markdown
```php
// Laravel PHP - routes/web.php
...
```

```rust
// Laravel Rust (v0.7.0) - src/routes/web.rs
...
```
~~~

- Sync wraps the group in `<div class="code-compare" data-code-compare>` with one `<section data-lang="php" data-label="Laravel PHP">`, `<section data-lang="rust" data-label="Laravel Rust">`, `<section data-lang="go" data-label="Laravel Go">`.
- Without JavaScript and in SSR output, all panels are visible and stacked with their labels (good for SEO and no-JS readers). After hydration, React turns the group into accessible tabs (`role="tablist"`), remembers the chosen language in `localStorage` (`devpathshala:code-lang`), and adds a copy button per panel.
- A single `php`/`rust`/`go` block, or a block of another language, renders as a normal code block with a language label and copy button.
- `bash`, `powershell`, `ini` blocks are never part of comparison groups.

### 4.4 Mermaid diagrams
- Diagrams are fenced blocks with language `mermaid` (7 in Batch 1).
- Sync outputs `<figure class="mermaid-diagram"><pre class="mermaid">{escaped source}</pre></figure>`. The source is HTML-escaped.
- Mermaid renders **client-side only** after hydration (dynamic `import('mermaid')`), with `securityLevel: 'strict'` and theme following light/dark mode. During SSR the escaped source stays in a styled `<pre>` so layout does not jump badly; reserve min-height.
- If Mermaid fails to parse, keep the source visible and log a console warning; never blank the page.

### 4.5 Tables
- GitHub-flavored Markdown tables are used for PHP vs Rust mapping tables. Wrap every table in `<div class="table-scroll">` so wide tables scroll horizontally on mobile without breaking the page.

### 4.6 Internal links
Batch 1 articles link to the next lesson with source-relative paths:

```text
/content/<content-type>/<slug>.md
```

There are 7 such links (the "পরবর্তী ধাপ" next-lesson links). `kb:sync` MUST rewrite them:
- `/content/quick-tip/<slug>.md` becomes `/tips/<slug>`
- `/content/<other-type>/<slug>.md` becomes `/{track-of-target}/{slug}`
- If the target slug does not exist or is not public, keep the text but render it as plain text (no link) and record a warning in the sync log.

External links (`https://...`) open normally; add `rel="noopener"` and keep them in the same tab unless configured otherwise.

### 4.7 Bangla prose rules
- Natural Bangla using তুমি. Code, CLI commands, file names and standard dev terms stay in English.
- **Zero em-dashes (U+2014) and zero en-dashes (U+2013) in Bangla prose.** Use a comma, colon, or parentheses instead. `kb:sync --strict` fails on either character outside fenced code blocks.
- No raw HTML in Markdown. The renderer runs with `html_input: strip` (or escapes HTML) and the output passes through an allow-list sanitizer.

## 5. Data files

### `tracks.json`
`{ project, generated_at, generated_from, tracks: [{ order, slug, track, title_en, title_bn, description_bn, url, module_count, lesson_count, verified_lesson_count, planned_lesson_count, verified_content_files, verified_article_files, verified_quick_tip_files, framework_versions_verified }] }`

Note: lesson counts follow the curriculum tree placement. The 16 Quick Tips are placed under the `shared` track module `quick-tips`, while their frontmatter `track` is `laravel-rust`. `verified_content_files` counts by frontmatter `track`.

### `navigation.json`
`{ project, generated_at, status_legend, url_rules, tracks: [{ order, track, slug, title_en, title_bn, lesson_count, verified_count, modules: [{ order, module_id, slug, title_en, title_bn, verified_count, total_count, lessons?: Lesson[], groups?: [{ order, group_id, title_en, title_bn, lessons: Lesson[] }] }] }] }`

`Lesson`: `{ order, id, slug, title_en, title_bn, content_type, kind, category?, difficulty?, prerequisites?, status: "verified" | "planned", content_path?, url?, read_time_min?, framework_version? }`

- `verified`: Bangla Markdown exists and is verified. Link it.
- `planned`: mapped topic without Bangla content yet. Show disabled with a "শীঘ্রই আসছে" label, `url` is `null`.
- `laravel-rust-on-github` appears in both the Laravel Rust and Shared tracks on purpose.
- Hub pages (`kind: "hub-page"`: benchmarks, releases, stats, news, resources) are planned placeholders, not articles.

### `quick-tips.json`
`{ project, generated_at, verified_count, planned_count, groups: [{ order, group_id, category, title_en, title_bn, tip_ids, verified_tip_ids, planned_tip_ids }], tips: [{ order, id, slug, url, title_bn, title_en, summary_bn, track, category, group_id, group_order, order_in_group, tags, difficulty, framework_version, verified_at, read_time_min, status, related_guide, related_guide_status, sources, content_path, sha256 }] }`

### `content-manifest.json`
`{ project, generated_at, batch, file_count, files: [{ slug, content_type, track, status, path, url, sha256 }] }`. Used to detect accidental edits or missing files.

## 6. Sync validation rules (fail the sync, keep previous data)
1. Frontmatter parses and all required keys exist with valid enum values.
2. Folder equals `content_type`; filename equals `slug`; slugs unique.
3. Every internal `/content/...md` link and every `prerequisites` slug is either a known content slug or a known planned lesson id in `navigation.json`. Unknown references are errors; planned references are allowed (rendered unlinked).
4. Balanced code fences.
5. No em-dash or en-dash in prose (strict mode).
6. `navigation.json` verified lessons all have a content file; every content file appears in `navigation.json`.
