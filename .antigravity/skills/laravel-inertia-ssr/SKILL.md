---
name: laravel-inertia-ssr
description: Modern Laravel 13 + Inertia 3 SSR architecture, strict typing, Eloquent hygiene, kb:sync content pipeline, and Pest testing standards for DevPathshala.
---

# Laravel 13 + Inertia 3 SSR Engineering Standard

## 1. Non-Negotiable Laravel Architecture
- `declare(strict_types=1);` in every PHP file under `app/`, `database/`, and `tests/`.
- Enable `Model::shouldBeStrict(! app()->isProduction())` in `AppServiceProvider::boot()`.
- Keep controllers thin (invokable or resourceful); move business logic into `app/Actions/` and `app/Services/`, validation/auth into `app/Http/Requests/`, and cross-layer payloads into `readonly` DTOs under `app/Data/`.
- Use PHP backed Enums under `app/Enums/`: `Track`, `ContentType`, `Difficulty`, `ArticleStatus`.
- Explicit `$fillable`, typed `casts()`, proper DB indexes on `slug`, `track`, `content_type`, `category`, `status`, and eager-loading (`with(...)`) everywhere.
- Never call `env()` outside `config/*.php`.

## 2. Inertia 3 SSR Rules
- Configure `INERTIA_SSR_ENABLED=true` in `config/inertia.php`, clean `resources/js/ssr.tsx` entry point, and `vite.config.ts` SSR build target.
- Never access `window`, `document`, or `localStorage` during SSR render without `typeof window !== 'undefined'` guards or `useEffect`.
- Keep Inertia shared props minimal and fast; pass SEO `<Head>` metadata (`title`, `description`, OpenGraph, JSON-LD `TechArticle`) from server props so SSR HTML ships complete SEO tags on first byte.

## 3. Idempotent `php artisan kb:sync` Pipeline
- Source of truth: `kb/content/**/*.md` and `kb/data/*.json`.
- Running `php artisan kb:sync` twice must be 100% idempotent (upsert by `slug`, content hash check, pre-rendered sanitized HTML + TOC JSON + search index update + cache invalidation).
- Never trust raw HTML from user input; sanitize rendered Markdown safely.

## 4. Verification Gate Before Completing Any Milestone
- Run `php artisan test` (Pest Feature tests covering public pages, SSR props, search, `kb:sync` idempotency, admin auth & CRUD, 404s).
- Run `npm run build` (including SSR bundle build) with zero TypeScript or Vite errors.
- Never modify or delete any file outside `/Users/zesan/Desktop/my-work/devpathshala`.
