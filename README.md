# DevPathshala

**DevPathshala** is a Bangla developer learning platform and technical handbook built for PHP/Laravel developers transitioning to **Laravel Rust** and **Laravel Go**, powered by a Git-tracked Markdown knowledgebase and a **Laravel 13 + Inertia 3 (React 19, TypeScript, SSR)** web application.

> Markdown files in `kb/content/` and metadata in `kb/data/` act as the single source of truth, synced idempotently into SQLite (with FTS5 full-text search) via `php artisan kb:sync`.

---

## Key Features

### Public Learning Website (Inertia SSR)

- **Editorial Bangla Docs Experience**: Crisp neutral light/dark UI styled with self-hosted `Hind Siliguri`, `Noto Sans Bengali`, and `JetBrains Mono` fonts.
- **3-Column Reading Shell**: Sticky curriculum navigation sidebar, spacious reading column (`max-w-[740px]`), and sticky right-hand table of contents (`এই পাতায়`).
- **Curriculum Tracks & Content Types**: Supports `laravel-rust`, `laravel-go`, and `shared` tracks across `start-here`, `guide`, `cheat-sheet`, `cli-reference`, `comparison`, `project-tutorial`, and `quick-tip` content folders (`71` Markdown articles synced from `kb/content/`).
- **Developer-Handbook Craft**:
    - Comparative code tabs (e.g., PHP vs Rust / Go) with syntax highlighting and copy-to-clipboard support.
    - Sanitized HTML callouts (`[!TIP]`, `[!WARNING]`, `[!NOTE]`), structured source citations, and responsive Mermaid diagram rendering.
    - Clear separation between verified guides and upcoming planned lessons (`শীঘ্রই আসছে`).
- **Full-Text Search & Command Palette**: SQLite FTS5 search (`/search`), autocomplete suggestions (`/search/suggest`), and keyboard-accessible modal search.
- **SEO & Server-Side Rendering**: Server-side rendered metadata, Open Graph tags, JSON-LD structured data, `/sitemap.xml`, and `/robots.txt`.

### Knowledgebase Pipeline (`kb:sync`)

- **Hash-Based & Idempotent**: Computes SHA-256 content hashes so unchanged files are skipped and sync runs are repeatable without duplicate records.
- **Transactional Integrity**: Runs inside a database transaction; invalid frontmatter or strict validation failures abort cleanly without corrupting existing data.
- **Safe HTML Rendering**: Renders Bangla Markdown via `league/commonmark` and sanitizes output through `symfony/html-sanitizer` using an explicit allow-list.

### Admin Panel (`/admin`)

- **Dashboard**: Overview of published guides, Quick Tips, planned lessons, FTS5 search index health, and the latest `kb:sync` run.
- **Articles & Metadata Overrides**: Browse/filter articles, inspect parsed frontmatter and rendered Bangla previews, and manage status, visibility, display order, and SEO overrides without editing Markdown files directly.
- **Quick Tips Manager**: Category-grouped overview and filtering of all Quick Tips.
- **Track, Module & Lesson Ordering**: Reorder curriculum modules and lessons directly from `/admin/tracks` while preserving ordering across subsequent `kb:sync` runs.
- **KB Sync Manager**: Trigger knowledgebase syncs from the browser (with optional `force` / `prune` modes) and inspect per-run counts, warnings, and errors.
- **Live Markdown Preview**: Test Bangla Markdown rendering against the `kb:sync` pipeline in `/admin/preview`.
- **Search Index Health**: Compare FTS5 index counts against public articles, inspect mismatches, test Bangla/English sample queries, and trigger an index rebuild.

---

## Tech Stack

| Layer                 | Technologies                                                                                                                               |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Backend**           | PHP `^8.3`, Laravel `^13.17`, Laravel Fortify `^1.45`, Laravel Wayfinder `^0.1.14`                                                         |
| **Frontend**          | Inertia `^3.0` (`inertiajs/inertia-laravel` + `@inertiajs/react`), React `^19.2`, TypeScript `^5.7`, Tailwind CSS `^4.0`, Vite+ (`vp`)     |
| **Content & Search**  | `league/commonmark`, `symfony/yaml`, `symfony/html-sanitizer`, SQLite with FTS5                                                            |
| **UI & Typography**   | `@fontsource/hind-siliguri`, `@fontsource/noto-sans-bengali`, `@fontsource/jetbrains-mono`, Radix UI primitives, `lucide-react`, `mermaid` |
| **Quality & Testing** | Pest `^5.5`, Laravel Pint `^1.27`, PHPStan / Larastan `^3.9`, TypeScript (`tsc --noEmit`), Vite+ lint/format (`vp check`)                  |

---

## Project Structure

```text
devpathshala/
├── app/
│   ├── Actions/Kb/              # SyncKnowledgeBase, RenderArticleHtml, TOC, search indexing, reordering
│   ├── Console/Commands/        # kb:sync, kb:validate, devpathshala:make-admin
│   ├── Enums/                   # Track, ContentType, Difficulty, ArticleStatus, SyncStatus
│   ├── Http/
│   │   ├── Controllers/         # Public & Admin controllers
│   │   └── Requests/            # Form Requests (including Admin overrides)
│   ├── Models/                  # Track, Module, Lesson, Article, ArticleSource, Tag, SyncRun, User
│   └── Services/Kb/             # ContentRepository, FrontmatterValidator, SearchService, SeoService, etc.
├── database/
│   ├── migrations/              # Schema, indexes, and FTS5 tables
│   └── seeders/                 # DatabaseSeeder
├── kb/
│   ├── content/                 # Verified Bangla Markdown files grouped by content type
│   ├── data/                    # content-manifest.json, navigation.json, quick-tips.json, tracks.json
│   └── handoff/                 # Architecture specs, content contracts, and prompt docs
├── resources/
│   ├── css/app.css              # Tailwind v4 theme tokens, neutral palette, prose typography
│   └── js/
│       ├── app.tsx              # Inertia client entry
│       ├── ssr.tsx              # Inertia SSR entry
│       ├── components/          # Shared UI & kb/* components (headers, sidebar, TOC, callouts, code tabs)
│       └── pages/               # public/*, admin/*, auth/*, settings/*
├── routes/
│   ├── web.php                  # Public, Admin, Dashboard, Sitemap, and Robots routes
│   └── settings.php             # Profile, Security, and Appearance routes
└── tests/                       # Pest feature and unit test suites
```

---

## Getting Started

### Prerequisites

- **PHP 8.3+** (with `pdo_sqlite` and SQLite FTS5 support)
- **Composer**
- **Node.js 22+** and **npm**

### 1. Install Dependencies & Bootstrap Environment

You can run the bundled setup script:

```bash
composer setup
```

Or run each step manually:

```bash
composer install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate
npm install
```

Key environment variables in `.env`:

```dotenv
APP_NAME=DevPathshala
APP_URL=http://localhost:8000
APP_LOCALE=bn
DB_CONNECTION=sqlite
INERTIA_SSR_ENABLED=true
INERTIA_SSR_URL=http://127.0.0.1:13714
KB_PATH=kb
```

### 2. Sync the Knowledgebase

Validate and ingest all Markdown articles and curriculum JSON files into SQLite:

```bash
php artisan kb:validate
php artisan kb:sync
```

### 3. Create or Promote an Admin User

Use the interactive Artisan command to create a new admin user or grant `is_admin = true` to an existing user:

```bash
php artisan devpathshala:make-admin you@example.com
```

### 4. Build Assets & Run Locally

For frontend production + SSR bundles:

```bash
npm run build
```

To run the development server:

```bash
composer dev
```

To verify or run Inertia SSR locally in production-like mode:

```bash
npm run build:ssr
php artisan inertia:start-ssr
```

---

## Artisan Commands Reference

| Command                                                          | Description                                                                                                                            |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `php artisan kb:validate [--strict]`                             | Validates `kb/content` and `kb/data` without writing to the database (`--strict` fails on em-dash/en-dash characters in Bangla prose). |
| `php artisan kb:sync [--dry-run] [--strict] [--force] [--prune]` | Syncs all Markdown articles, tracks, modules, lessons, sources, and FTS5 search index into SQLite.                                     |
| `php artisan devpathshala:make-admin {email}`                    | Promotes an existing user to admin or creates a verified admin user interactively.                                                     |

---

## Route Overview

### Public Routes

- `GET /`: Homepage (track progress overview, latest verified guides, featured Quick Tips)
- `GET /tracks/{track}`: Track curriculum & module breakdown (`laravel-rust`, `laravel-go`, `shared`)
- `GET /{track}/{article:slug}`: Article / guide reader with curriculum sidebar & TOC
- `GET /tips`: Filterable Quick Tips hub
- `GET /tips/{article:slug}`: Single Quick Tip reader
- `GET /search` & `GET /search/suggest`: FTS5 search & typeahead suggestions
- `GET /sitemap.xml` & `GET /robots.txt`: Crawling & sitemap endpoints

### Authenticated & Admin Routes

- `GET /dashboard`: Redirects admin users directly to `/admin`
- `GET /admin`: Admin dashboard
- `GET /admin/articles` (`show`, `edit`, `update`, `status`): Article list and metadata/status override management
- `GET /admin/quick-tips`: Quick Tips manager
- `GET /admin/tracks` & `PATCH /admin/modules/reorder`, `/admin/lessons/reorder`: Track/module/lesson ordering
- `GET|POST /admin/sync` & `GET /admin/sync/{syncRun}`: Run and inspect `kb:sync` jobs
- `GET|POST /admin/preview`: Render and inspect Bangla Markdown
- `GET /admin/search-health` & `POST /admin/search-health/rebuild`: FTS5 health inspection and index rebuild
- `/settings/*`: Profile, Security, and Appearance settings

---

## Quality Checks & Testing

Run the full verification suite:

```bash
# Backend checks (Pint style check, Larastan static analysis, Pest test suite)
composer test

# Individual checks
composer lint:check
composer types:check
php artisan test

# Frontend checks (Vite+ lint/format, TypeScript typecheck, Client + SSR build)
npm run check
npm run types:check
npm run build
```

---

## License

This project is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).
