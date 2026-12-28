# Prompt 01: Laravel + Inertia SSR Scaffold, Data Model, `kb:sync` and Pest Tests

Paste everything below this line into Antigravity, opened at the project folder `my-work/devpathshala`.

---

## Goal
Create the DevPathshala Laravel application foundation: Laravel (13, or 12 if pinned) + Inertia 3 + React 19 + TypeScript + Tailwind CSS v4 with **server-side rendering enabled**, the knowledgebase database schema, Eloquent models, backed enums, readonly DTOs, and an idempotent `php artisan kb:sync` command that imports the Bangla Markdown knowledgebase from `kb/content/` and `kb/data/`. Cover it with Pest feature tests. UI pages come in Prompt 02 and the admin panel in Prompt 03, so keep pages minimal placeholders here.

## Before you start
1. Read `AGENTS.md` (project rules), `kb/handoff/docs/architecture-spec.md` and `kb/handoff/docs/content-contract.md`. Follow them.
2. Work only inside this project folder. Never touch files outside it. Never delete unrelated files.
3. Check the environment: `php -v` (8.3+), `composer -V`, `node -v` (22+ required for Inertia SSR), `npm -v`, `laravel --version` if installed.
4. If the folder is empty, scaffold the app in it. If `kb/` already exists in the folder, scaffold into a temporary subfolder and move the generated files in without overwriting `kb/`. If the folder is not empty for another reason, stop and report.

## Step 1: Scaffold
```bash
laravel new devpathshala        # choose: React starter kit, Pest
# or composer create-project laravel/react-starter-kit devpathshala
npm install
composer require league/commonmark symfony/yaml symfony/html-sanitizer
npm install mermaid
```
- If Pest is not installed: `composer require pestphp/pest pestphp/pest-plugin-laravel --dev --with-all-dependencies && php artisan pest:install`.
- Record installed versions: `composer show laravel/framework inertiajs/inertia-laravel`, `npm ls @inertiajs/react @inertiajs/vite react tailwindcss`.
- Set `APP_NAME=DevPathshala`, `APP_LOCALE=bn` in `.env` and `.env.example`. Keep SQLite as the default database.

## Step 2: Inertia SSR
- Ensure `@inertiajs/vite` plugin `inertia()` is in `vite.config.ts`. Optionally set `inertia({ ssr: { entry: 'resources/js/ssr.tsx', port: 13714, host: '127.0.0.1' } })`. Keep Vite+ (`vite-plus`, `lazyPlugins`) style if the scaffold uses it.
- Ensure the build script builds client and SSR bundles: `vite build && vite build --ssr` (or `vp build && vp build --ssr`).
- Create `resources/js/ssr.tsx` using `createServer` from `@inertiajs/react/server` and `ReactDOMServer.renderToString`, with the same page resolution and layout selection as `app.tsx`. See architecture spec section 3.5.
- In `resources/js/app.tsx`, hydrate with `hydrateRoot` when the page was server rendered (follow the scaffold's existing approach if it already hydrates correctly).
- `config/inertia.php`: `ssr.enabled` true (env `INERTIA_SSR_ENABLED`), `ssr.url` `http://127.0.0.1:13714`, pages path `resource_path('js/pages')`.
- `resources/views/app.blade.php`: `<html lang="bn">`, and JSON-LD output from `$page['props']['seo']['jsonLd']` using `json_encode(..., JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG)`.
- Verify: `npm run build && php artisan inertia:start-ssr` starts without error; `curl -s http://127.0.0.1:8000/` returns HTML containing rendered markup, not an empty root div. Stop SSR with `php artisan inertia:stop-ssr`.

## Step 3: Knowledgebase files
- The content package is at `kb/`: `kb/content/{start-here,guide,cheat-sheet,cli-reference,quick-tip}/*.md` (23 files) and `kb/data/{tracks,navigation,quick-tips,content-manifest}.json`.
- Add `config/kb.php`: `path` = `base_path(env('KB_PATH', 'kb'))`, plus `public_statuses` = `['verified', 'published']`.

## Step 4: Enums (`app/Enums/`)
- `Track`: `laravel-rust`, `laravel-go`, `shared`.
- `ContentType`: `start-here`, `guide`, `project-tutorial`, `project-ideas`, `comparison`, `quick-tip`, `benchmark`, `cheat-sheet`, `cli-reference`, `docs-map`, `faq`, `upgrade-guide`, `migration-guide`, `explainer`, `reference`, `news-release`, `troubleshooting`; add `isQuickTip(): bool`.
- `Difficulty`: `beginner`, `intermediate`, `advanced`.
- `ArticleStatus`: `draft`, `review`, `verified`, `published`, `needs-update`; add `isPublic(): bool`.
- `SyncStatus`: `running`, `success`, `failed`.

## Step 5: Migrations and models
Create tables exactly as described in architecture spec section 5: `tracks`, `modules`, `lessons`, `articles`, `article_sources`, `tags`, `article_tag`, `sync_runs`, the FTS5 virtual table `article_search`, and `users.is_admin`.
- Models: `Track`, `Module`, `Lesson`, `Article`, `ArticleSource`, `Tag`, `SyncRun`. Explicit `$fillable`, `casts()` with enums, typed relations.
- `Article` scopes: `scopePublic()` (effective status in public statuses), `scopeArticles()` (not quick tips), `scopeQuickTips()`. Accessor for effective status (`admin_status_override ?? status`) and public URL.
- In `AppServiceProvider::boot()`: `Model::shouldBeStrict(! app()->isProduction());`.

## Step 6: DTOs, services, actions
- Readonly DTOs in `app/Data/`: `ParsedArticle`, `RenderedArticle`, `SyncReport`, `SeoData`.
- `app/Services/Kb/ContentRepository`: list Markdown files, read JSON data files.
- `app/Services/Kb/FrontmatterValidator`: required keys, enum values, folder equals `content_type`, filename equals `slug`, unique slugs, references resolve (content slug or planned lesson id in `navigation.json`), balanced fences, no em-dash or en-dash in prose when `--strict`.
- Actions in `app/Actions/Kb/`: `ParseMarkdownFile`, `RenderArticleHtml`, `BuildTableOfContents`, `RewriteInternalLinks`, `UpdateSearchIndex`, `InvalidateKbCache`, `SyncKnowledgeBase`.
- Rendering requirements (content contract sections 4 and 6):
  - CommonMark + GFM tables; strip raw HTML; disallow unsafe links.
  - Callouts `> [!TIP]`, `> [!WARNING]`, `> [!NOTE]` (also `[!IMPORTANT]`, `[!CAUTION]`) become `<aside class="callout callout-tip|warning|note" role="note">` with Bangla labels.
  - Consecutive `php`/`rust`/`go` fences separated only by blank lines become `<div class="code-compare" data-code-compare>` with `<section data-lang="..." data-label="Laravel PHP|Laravel Rust|Laravel Go">`.
  - `mermaid` fences become `<figure class="mermaid-diagram"><pre class="mermaid">escaped source</pre></figure>`.
  - Server-side syntax highlighting for code blocks; language label and `data-copy-code` hook.
  - Tables wrapped in `<div class="table-scroll">`.
  - Heading ids for `##` and `###`, Bangla-safe, deduplicated; TOC JSON.
  - Rewrite `/content/quick-tip/<slug>.md` to `/tips/<slug>` and `/content/<type>/<slug>.md` to `/<track>/<slug>`; unlink targets that are not public and log a warning.
  - Sanitize final HTML with an allow-list that keeps `class`, `id`, `data-*`, `role`, `aria-*`.
  - Reading time: compute from plain text (about 180 words per minute), store alongside author `read_time_min`.

## Step 7: Artisan commands
- `php artisan kb:sync {--dry-run} {--strict} {--force} {--prune}` calling `SyncKnowledgeBase`:
  - Validate everything first; on errors write a failed `sync_runs` row and change nothing else.
  - Hash each file (sha256). Skip unchanged unless `--force`.
  - Upsert articles, sources, tags; sync tracks, modules, lessons (including planned lessons) from `tracks.json` and `navigation.json`; preserve admin overrides and ordering.
  - Update FTS5 for public articles; invalidate KB caches.
  - Print a summary table: seen, created, updated, unchanged, removed, warnings, errors. Record `sync_runs`.
  - Removed files: mark draft and unlist (or delete with `--prune`).
- `php artisan kb:validate {--strict}`: same checks, no writes, non-zero exit on errors.
- `php artisan devpathshala:make-admin {email}`: set `is_admin = true`, creating the user with a hidden password prompt if missing.

## Step 8: Minimal routes for testing
- `GET /` returns Inertia `public/home` with track summaries (placeholder UI is fine).
- `GET /{track}/{article:slug}` and `GET /tips/{article:slug}` return placeholder Inertia pages with props `article` (html, toc, sources, frameworkVersion, difficulty, status), 404 rules as in the spec.
- 404 responses render Inertia `errors/not-found`.

## Step 9: Pest tests (`RefreshDatabase`)
- `kb:sync` imports exactly 23 articles (7 articles + 16 quick tips), 3 tracks, and planned lessons from `navigation.json`.
- Running `kb:sync` twice: second run reports 0 created, 0 updated, 23 unchanged; row counts unchanged.
- Modifying a copied fixture file updates exactly one article.
- Invalid frontmatter (missing `slug` or bad enum) fails the sync and leaves previous data intact.
- Rendered HTML contains `callout-tip`, `callout-warning`, `callout-note`, `data-code-compare`, `mermaid-diagram`, and no `/content/` links remain.
- TOC JSON is non-empty for guides.
- FTS table row count equals public article count.
- Public routes return 200 with expected Inertia component and props (`assertInertia`); wrong track, draft article and unknown slug return 404.
- Home page initial HTML contains the Inertia `data-page` payload.

## Acceptance criteria
- [ ] App scaffolds and runs; SSR enabled and verified with `curl`.
- [ ] `declare(strict_types=1);` in all new PHP files; strict models enabled.
- [ ] Enums, Form Requests (where input exists), Actions, Services, DTOs in the specified folders.
- [ ] `php artisan migrate` and `php artisan kb:sync --strict` succeed; second sync is a no-op.
- [ ] `php artisan test` passes; `npm run types:check` and `npm run build` pass; Pint clean.
- [ ] Nothing outside the project folder changed; `kb/content` files unchanged.
- [ ] Final report: versions installed, files created, test results, SSR verification output, open issues.
