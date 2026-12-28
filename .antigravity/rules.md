# DevPathshala: Antigravity Project Rules

Copy this file to the project root as `AGENTS.md` (and/or `.antigravity/rules.md`) so Antigravity applies it automatically.

Project: **DevPathshala**, a Bangla developer learning platform (Laravel Rust, Laravel Go, shared Laravel PHP comparisons) with a public learning website and an admin panel.
Owner: G.M Zesan.

## 1. Safety (non-negotiable)
- Work ONLY inside this project folder (`my-work/devpathshala`). Never create, modify, move or delete anything outside it.
- Never delete or overwrite files that are unrelated to the current task. Before deleting any file, confirm it was created by this project and is listed in the task.
- Never run destructive commands (`rm -rf`, `git reset --hard`, `git clean`, `migrate:fresh` on a non-test database, dropping tables) without explicit approval from G.M Zesan.
- Never commit secrets. Keep `.env` out of Git; document new variables in `.env.example`.
- Do not push, deploy, publish, or send anything externally unless G.M Zesan explicitly asks.

## 2. Source of truth
- Read `kb/handoff/docs/architecture-spec.md` and `kb/handoff/docs/content-contract.md` before implementing. If they are stored elsewhere, locate them first.
- Bangla Markdown in `kb/content/**` plus `kb/data/*.json` are the content source of truth. The database is derived via `php artisan kb:sync`.
- Never edit Bangla article text, code samples or frontmatter in `kb/content/` unless G.M Zesan asks. Report content problems instead.
- Never invent technical facts, versions, commands or APIs. Display only what the content and its `sources` say.

## 3. Stack
- Laravel 13 (or 12 if pinned), PHP 8.3+, `inertiajs/inertia-laravel` ^3 with **SSR enabled**.
- React 19 + TypeScript + `@inertiajs/react` ^3 + `@inertiajs/vite`, Tailwind CSS v4 (`@tailwindcss/vite`).
- SQLite with FTS5 for search. Pest for tests. Laravel Pint for formatting.
- Node.js 22+ (required by Inertia SSR).

## 4. Laravel best practices (mandatory)
- `declare(strict_types=1);` at the top of every PHP file you create in `app/`, `database/`, `routes/`, `tests/`.
- `Model::shouldBeStrict(! app()->isProduction());` in `AppServiceProvider::boot()`.
- Backed string enums in `app/Enums/`: `Track`, `ContentType`, `Difficulty`, `ArticleStatus`, `SyncStatus`.
- All validation and authorization in Form Requests (`app/Http/Requests/`, `app/Http/Requests/Admin/`). No inline `$request->validate()` in controllers.
- Thin controllers. Business logic in Actions (`app/Actions/Kb/`) or Services (`app/Services/Kb/`). Readonly DTOs in `app/Data/`.
- Models: explicit `$fillable`, `casts()` method, typed relationships, eager loading, no lazy loading.
- Migrations reversible, indexed on `slug`, `track`, `content_type`, `category`, `status`.
- `config()` in application code, never `env()` outside `config/*.php`.
- Named routes, route model binding (`{article:slug}`), route constraints.
- `kb:sync` must be idempotent, transactional, and hash-based (sha256 of each file).
- Rendered HTML is sanitized with an allow-list. Never render unsanitized HTML. Use `dangerouslySetInnerHTML` only for HTML produced and sanitized by `kb:sync`.

## 5. Inertia SSR rules
- Every public page must render meaningful HTML on the server: title, meta, headings, article body.
- Browser-only APIs (`window`, `document`, `localStorage`, `navigator.clipboard`, Mermaid) only inside `useEffect` or event handlers.
- Keep client and SSR `resolve` logic consistent (`resources/js/app.tsx` and `resources/js/ssr.tsx`).
- After UI milestones run `npm run build` and `npm run types:check`; verify SSR with `php artisan inertia:start-ssr` and `curl` on a page.

## 6. Bangla UI rules
- `<html lang="bn">`. Fonts: `Hind Siliguri` / `Noto Sans Bengali` for text, `JetBrains Mono` for code.
- UI labels in natural Bangla (তুমি form); code, CLI and standard dev terms in English.
- Never use em-dash (U+2014) or en-dash (U+2013) in Bangla UI text. Use comma, colon or parentheses.
- Accessible: keyboard navigable tabs, visible focus, WCAG AA contrast, `prefers-reduced-motion` respected.
- Planned lessons show as disabled "শীঘ্রই আসছে", never as broken links.

## 7. Skills and checks to use
Use any installed Antigravity skills, rules or workflows for Laravel, React, TypeScript, Tailwind, testing and accessibility when they apply. If Laravel Boost MCP is installed, use its docs search and tools.

After every milestone:
1. `vendor/bin/pint --dirty` (or `vendor/bin/pint`)
2. `php artisan test` (Pest), all green
3. `npm run types:check` and `npm run build` if frontend changed
4. `php artisan kb:sync` twice to confirm idempotency if sync code changed
5. Summarize what changed, test results, and anything left open.

## 8. Definition of done for a milestone
- Feature implemented per the prompt and specs.
- Pest tests added or updated and passing.
- No TypeScript errors, production build succeeds.
- SSR verified for public pages.
- No unrelated files touched.

## Installed Project Skills (Mandatory)
Before writing any backend or UI code, read and strictly follow both project skills:
1. `.agent/skills/laravel-inertia-ssr/SKILL.md` (Laravel 13 + Inertia 3 SSR architecture, strict Eloquent, `kb:sync`, Pest tests)
2. `.agent/skills/unslop-bangla-ui/SKILL.md` (Anti-slop editorial Bangla UI/UX design checklist, typography, colour budget, dark/light mode, mobile 390px, Admin Panel craft)
