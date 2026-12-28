---
name: unslop-bangla-ui
description: Anti-slop, editorial-grade Bangla developer learning platform UI/UX design checklist and cleanliness budget for DevPathshala (public website and admin panel).
---

# Unslop Bangla Developer UI Checklist (DevPathshala)

Apply this checklist BEFORE designing any page/component and AGAIN before finishing.

## 1. Visual Identity & Cleanliness Budget (Hard Limits)
- **Typography (<= 2 families):**
  - Bangla & UI sans: `Hind Siliguri` (fallback `Noto Sans Bengali`, system-ui) with generous Bangla line-height (`1.75` for body prose, `1.25` for headings).
  - Code, CLI & technical badges: `JetBrains Mono` (monospace).
  - Max 3 font weights (400, 500/600, 700). Never mix serif + italic + display gimmicks.
- **Colour Palette (<= 5 colours total, Accent <= 3% of pixels):**
  - Crisp, neutral developer palette ONLY (inspired by Linear/Stripe/Vercel Docs):
    - Light mode: pure white (`#FFFFFF`) main canvas, cool neutral zinc (`#FAFAFA` / `#F4F4F5`) sidebar and subtle surfaces, crisp hairline borders (`#E4E4E7`), deep ink (`#09090B`), muted text (`#52525B`).
    - Dark mode: deep neutral zinc (`#09090B`) canvas, `#111113` elevated surfaces, `#27272A` hairline borders, `#FAFAFA` ink.
    - ONE restrained accent (`#0F766E` light / `#2DD4BF` dark) strictly for active states and links.
  - **NEVER use yellowish, cream, or warm-beige background tints** (no `#FAF9F6`, `#F3F1EC`, `#FDFDFC`, or sepia/paper tints anywhere on public or admin surfaces).
  - **ZERO decorative gradients, ZERO neon glows, ZERO glassmorphism blobs, ZERO background grain/patterns.**
- **Layout & Structural Hierarchy:**
  - Use crisp 1px hairline borders, disciplined spacing (`>= 64px` desktop section rhythm, `>= 32px` mobile), and editorial grid alignment (inspired by Stripe Docs, Linear Docs, and Astro Starlight).
  - Every section has ONE clear job. No cluttered hero with 10 badges, fake testimonials, or 3-column icon-in-rounded-square feature cards.
  - Reading column max-width `68ch-74ch` for effortless Bangla reading.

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
