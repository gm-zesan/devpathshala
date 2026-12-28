# DevPathshala Architecture Spec: Laravel + Inertia SSR

Bangla developer learning platform for Laravel Rust, Laravel Go and shared Laravel PHP comparisons. Two surfaces: a public learning website and an authenticated admin panel under `/admin`.

## 1. Stack decision

| Layer | Choice | Why |
| --- | --- | --- |
| Backend | **Laravel 13** (current stable line; `laravel/framework` v13.49.0 released 22 Dec 2026, PHP ^8.3). Laravel 12 is acceptable if the Mac is pinned to it. | Newest supported line, satisfies "Laravel 11/12+". `inertiajs/inertia-laravel` v3.x supports Laravel `^11.35 \|^12.0 \|^13.0`. |
| Adapter | `inertiajs/inertia-laravel` ^3.0 (v3.8.0 current) | Official Laravel adapter, ships `inertia:start-ssr` / `inertia:stop-ssr`. |
| Frontend | **React 19 + TypeScript + Inertia React 3** (`@inertiajs/react` ^3, `@inertiajs/vite` ^3) | See rationale below. |
| Styling | **Tailwind CSS v4** via `@tailwindcss/vite`, CSS-first `@theme` tokens | Official starter kit default, no `tailwind.config.js` needed. |
| Build | Vite (the current React starter kit uses Vite+ / `vite-plus`; plain Vite is fine too) | Keep whatever the scaffold generates; do not fight it. |
| Database | **SQLite** (default) with **FTS5** search index | Zero-dependency, fast local start. Schema stays portable to MySQL/PostgreSQL later (search driver abstracted). |
| Markdown | `league/commonmark` (GFM tables, heading permalinks) + `symfony/yaml` for frontmatter + HTML sanitizer | Mature, server-side, deterministic output stored in DB. |
| Auth | Laravel session auth (React starter kit uses Fortify) + `is_admin` flag | Admin panel only; no public registration needed. |
| Tests | **Pest** feature tests | Required quality gate. |

### Why React instead of Vue
- The official Laravel React starter kit already ships React 19, TypeScript, Tailwind 4, Inertia 3 and SSR support, so scaffolding is one command.
- The interactive pieces (code comparison tabs with persisted language choice, copy buttons, client-only Mermaid, filterable Quick Tips hub, command-palette search) are component-state heavy; React + TypeScript gives typed Inertia page props end to end.
- Large ecosystem for accessible primitives (Radix UI / shadcn) if needed later.
- Vue would work equally well technically; React is the recommendation, not a hard constraint. Do not mix both.

## 2. Versions verified for this spec (28 Dec 2026, Asia/Dhaka)
- Laravel docs are on the 13.x line; React starter kit requires `laravel/framework ^13.17`, `inertiajs/inertia-laravel ^3.0`, PHP `^8.3`.
- Inertia SSR docs: SSR needs **Node.js 22+**; recommended setup uses the `@inertiajs/vite` plugin; production runs `npm run build` (or `npm run build:ssr`) then `php artisan inertia:start-ssr`; Laravel posts pages to `http://127.0.0.1:13714` by default (`INERTIA_SSR_URL`).
- `config/inertia.php` in inertia-laravel 3.x uses `ssr.enabled` (env `INERTIA_SSR_ENABLED`, default true in the package config; the starter kit hardcodes `true`), `ssr.url`, optional `ssr.bundle`. The bundle is auto-detected from `bootstrap/ssr/ssr.js`, `bootstrap/ssr/app.js`, `bootstrap/ssr/ssr.mjs`, `bootstrap/ssr/app.mjs`.
- Page components live in `resources/js/pages` (lowercase) in the current starter kit.
- Always re-check `composer show laravel/framework inertiajs/inertia-laravel` and the installed `config/inertia.php` after scaffolding; follow the installed files if they differ from this spec.

## 3. Inertia SSR configuration

### 3.1 Scaffold
```bash
laravel new devpathshala --react        # or: laravel new devpathshala, then pick React starter kit
cd devpathshala
npm install
composer require pestphp/pest pestphp/pest-plugin-laravel --dev --with-all-dependencies
php artisan pest:install
composer require league/commonmark symfony/yaml symfony/html-sanitizer
npm install mermaid
```
If the installer is non-interactive flags differ, use the prompts and choose: React, TypeScript, Pest.

### 3.2 `vite.config.ts`
Keep the generated plugins and make sure `inertia()` from `@inertiajs/vite` is present. Explicit SSR options are optional:

```ts
import inertia from '@inertiajs/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig } from 'vite'; // or from 'vite-plus' if the scaffold uses Vite+

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            refresh: true,
        }),
        inertia({
            ssr: {
                entry: 'resources/js/ssr.tsx',
                port: 13714,
                host: '127.0.0.1',
            },
        }),
        react(),
        tailwindcss(),
    ],
});
```
If the generated config imports from `vite-plus` and uses `lazyPlugins`, keep that style and only add the `inertia({ ssr: ... })` options.

### 3.3 `package.json` scripts
```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build && vite build --ssr",
    "build:ssr": "vite build && vite build --ssr",
    "types:check": "tsc --noEmit"
  }
}
```
(Use `vp` instead of `vite` if the scaffold uses Vite+.)

### 3.4 `resources/js/app.tsx` (client hydration)
```tsx
import { createInertiaApp } from '@inertiajs/react';
import { hydrateRoot } from 'react-dom/client';
import PublicLayout from '@/layouts/public-layout';
import AdminLayout from '@/layouts/admin-layout';

const appName = import.meta.env.VITE_APP_NAME || 'DevPathshala';

void createInertiaApp({
    title: (title) => (title ? `${title} | ${appName}` : appName),
    resolve: (name) => {
        const pages = import.meta.glob<{ default: React.ComponentType }>('./pages/**/*.tsx', { eager: true });
        return pages[`./pages/${name}.tsx`];
    },
    setup({ el, App, props }) {
        hydrateRoot(el, <App {...props} />);
    },
    layout: (name) => (name.startsWith('admin/') || name.startsWith('auth/') ? AdminLayout : PublicLayout),
    progress: { color: '#0f766e' },
});
```
Notes:
- In Inertia 3 the Vite plugin can reuse `app.tsx` for SSR, so a separate `ssr.tsx` is optional. We still provide an explicit `ssr.tsx` because it makes the SSR path obvious and testable.
- `resolve` must return the page module consistently on client and server; match whatever the scaffold generates.
- Anything touching `window`, `document`, `localStorage` or Mermaid must run inside `useEffect`, never during render, or SSR will crash.

### 3.5 `resources/js/ssr.tsx`
```tsx
import { createInertiaApp } from '@inertiajs/react';
import createServer from '@inertiajs/react/server';
import ReactDOMServer from 'react-dom/server';
import PublicLayout from '@/layouts/public-layout';
import AdminLayout from '@/layouts/admin-layout';

const appName = import.meta.env.VITE_APP_NAME || 'DevPathshala';

createServer((page) =>
    createInertiaApp({
        page,
        render: ReactDOMServer.renderToString,
        title: (title) => (title ? `${title} | ${appName}` : appName),
        resolve: (name) => {
            const pages = import.meta.glob<{ default: React.ComponentType }>('./pages/**/*.tsx', { eager: true });
            return pages[`./pages/${name}.tsx`];
        },
        setup: ({ App, props }) => <App {...props} />,
        layout: (name) => (name.startsWith('admin/') || name.startsWith('auth/') ? AdminLayout : PublicLayout),
    }),
);
```

### 3.6 `config/inertia.php`
Publish if missing: `php artisan vendor:publish --provider="Inertia\ServiceProvider"`.

```php
'ssr' => [
    'enabled' => (bool) env('INERTIA_SSR_ENABLED', true),
    'url' => env('INERTIA_SSR_URL', 'http://127.0.0.1:13714'),
    'throw_on_error' => (bool) env('INERTIA_SSR_THROW_ON_ERROR', false),
],

'pages' => [
    'paths' => [resource_path('js/pages')],
    'extensions' => ['tsx', 'ts'],
],
```

`.env` and `.env.example`:
```dotenv
APP_NAME=DevPathshala
APP_LOCALE=bn
INERTIA_SSR_ENABLED=true
INERTIA_SSR_URL=http://127.0.0.1:13714
KB_PATH=kb
```

### 3.7 Running SSR
- Development: `composer run dev` (Laravel server + Vite). With the `@inertiajs/vite` plugin, dev SSR is served by Vite; no separate Node SSR process is needed.
- Production-like check: `npm run build && php artisan inertia:start-ssr`, then `php artisan serve`. Stop with `php artisan inertia:stop-ssr`.
- Verify SSR really rendered: `curl -s http://127.0.0.1:8000/laravel-rust/routing-for-laravel-developers | grep -c 'DeshCourier'` must be > 0 in the raw HTML, and `<title>`, meta description, canonical and JSON-LD must be present in the raw HTML.
- Production: run the SSR process under a supervisor (systemd, Supervisor, or Laravel Cloud) and restart it after each deploy because it caches the bundle in memory.
- If SSR fails, Inertia falls back to client rendering. Listen to `Inertia\Ssr\SsrRenderFailed` and log it; in CI set `INERTIA_SSR_THROW_ON_ERROR=true` to catch failures.

### 3.8 Head and SEO with SSR
- Use Inertia's `<Head>` component in each page for `<title>`, meta description, canonical, OpenGraph and Twitter tags. These are rendered into the SSR HTML.
- JSON-LD: render `<script type="application/ld+json">` from the server through the root Blade view (`resources/views/app.blade.php`) using a page prop, because crawlers and validators read the initial HTML:
```blade
@if (! empty($page['props']['seo']['jsonLd']))
    <script type="application/ld+json">{!! json_encode($page['props']['seo']['jsonLd'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) !!}<\/script>
@endif
```
`JSON_HEX_TAG` prevents `</script>` injection. JSON-LD is generated by the app, never from raw user input.
- Set `<html lang="bn">` in `app.blade.php`.

## 4. Repository layout (Laravel side)

```text
app/
  Actions/Kb/
    SyncKnowledgeBase.php          orchestrates a full sync, returns SyncReport DTO
    ParseMarkdownFile.php          frontmatter + body -> ParsedArticle DTO
    RenderArticleHtml.php          Markdown -> safe HTML, callouts, code tabs, mermaid placeholders, link rewriting
    BuildTableOfContents.php       headings -> TOC JSON
    RewriteInternalLinks.php
    UpdateSearchIndex.php          SQLite FTS5 upsert/delete
    InvalidateKbCache.php
    UpdateArticleMetadata.php      admin edits (status, ordering, SEO overrides)
    TriggerSyncFromAdmin.php
  Console/Commands/
    KbSyncCommand.php              php artisan kb:sync
    KbValidateCommand.php          php artisan kb:validate (dry run)
  Data/
    ParsedArticle.php              readonly DTO
    RenderedArticle.php            readonly DTO
    SyncReport.php                 readonly DTO
    SeoData.php                    readonly DTO
  Enums/
    Track.php  ContentType.php  Difficulty.php  ArticleStatus.php  SyncStatus.php
  Http/
    Controllers/
      HomeController.php
      TrackController.php
      ArticleController.php
      QuickTipController.php
      SearchController.php
      SitemapController.php
      Admin/
        DashboardController.php
        ArticleController.php
        QuickTipController.php
        TrackController.php
        ModuleController.php
        SyncController.php
        SearchHealthController.php
        PreviewController.php
    Middleware/
      EnsureUserIsAdmin.php
      HandleInertiaRequests.php
    Requests/
      SearchRequest.php
      QuickTipFilterRequest.php
      Admin/
        UpdateArticleRequest.php
        UpdateArticleStatusRequest.php
        ReorderModulesRequest.php
        ReorderLessonsRequest.php
        TriggerSyncRequest.php
        PreviewMarkdownRequest.php
  Models/
    Track.php  Module.php  Lesson.php  Article.php  ArticleSource.php  Tag.php  SyncRun.php  User.php
  Policies/
    ArticlePolicy.php
  Services/Kb/
    FrontmatterValidator.php
    ContentRepository.php          reads kb/content and kb/data
    SearchService.php
    SeoService.php
    NavigationService.php
config/kb.php
kb/                                copied from handoff (content/ + data/)
routes/web.php
tests/Feature/...
```

## 5. Database schema

All migrations reversible, with indexes on lookup columns.

### `tracks`
| column | type | notes |
| --- | --- | --- |
| id | bigint pk | |
| slug | string unique | `laravel-rust`, `laravel-go`, `shared` |
| title_en, title_bn | string | |
| description_bn | text nullable | |
| sort_order | unsigned int | |
| is_visible | boolean default true | |
| timestamps | | |

### `modules`
| column | type | notes |
| --- | --- | --- |
| id | bigint pk | |
| track_id | fk tracks cascade | index |
| module_key | string | e.g. `rust-core`; unique together with track_id |
| slug | string | |
| title_en, title_bn | string | |
| sort_order | unsigned int | admin can reorder |
| timestamps | | |

### `lessons` (curriculum placements, including planned ones)
| column | type | notes |
| --- | --- | --- |
| id | bigint pk | |
| module_id | fk modules cascade | |
| group_key | string nullable | quick tip group, e.g. `tips-cli` |
| group_title_bn | string nullable | |
| article_id | fk articles nullable nullOnDelete | null for planned lessons |
| lesson_key | string | inventory id, e.g. `tip-which-laravel` |
| title_en, title_bn | string | |
| content_type | string | |
| kind | string nullable | `guide`, `tip-anchor`, `hub-page` |
| curriculum_status | string | `verified` or `planned` |
| sort_order | unsigned int | |
| timestamps | | |

A separate `lessons` table keeps planned lessons (no Markdown yet) visible in the sidebar as "শীঘ্রই আসছে" without fake article rows.

### `articles` (guides, start-here, cheat sheets, CLI references, quick tips)
| column | type | notes |
| --- | --- | --- |
| id | bigint pk | |
| slug | string unique | |
| source_path | string unique | e.g. `content/guide/routing-for-laravel-developers.md` |
| track | string index | enum cast |
| content_type | string index | enum cast |
| category | string index | |
| difficulty | string index | enum cast |
| status | string index | enum cast (from frontmatter) |
| admin_status_override | string nullable | optional admin override, wins over `status` |
| title_bn, title_en | string | |
| summary_bn | text | |
| framework_version | string nullable | |
| verified_at | date nullable | |
| content_updated_at | date nullable | from `updated_at` |
| read_time_min | unsigned smallint | author value |
| computed_read_time_min | unsigned smallint | computed |
| prerequisites | json | slug array |
| frontmatter | json | full raw frontmatter |
| markdown_body | longtext | raw body (for admin preview and re-render) |
| html | longtext | sanitized rendered HTML |
| toc | json | `[{ id, text, level, children: [...] }]` |
| headings_text | text | plain headings for search |
| plain_text | longtext | stripped body for search snippets |
| content_hash | string(64) index | sha256 of file, drives idempotency |
| sort_order | unsigned int default 0 | |
| is_listed | boolean default true | admin can hide from listings |
| seo_title, seo_description | string nullable | admin overrides |
| synced_at | timestamp nullable | |
| timestamps | | |

Effective public status = `admin_status_override ?? status`; public when it is `verified` or `published`.

### `article_sources`
`id, article_id fk cascade, label, url, kind nullable, sort_order`

### `tags` and `article_tag`
`tags: id, slug unique, name`; pivot `article_tag(article_id, tag_id)` with composite primary key.

### `sync_runs`
| column | type |
| --- | --- |
| id | bigint pk |
| trigger | string (`cli`, `admin`) |
| triggered_by | fk users nullable |
| status | string (`running`, `success`, `failed`) |
| files_seen, created_count, updated_count, unchanged_count, removed_count, warning_count, error_count | unsigned int |
| warnings, errors | json |
| output | text nullable |
| started_at, finished_at | timestamps |
| duration_ms | unsigned int |

### `article_search` (SQLite FTS5 virtual table)
```sql
CREATE VIRTUAL TABLE article_search USING fts5(
  slug UNINDEXED,
  title_bn,
  title_en,
  summary_bn,
  headings_text,
  tags,
  plain_text,
  tokenize = 'unicode61 remove_diacritics 0'
);
```
Created in a migration with `DB::statement`. Keep the FTS rowid equal to `articles.id`. Only public articles are indexed.

### `users`
Add `is_admin` boolean default false.

## 6. Enums (backed string enums)

```php
<?php

declare(strict_types=1);

namespace App\Enums;

enum Track: string
{
    case LaravelRust = 'laravel-rust';
    case LaravelGo = 'laravel-go';
    case Shared = 'shared';

    public function labelBn(): string
    {
        return match ($this) {
            self::LaravelRust => 'Laravel Rust',
            self::LaravelGo => 'Laravel Go',
            self::Shared => 'শেয়ার্ড: Rust, Go আর PHP',
        };
    }
}
```

- `ContentType`: all 17 values from the content contract, with `isQuickTip(): bool`.
- `Difficulty`: `Beginner`, `Intermediate`, `Advanced`, with `labelBn()` (`শুরুর স্তর`, `মধ্যম`, `অ্যাডভান্সড`).
- `ArticleStatus`: `Draft`, `Review`, `Verified`, `Published`, `NeedsUpdate`, with `isPublic(): bool` true for `Verified` and `Published`.
- `SyncStatus`: `Running`, `Success`, `Failed`.

Models cast enum columns in the `casts()` method.

## 7. `kb:sync` pipeline

```text
php artisan kb:sync {--dry-run} {--strict} {--force} {--prune}
```

```mermaid
flowchart TD
    A[kb/content and kb/data files] --> B[ContentRepository reads files]
    B --> C[ParseMarkdownFile: YAML frontmatter and body]
    C --> D{FrontmatterValidator}
    D -- errors --> X[Abort: keep previous DB, log sync_runs failed]
    D -- ok --> E[Compare sha256 with articles.content_hash]
    E -- unchanged and not forced --> F[Skip render]
    E -- new or changed --> G[RenderArticleHtml: CommonMark, callouts, highlight, compare tabs, mermaid, links, sanitize]
    G --> H[BuildTableOfContents and reading time]
    H --> I[Upsert articles, sources, tags in a DB transaction]
    F --> J[Sync tracks, modules, lessons from navigation.json and tracks.json]
    I --> J
    J --> K[UpdateSearchIndex FTS5]
    K --> L[InvalidateKbCache: navigation, home, sitemap, article caches]
    L --> M[Write sync_runs report]
```

Rules:
- **Idempotent:** running twice with no file changes produces 0 created, 0 updated, N unchanged, and identical DB rows (except the new `sync_runs` record).
- **Atomic:** all DB writes inside one transaction. On validation failure nothing changes.
- **Hash:** sha256 of the full file. `--force` re-renders everything (use after renderer changes).
- **Removed files:** by default mark the article `draft` and unlist it, record a warning. With `--prune`, delete it.
- **Admin overrides:** admin edits to `admin_status_override`, `sort_order`, `is_listed`, `seo_title`, `seo_description` and module/lesson ordering are preserved across syncs. Content fields always come from Markdown.
- **Navigation:** `navigation.json` defines order and planned lessons. Verified lessons link to articles by slug.
- **Quick tips order:** from `quick-tips.json` `order`.
- `kb:validate` runs the same checks without writing.
- Admin trigger runs the same `SyncKnowledgeBase` action synchronously (23 to a few hundred files is fast). Move to a queued job only if sync time grows past a few seconds.

## 8. Rendering details
- CommonMark with `GithubFlavoredMarkdownExtension`, heading ids from a custom slugger supporting Bangla, `html_input => 'strip'`, `allow_unsafe_links => false`.
- Post-process the HTML (DOMDocument or targeted processing on the rendered output) to:
  1. Convert alert blockquotes into callouts.
  2. Group consecutive `php`/`rust`/`go` code blocks into comparison groups.
  3. Replace `mermaid` code blocks with escaped `<figure class="mermaid-diagram">`.
  4. Add language labels and copy-button hooks (`data-copy-code`) to code blocks.
  5. Wrap tables in `.table-scroll`.
  6. Rewrite `/content/<type>/<slug>.md` links.
- Sanitize final HTML with an allow-list that permits `class`, `id`, `data-*`, `role`, `aria-*` on the generated elements.
- Code highlighting at sync time. If a Node Shiki helper is used, call it once per sync with a JSON payload on stdin and read highlighted HTML from stdout; cache by code hash. A pure PHP highlighter is acceptable if it supports `rust`, `php`, `go` and `bash`.

## 9. Public routes

| Method | URI | Name | Controller | Inertia page |
| --- | --- | --- | --- | --- |
| GET | `/` | `home` | HomeController | `public/home` |
| GET | `/tracks/{track}` | `tracks.show` | TrackController | `public/tracks/show` |
| GET | `/tips` | `tips.index` | QuickTipController@index | `public/tips/index` |
| GET | `/tips/{article:slug}` | `tips.show` | QuickTipController@show | `public/tips/show` |
| GET | `/search` | `search` | SearchController | `public/search` |
| GET | `/sitemap.xml` | `sitemap` | SitemapController | XML response |
| GET | `/robots.txt` | `robots` | closure or controller | text |
| GET | `/{track}/{article:slug}` | `articles.show` | ArticleController | `public/articles/show` |

- Constrain `{track}` with `whereIn('track', ['laravel-rust', 'laravel-go', 'shared'])`. Register the article route last.
- Article route returns 404 if the article does not belong to that track, is a quick tip, or is not public.
- Unknown URLs render an Inertia `errors/not-found` page with HTTP 404 (Bangla message and search box).

Shared props (`HandleInertiaRequests::share`): `appName`, `auth.user` (only id, name, is_admin), `navigation` (cached curriculum tree with verified/planned status), `tracks` summary, `flash`.

## 10. Admin panel (`/admin`)

Middleware: `auth` + `admin` (`EnsureUserIsAdmin`), plus `noindex` robots meta on all admin pages.

| Method | URI | Name | Purpose |
| --- | --- | --- | --- |
| GET | `/admin` | `admin.dashboard` | Metrics: counts by track/type/status, last sync, warnings, search index health |
| GET | `/admin/articles` | `admin.articles.index` | Filter by track, type, status, difficulty, search |
| GET | `/admin/articles/{article}` | `admin.articles.show` | Metadata, sources, versions, rendered preview |
| GET | `/admin/articles/{article}/edit` | `admin.articles.edit` | Edit overrides |
| PUT | `/admin/articles/{article}` | `admin.articles.update` | Save overrides (Form Request) |
| PATCH | `/admin/articles/{article}/status` | `admin.articles.status` | Set/clear status override |
| GET | `/admin/quick-tips` | `admin.quick-tips.index` | Quick tip list and status |
| GET | `/admin/tracks` | `admin.tracks.index` | Tracks and modules |
| PATCH | `/admin/modules/reorder` | `admin.modules.reorder` | Module ordering |
| PATCH | `/admin/lessons/reorder` | `admin.lessons.reorder` | Lesson ordering |
| GET | `/admin/sync` | `admin.sync.index` | Sync status and log list |
| POST | `/admin/sync` | `admin.sync.store` | Trigger `kb:sync` (rate limited) |
| GET | `/admin/sync/{syncRun}` | `admin.sync.show` | One sync log with warnings/errors |
| POST | `/admin/preview` | `admin.preview` | Render Markdown from `kb/content` with the same pipeline |
| GET | `/admin/search-health` | `admin.search-health` | FTS row count vs public article count, sample queries |

Admin never treats database copies of Markdown bodies as source of truth. Body edits happen in Git-tracked files; the admin manages metadata, visibility and ordering, and previews.

Creating the first admin: an Artisan command `php artisan devpathshala:make-admin {email}` that sets `is_admin = true` (creates the user with a password prompt if missing). No public registration link to admin.

## 11. Caching
- `Cache::rememberForever('kb:navigation', ...)`, `kb:home`, `kb:sitemap`, `kb:article:{slug}`, `kb:tips:{filter-hash}`.
- `InvalidateKbCache` clears these at the end of a successful sync and after admin metadata changes. Prefer cache tags if the store supports them; otherwise keep an explicit key list.
- Default cache store can be `database` or `file`.

## 12. Search (Bangla + English)
- SQLite FTS5 over `title_bn`, `title_en`, `summary_bn`, `headings_text`, `tags`, `plain_text` with column weights via `bm25(article_search, 0, 10, 8, 5, 4, 3, 1)`.
- Query sanitization: split user input into tokens, strip FTS operators, append `*` for prefix matching, join with spaces. Use bound parameters only.
- Normalize Unicode to NFC for both indexed text and queries (Bangla nukta forms).
- Filters: `track`, `content_type`, `difficulty`.
- Endpoint returns JSON for the command palette and an Inertia page for `/search?q=`.
- Rate limit suggestions (`throttle:60,1`).
- Hide search result pages from indexing (`noindex`).

## 13. SEO
- Per page: title, meta description (`summary_bn`), canonical URL, `og:title`, `og:description`, `og:type=article`, `og:locale=bn_BD`, `og:url`, Twitter card.
- JSON-LD `TechArticle` for articles and tips: `headline`, `description`, `inLanguage: "bn"`, `dateModified`, `author`/`publisher` Organization "DevPathshala", `proficiencyLevel`. Plus `BreadcrumbList`.
- `sitemap.xml` lists home, track pages, public articles, tips hub and public tips with `lastmod`. Cached, invalidated on sync.
- `robots.txt` allows all, disallows `/admin`, points to sitemap.

## 14. Laravel best practices checklist
- `declare(strict_types=1);` in every PHP file under `app/`, `database/`, `routes/`, `tests/`.
- `Model::shouldBeStrict(! app()->isProduction());` in `AppServiceProvider::boot`.
- Thin controllers; validation and authorization in Form Requests; logic in Actions/Services; readonly DTOs in `app/Data`.
- Explicit `$fillable`, `casts()` method, eager loading, selected columns on listings.
- `config('kb.path')` instead of `env()` outside config files.
- `vendor/bin/pint` for formatting.

## 15. Pest test plan

| File | Covers |
| --- | --- |
| `tests/Feature/Public/HomeTest.php` | home 200, Inertia component `public/home`, track summaries |
| `tests/Feature/Public/ArticleShowTest.php` | article 200, props include `html`, `toc`, `sources`, `frameworkVersion`, wrong track 404, draft 404, unknown slug 404 |
| `tests/Feature/Public/QuickTipsTest.php` | hub 200, category filter, tip show, non-tip slug on `/tips` 404 |
| `tests/Feature/Public/SearchTest.php` | Bangla query, English query, prefix, filters, empty query, injection-like input safe |
| `tests/Feature/Public/SeoTest.php` | sitemap XML lists public URLs only, robots.txt, JSON-LD present in initial HTML |
| `tests/Feature/Public/SsrPropsTest.php` | initial HTML response contains `data-page` and server props; with SSR bundle present, rendered markup contains article text |
| `tests/Feature/Kb/KbSyncTest.php` | sync imports 23 files, second run unchanged (idempotent), changed file updates, invalid frontmatter aborts, callouts rendered, compare tabs grouped, mermaid placeholder, internal links rewritten, FTS populated |
| `tests/Feature/Admin/AdminAuthTest.php` | guest redirected to login, non-admin 403, admin 200 |
| `tests/Feature/Admin/AdminArticlesTest.php` | list, filter, update overrides, status override, validation errors |
| `tests/Feature/Admin/AdminSyncTest.php` | trigger sync creates `sync_runs` row, log viewer shows it |
| `tests/Feature/Admin/AdminOrderingTest.php` | reorder modules/lessons persists and survives re-sync |

Use `RefreshDatabase`, sync from the real `kb/` folder or a fixture copy under `tests/Fixtures/kb`.

## 16. Deployment notes
- Node.js 22+ on the server for SSR.
- Build: `composer install --no-dev --optimize-autoloader && npm ci && npm run build && php artisan migrate --force && php artisan kb:sync && php artisan optimize`.
- Run `php artisan inertia:start-ssr` as a managed process.
