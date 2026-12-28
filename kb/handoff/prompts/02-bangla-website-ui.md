# Prompt 02: Public DevPathshala Bangla Learning Website UI

Paste everything below this line into Antigravity. Requires Prompt 01 to be complete.

---

## Goal
Build the public DevPathshala website on top of the Laravel + Inertia SSR foundation: a polished, fast, SEO-friendly Bangla learning experience with track curriculum sidebar, article reader, code comparison tabs, callouts, Mermaid diagrams, sticky table of contents, Quick Tips hub, and Bangla + English search. All public pages must be server-side rendered.

## Before you start
1. Read `AGENTS.md`, `kb/handoff/docs/architecture-spec.md`, `kb/handoff/docs/content-contract.md`, and inspect the current code from Prompt 01.
2. Work only inside this project folder. Do not change `kb/content` files. Do not delete unrelated files.
3. Use installed Antigravity skills for React, Tailwind and accessibility if available.

## Design direction
- Concept: a calm, editorial "Bangla developer notebook". Warm off-white background, deep ink text, one confident accent (teal `#0f766e`) plus track accent colors: Laravel Rust `#b7410e`, Laravel Go `#00758f`, Shared `#6d28d9`. Dark mode supported via class strategy.
- Avoid generic AI-template looks: no purple-blue gradient hero, no glassmorphism overload, no random emoji icons.
- Define tokens in `resources/css/app.css` with Tailwind v4 `@theme`: colors, fonts, radii, shadows. Components use tokens only.
- Typography: `Hind Siliguri` (primary) with `Noto Sans Bengali` fallback for Bangla text; `JetBrains Mono` for code. Self-host via the Vite fonts support or `@fontsource` packages, `font-display: swap`. Body line-height about 1.8 for Bangla, article measure about 72ch.
- Bangla UI copy uses তুমি. No em-dash or en-dash characters in UI text.

## Pages and components

### Layout (`resources/js/layouts/public-layout.tsx`)
- Header: logo "DevPathshala", links Tracks, Quick Tips, Search (Cmd/Ctrl+K opens command palette), theme toggle.
- Footer: track links, short Bangla tagline, sitemap link.
- Skip link "মূল কনটেন্টে যাও".

### Home (`public/home`, `/`)
- Hero: Bangla headline about learning Laravel Rust and Laravel Go from a Laravel PHP background, two CTAs ("Laravel Rust শুরু করো" linking to `/laravel-rust/getting-started-with-laravel-rust`, "Quick Tips দেখো").
- Track cards from `tracks` prop: title, description, progress "৭ / ৪০ লেসন প্রস্তুত" style counts (verified vs total), link to `/tracks/{track}`.
- "নতুন ভেরিফায়েড গাইড" list and a Quick Tips preview.

### Track overview and curriculum sidebar
- `/tracks/{track}` (`public/tracks/show`): modules in order, lessons with difficulty badge, verified-version badge, read time; planned lessons disabled with "শীঘ্রই আসছে".
- Sidebar component `CurriculumSidebar` used on track and article pages, from shared `navigation` prop. Collapsible modules, current lesson highlighted, mobile drawer.

### Article reader (`public/articles/show`, `/{track}/{slug}`)
- Breadcrumbs: Home / Track / Module / Title.
- Header: `title_bn` as H1, `summary_bn`, badges for difficulty, content type, "ভেরিফায়েড: Laravel Rust v0.7.0", verified date, read time.
- Prerequisites box linking public prerequisites; planned ones shown unlinked.
- Body: render synced sanitized `html`. Enhance on the client after hydration:
  - `CodeCompareTabs`: find `[data-code-compare]`, build accessible tabs (`role="tablist"`, arrow keys, `aria-selected`), remember choice in `localStorage` key `devpathshala:code-lang`, copy button per panel with "কপি হয়েছে" feedback. Before hydration and without JS, panels stay stacked with labels.
  - Copy buttons for normal code blocks (`[data-copy-code]`).
  - `MermaidDiagrams`: dynamic `import('mermaid')` in `useEffect`, `securityLevel: 'strict'`, theme follows dark mode, fallback keeps source visible on parse error.
- Callout styles for tip, warning, note, important, caution: colored left border, icon, Bangla label.
- Sticky Table of Contents on the right (desktop) from `toc` prop, active heading highlight with IntersectionObserver (client only); collapsible "এই পাতায়" on mobile.
- Sources section listing `sources` (label, link, kind).
- Previous / next lesson navigation based on curriculum order (verified lessons only).
- Related quick tips for the article category.

### Quick Tips hub (`public/tips/index`, `/tips`) and tip page (`public/tips/show`, `/tips/{slug}`)
- Hub: 16 verified tips as cards grouped or filterable by category (CLI, Database, Routing, Models), difficulty and tag; filters reflected in query string via Inertia visits with `preserveState`; validation in `QuickTipFilterRequest`.
- Show planned tip counts per group as "আরও শীঘ্রই আসছে" without links.
- Tip page: compact reader with same rendering enhancements, related guide link when public.

### Search (`/search` and command palette)
- SQLite FTS5 via `SearchService`, Bangla and English queries, prefix matching, filters for track, type, difficulty. Validate with `SearchRequest`.
- Command palette with debounced suggestions, keyboard navigation, highlighted snippets.
- Search page `noindex`.

### SEO
- `<Head>` per page: title, description, canonical, OpenGraph (`og:locale=bn_BD`), Twitter card.
- JSON-LD `TechArticle` + `BreadcrumbList` in initial HTML (root Blade view, see spec 3.8).
- `/sitemap.xml` with public URLs only, `/robots.txt`.

### 404
- Inertia `errors/not-found` in Bangla with search box and links to tracks. HTTP status 404.

## Responsive and accessibility
- Mobile-first; test 390, 768, 1440 widths. No horizontal page scroll; code blocks and tables scroll inside their containers.
- WCAG 2.2 AA contrast, visible focus rings, labelled icon buttons, tab semantics, reduced motion respected.

## SSR rules
- No browser API during render. Guard `localStorage` and observers in effects.
- Verify after build: `npm run build && php artisan inertia:start-ssr`, then `curl -s` home, one article, `/tips` and confirm Bangla headings and article text are in the raw HTML along with title, canonical and JSON-LD.

## Pest tests
- Home, track page, article page, tips hub with filters, tip page, search (Bangla, English, prefix, filters, unsafe input), sitemap, robots, 404 page.
- Inertia component names and key props asserted with `assertInertia`.
- Article initial HTML contains JSON-LD `TechArticle` and canonical link.
- Planned lessons are not linked.

## Acceptance criteria
- [ ] All public pages implemented with the design direction above and Bangla typography.
- [ ] Code comparison tabs, copy buttons, callouts, Mermaid, sticky TOC working and SSR-safe.
- [ ] Quick Tips filters and Bangla/English search working.
- [ ] SEO meta, JSON-LD, sitemap, robots present.
- [ ] SSR verified via `curl` on home, article, tips.
- [ ] `php artisan test`, `npm run types:check`, `npm run build` pass; Pint clean.
- [ ] Final report with screenshots or description per page, test output, and open issues.
