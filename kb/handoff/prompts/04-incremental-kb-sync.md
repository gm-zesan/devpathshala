# Prompt 04: Incremental Knowledgebase Sync (new verified Bangla batches)

Paste everything below this line into Antigravity whenever a new batch of verified Bangla content has been copied into `kb/`.

---

## Goal
Publish a newly added batch of verified Bangla Markdown files and updated metadata into the DevPathshala site safely, without breaking existing pages, URLs, admin overrides or tests.

## Inputs
- New or updated files under `kb/content/<content-type>/<slug>.md`.
- Regenerated `kb/data/tracks.json`, `kb/data/navigation.json`, `kb/data/quick-tips.json`, `kb/data/content-manifest.json`.
- Optional batch notes listing new slugs.

## Before you start
1. Read `AGENTS.md` and `kb/handoff/docs/content-contract.md`.
2. Work only inside this project folder. Never edit, rename or delete files in `kb/content`; report problems instead.
3. Run `git status` and note what changed in `kb/`.

## Steps
1. **Inspect the batch**
   - List new and changed files: `git status --short kb/` (or compare against `kb/data/content-manifest.json` sha256 values).
   - Confirm every new file has valid frontmatter with all required keys from the content contract, folder equals `content_type`, filename equals `slug`.
   - Confirm new `content_type`, `track`, `category` or `status` values already exist in the enums. If a new enum value appears, add it to the enum, update filters and badges, and add tests.
2. **Validate**
   - `php artisan kb:validate --strict`. Fix code-side issues only (renderer, validator). Content issues: report them with file and line, do not edit content.
3. **Dry run**
   - `php artisan kb:sync --dry-run --strict` and review created/updated/unchanged/removed counts.
4. **Sync**
   - Back up the SQLite database file first (copy `database/database.sqlite` to `database/backup-<date>.sqlite`).
   - `php artisan kb:sync --strict`, then run it again and confirm the second run reports 0 created and 0 updated.
5. **Check rendering support for new constructs**
   - New content types (comparison, benchmark, project tutorial) may introduce new Markdown patterns. Check pages render callouts, comparison tabs (including `go` panels), Mermaid, tables.
   - Internal links to previously planned lessons should now resolve to public URLs.
6. **Check navigation**
   - Newly verified lessons are linked in the sidebar; remaining planned lessons still show "শীঘ্রই আসছে".
   - Admin ordering overrides still respected.
7. **Check search and SEO**
   - Search for a new Bangla title word and an English keyword from the batch.
   - `/sitemap.xml` includes new public URLs.
8. **Tests**
   - Update count expectations in tests if they assert exact totals (prefer asserting against `content-manifest.json` `file_count` instead of hardcoding 23).
   - Add a test for any new content type or rendering pattern.
   - `php artisan test`, `npm run types:check`, `npm run build`, Pint.
9. **SSR check**
   - `npm run build && php artisan inertia:start-ssr`, `curl -s` one new page, confirm content and meta in raw HTML.

## Report back
- Files added/changed, sync counts for both runs, validation warnings, new URLs, test results, and any content issues found (file, line, problem) for the content team.
