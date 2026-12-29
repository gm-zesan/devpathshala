---
name: unslop-bangla-ui
description: Anti-slop, editorial-grade Bangla developer learning platform UI/UX design checklist and cleanliness budget for DevPathshala (public website and admin panel).
---

# Unslop Bangla Developer UI Checklist (DevPathshala)

Apply this checklist BEFORE designing any page/component and AGAIN before finishing.

## 1. Visual Identity & Cleanliness Budget (Hard Limits)
- **Font System (Self-hosted via Fontsource variable subsets ONLY: `@fontsource-variable/geist`, `@fontsource-variable/anek-bangla`, `@fontsource-variable/geist-mono`; `font-display: swap`; preload ONLY the 2 body fonts):**
  - `--font-sans`: `'Geist Variable', 'Anek Bangla Variable', ui-sans-serif, system-ui, sans-serif` (with `size-adjust: 108%` on the Bengali-only `Anek Bangla Variable` `@font-face` so mixed Bangla + English lines match optically).
  - `--font-mono`: `'Geist Mono Variable', ui-monospace, monospace` (`latin` subset) for code, CLI, and technical labels.
  - Do NOT use serif fonts (`Newsreader`, `Noto Serif Bengali`, `Instrument Serif`) or `--font-display`.
  - Weight & tracking hierarchy: Headings (hero, H1, section titles, big topic names) use `font-sans font-semibold tracking-[-0.03em]` (hero H1 may use `font-medium` at large sizes); body uses `font-normal`; UI labels use `font-medium`.
  - Locale line-heights: `:lang(bn)` sets body `1.85` and headings `1.3`; `:lang(en)` sets body `1.7` and headings `1.15`.
  - Homepage Hero editorial pattern: Homepage hero = theme-adaptive mono decode headline + horizon dot globe + glass cards + curved topic carousel (kept strictly Pure Mono in `Geist Variable` + `Anek Bangla Variable` + `Geist Mono Variable`).
- **Pure Mono Colour System (Vercel-style: black, white & cool zinc greys ONLY):**
  - Light mode: background `#FFFFFF`, surface `#FAFAFA`, surface-2 `#F4F4F5`, border `#E4E4E7`, border-strong `#D4D4D8`, ink `#09090B`, text-body `#27272A`, text-muted `#71717A` (WCAG AA compliant), text-faint `#A1A1AA`, accent `#09090B` with `#FFFFFF` foreground.
  - Dark mode: background `#09090B`, surface `#111113`, surface-2 `#18181B`, border `#27272A`, border-strong `#3F3F46`, ink `#FAFAFA`, text-body `#D4D4D8`, text-muted `#A1A1AA`, text-faint `#71717A`, accent `#FAFAFA` with `#09090B` foreground.
  - Emphasis comes from contrast, weight, and spacing—NOT decorative color: primary buttons (`bg-zinc-950 text-white` / dark `bg-white text-zinc-950`), active nav/TOC (`ink + font-medium`), active sidebar (`ink + font-medium + bg-zinc-100` / dark `bg-zinc-800`), hero rotating word (ink `font-semibold`), prose links (`underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-950`), progress bars (ink fill on `bg-zinc-100` / dark `bg-zinc-800`), and near-monochrome `min-light` / `min-dark` syntax highlighting.
  - Functional colors ONLY (6px admin status dots & destructive/form errors): Published `#16A34A`, Draft `#D97706`, Upcoming `#A1A1AA`, Error/Destructive `#DC2626`. Zero teal/emerald/amber/blue/violet/indigo/amber/cream/beige tints or gradients anywhere.
  - **NEVER use yellowish, cream, or warm-beige background tints** (no `#FAF9F6`, `#F3F1EC`, `#FDFDFC`, or sepia/paper tints anywhere on public or admin surfaces).
  - **ZERO decorative gradients, ZERO neon glows, ZERO glassmorphism blobs, ZERO background grain/patterns.**
- **Unified Alignment Grid & Vertical Rhythm:**
  - Use ONE `<Container>` (`max-w-[1280px] mx-auto px-6 lg:px-8`) and the shared 12-column grid (`grid grid-cols-12 gap-x-6 lg:gap-x-8`) on EVERY public page (Navbar `h-16`, Hero cols `1-7`/`8-12`, Docs sidebar cols `1-3` / article cols `4-9` / TOC cols `10-12`, Footer cols aligned cleanly to navbar edges).
  - Everything is **left-aligned** (`no centered headings/sections`). Section spacing comes strictly from `py-16`, `py-24`, `py-32`. Inner spacing uses a `4px` scale.
  - Reading column max-width `700px` for effortless Bangla/English reading.
- **Bilingual (`bn` + `en`) Rules:**
  - Bangla (`bn`) is served at root (`/`); English (`en`) is served under `/en` with identical slugs. No automatic browser-language redirect on `/`.
  - Every UI label in public components MUST come from `lang/bn.json` / `lang/en.json` via `useLocale().t()` (never hardcode Bangla/English UI strings in components). Use `Intl.NumberFormat` / `Intl.DateTimeFormat` for numbers and dates.
  - Switcher: quiet text toggle `বাংলা / EN` in the header (no flags, no dropdown). Untranslated `/en/...` routes fall back to Bangla with a calm 1px notice banner, and sidebar marks fallback lessons with a tiny muted `বাংলা` label (zero pills).

## 2. Red Flags (NEVER Ship These AI-Slop Tells)
- Generic purple/indigo/blue SaaS gradient hero or glowing blurred orbs.
- Yellowish, cream, or warm-beige background tints on canvases, cards, sidebars, or callouts.
- ALL decorative directional accent borders (`border-t-*`, `border-l-*`, `border-r-*`, `border-b-2`, colored accent bars, and `::before`/`::after` stripe pseudo-elements) on cards, stat tiles, track cards, guide cards, quick-tip cards, callout boxes, alerts, and blockquotes.
  - Standard cards MUST use uniform 1px neutral borders on all sides (`border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-xl shadow-none`) with subtle hover contrast (`hover:border-zinc-300 dark:hover:border-zinc-700`).
  - Callouts, alerts, and Markdown blockquotes MUST also use a uniform 1px border all around (`border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60 rounded-lg px-4 py-3`) with a small crisp icon and bold label where appropriate (never a left-border stripe).
- Centered heading + 3-column icon-in-rounded-square card grid repeated across sections.
- Stock SaaS marketing filler copy ("The all-in-one platform...").
- Unstyled raw Markdown dump without syntax highlighting, copy buttons, or structured callout blocks.
- Broken mobile layout at `390px` width (overflowing tables/code blocks, overlapping elements, tap targets `< 44px`).
- Toy bounce/elastic animations. Use subtle, fast `150ms-220ms` ease-out transitions only for interactive states.

## 3. Required Developer-Handbook Craft (Public Website)
- **Interactive PHP vs Rust / Go Code Tabs:** Clean segmented tab switcher with language indicator, copy-to-clipboard button with subtle copied state, and horizontal scroll on narrow screens.
- **Structured Callouts:** Uniform 1px bordered callouts (`[!TIP]`, `[!WARNING]`, `[!NOTE]`, with zero directional border stripes and zero decorative colored dots) featuring a crisp bold Bangla label and verified framework version badge.
- **Mermaid Diagrams:** Crisp light/dark themed Mermaid rendering that never overflows on mobile.
- **Sticky Curriculum Sidebar + Sticky Right TOC:** Active section highlight, clear verified vs planned lesson indicator, keyboard-accessible `/` search modal.
- **Dark & Light Mode:** Both themes must pass WCAG AA contrast, zero flash on SSR load.

## 4. Admin Panel Craft (`/admin`)
- Clean, calm editorial utility layout: compact left rail, clear KPI summary strip (verified guides, quick tips, last `kb:sync` run, search index count), filterable table with inline status/version badges, one-click `kb:sync` action with live log output, and side-by-side Markdown preview.
