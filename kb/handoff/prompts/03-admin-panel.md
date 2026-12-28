# Prompt 03: DevPathshala Admin Panel (`/admin`)

Paste everything below this line into Antigravity. Requires Prompts 01 and 02 to be complete.

---

## Goal
Build an authenticated admin panel under `/admin` using Inertia (SSR routes) so G.M Zesan can monitor knowledgebase sync status, trigger `kb:sync`, inspect sync logs, manage tracks, modules, articles and quick tips metadata and publish/draft/verified status, preview rendered Bangla Markdown, view verification sources and versions, and inspect search index health.

## Before you start
1. Read `AGENTS.md`, architecture spec section 10, and the content contract.
2. Work only inside this project folder. Do not modify `kb/content`. Do not delete unrelated files.
3. Reuse the starter kit auth (login). Disable public registration if it is enabled, or keep it but never grant admin automatically.

## Authorization
- Migration added `users.is_admin` in Prompt 01. Middleware `EnsureUserIsAdmin` aliased as `admin`: guests redirect to login, authenticated non-admins get 403.
- `ArticlePolicy` for admin actions.
- All admin pages send `noindex, nofollow`.
- Admin user creation via `php artisan devpathshala:make-admin {email}`.

## Routes
Implement the admin route table from architecture spec section 10: dashboard, articles index/show/edit/update/status, quick tips index, tracks index, modules reorder, lessons reorder, sync index/store/show, preview, search health.

## Controllers, requests, actions
- Controllers under `app/Http/Controllers/Admin/`, thin.
- Form Requests under `app/Http/Requests/Admin/`:
  - `UpdateArticleRequest`: `seo_title` nullable string max 70, `seo_description` nullable string max 170, `sort_order` integer min 0, `is_listed` boolean.
  - `UpdateArticleStatusRequest`: `admin_status_override` nullable, `Rule::enum(ArticleStatus::class)`.
  - `ReorderModulesRequest` / `ReorderLessonsRequest`: array of ids with positions, all ids must exist.
  - `TriggerSyncRequest`: optional booleans `force`, `strict`.
  - `PreviewMarkdownRequest`: `article_id` exists, or `markdown` string max length.
  - Each request `authorize()` checks `$this->user()?->is_admin === true`.
- Actions: `UpdateArticleMetadata`, `TriggerSyncFromAdmin` (calls `SyncKnowledgeBase`, records `trigger = admin` and `triggered_by`), reorder actions.
- Rate limit `POST /admin/sync` (`throttle:6,1`).

## Pages (`resources/js/pages/admin/`) and layout (`admin-layout.tsx`)
- Sidebar: Dashboard, Articles, Quick Tips, Tracks & Modules, Sync, Search Health, "সাইট দেখো" link, logout.
- **Dashboard**: cards for total articles, quick tips, counts by status, counts by track, planned lessons count, last sync time (Asia/Dhaka display), last sync result, warnings count, search index health (FTS rows vs public articles).
- **Articles list**: table with title_bn, slug, track, type, category, difficulty, effective status, framework version, verified date, updated date; filters and search via query string; pagination.
- **Article detail**: all metadata, frontmatter JSON viewer, sources list with kind badges, rendered Bangla preview using the same reader styles as the public site (callouts, code tabs, Mermaid).
- **Article edit**: overrides only (status override with "frontmatter status" shown, SEO title/description, sort order, listed toggle). Explain in Bangla that body content is edited in the Markdown files and applied by sync.
- **Quick Tips**: same management filtered to quick tips, grouped by category.
- **Tracks & Modules**: track list, modules with lesson counts, drag or up/down ordering with keyboard-accessible buttons; lesson ordering inside modules.
- **Sync**: status card, "এখন Sync করো" button with force/strict options, running state, result flash; table of `sync_runs` with trigger, status, counts, duration; detail page shows warnings and errors per file.
- **Preview**: select an article or paste Markdown, POST to preview, render with the same `RenderArticleHtml` pipeline, show validation messages.
- **Search health**: FTS row count, public article count, mismatch list, sample queries (Bangla and English) with result counts, button to rebuild the index (runs `UpdateSearchIndex`).

Admin UI language: Bangla labels with English technical terms. No em-dash or en-dash in UI text.

## Caching
- Any admin change to status, listing, ordering or SEO invalidates the relevant KB caches (`InvalidateKbCache`) and updates the FTS index when visibility changes.

## Pest tests (`RefreshDatabase`)
- Guest visiting `/admin` redirects to login; non-admin gets 403; admin gets 200 with Inertia component `admin/dashboard`.
- Articles index filters by status and track.
- Update overrides persists; invalid input returns validation errors.
- Status override changes public visibility (draft override makes public article 404).
- Trigger sync creates a `sync_runs` row with `trigger = admin`; non-admin cannot trigger.
- Sync log detail shows warnings/errors.
- Reorder modules and lessons persists, and survives `php artisan kb:sync`.
- Preview renders callouts and sanitized HTML.
- Search health page reports counts.

## Acceptance criteria
- [ ] Admin routes protected by auth + admin middleware.
- [ ] Dashboard, articles, quick tips, tracks/modules ordering, sync trigger and logs, preview, search health implemented.
- [ ] Form Requests for all admin input; Actions for writes.
- [ ] `php artisan test`, `npm run types:check`, `npm run build` pass; Pint clean.
- [ ] SSR works for admin pages without browser API errors.
- [ ] Final report with test output and open issues.
