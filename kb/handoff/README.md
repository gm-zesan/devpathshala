# DevPathshala: Antigravity Handoff Package

Validated package for building the DevPathshala Bangla developer learning platform (Laravel 13 + Inertia 3 SSR + React 19 + TypeScript + Tailwind CSS v4) with a public learning website and an admin panel.

## Contents

| Path | Purpose |
| --- | --- |
| `ANTIGRAVITY_RULES.md` | Strict engineering rules. Copy to project root as `AGENTS.md` (and/or `.antigravity/rules.md`). |
| `docs/architecture-spec.md` | Stack decision, Inertia SSR config (`vite.config.ts`, `app.tsx`, `ssr.tsx`, `config/inertia.php`, `inertia:start-ssr`), DB schema, models, enums, actions, `kb:sync` pipeline, routes, admin panel, caching, search, SEO, Pest plan. |
| `docs/content-contract.md` | YAML frontmatter, Markdown conventions (callouts, code comparison tabs, Mermaid, internal links), URL rules, data file formats, sync validation rules. |
| `data/tracks.json` | 3 tracks with lesson and verified counts. |
| `data/navigation.json` | Ordered curriculum tree (3 tracks, 27 modules, 108 lesson placements), each lesson marked `verified` or `planned`. |
| `data/quick-tips.json` | 16 verified Quick Tips with groups, order, related guide and sources, plus 23 planned tips listed per group. |
| `data/content-manifest.json` | sha256 manifest of the 23 content files. |
| `content/` | 23 verified Batch 1 Bangla Markdown files: `start-here/` (2), `guide/` (3), `cheat-sheet/` (1), `cli-reference/` (1), `quick-tip/` (16). |
| `prompts/01-laravel-inertia-ssr-scaffold.md` | Scaffold, SSR, schema, models, enums, `kb:sync`, Pest tests. |
| `prompts/02-bangla-website-ui.md` | Public website UI, reader features, search, SEO, SSR verification. |
| `prompts/03-admin-panel.md` | Authenticated `/admin` panel. |
| `prompts/04-incremental-kb-sync.md` | Reusable workflow for future content batches. |

## Copy to the Mac project

Target: `my-work/devpathshala` on G.M Zesan's Mac. Inside the project:

```text
devpathshala/
  AGENTS.md                 <- handoff/ANTIGRAVITY_RULES.md
  kb/
    content/                <- handoff/content/
    data/                   <- handoff/data/
    handoff/
      docs/                 <- handoff/docs/
      prompts/              <- handoff/prompts/
```

Then open `my-work/devpathshala` in Antigravity and paste the prompts in order: 01, 02, 03. Use 04 whenever a new verified batch is added.

## Validation

Run from `/workspace/bangla-kb/rustlaravel/`:

```bash
/tmp/kbvenv/bin/python handoff-tools/validate_handoff.py
```

Checks: 23 content files present and byte-identical to `content/`, all `data/*.json` valid and consistent with the Markdown frontmatter, prerequisites and internal links resolve, zero em-dash (U+2014) and en-dash (U+2013) characters, required package files present.
