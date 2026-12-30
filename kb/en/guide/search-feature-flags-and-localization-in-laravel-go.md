---
id: "search-feature-flags-and-localization-in-laravel-go"
slug: "search-feature-flags-and-localization-in-laravel-go"
translation_key: "search-feature-flags-and-localization-in-laravel-go"
title_bn: "Laravel Go-তে Search, Feature Flags ও Localization (i18n)"
title_en: "Search, Feature Flags and Localization (i18n) in Laravel Go"
summary_bn: "Laravel Go (v0.7.0)-এ search.Query[T] ফুল-টেক্সট সার্চ (Meilisearch/Typesense), feature.Define ও feature.For দিয়ে স্কোপড ফিচার ফ্ল্যাগ, এবং lang.Get/lang.Choice দিয়ে বাংলা-ইংরেজি লোকালাইজেশন শেখো।"
content_type: "guide"
track: "laravel-go"
category: "ecosystem"
tags: ["search", "feature-flags", "localization", "i18n", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["models-and-relationships-in-laravel-go", "authentication-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Search"
    url: "https://laravel.com/go/docs/search"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Feature Flags"
    url: "https://laravel.com/go/docs/feature-flags"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Localization"
    url: "https://laravel.com/go/docs/localization"
    kind: "official-docs"
locale: "en"
summary_en: "Implement full-text search with search.Query[T], scoped feature flags with feature.Define/For, and multilingual localization with lang.Get and lang.Choice in Laravel Go (v0.7.0)."
---

## What You Will Learn

- Registering searchable models via `Searchable: []any{models.Parcel{}}` and querying with `search.Query[models.Parcel](q).Get(r)`.
- Gradual per-merchant feature rollouts with `feature.Define` and `feature.For(user).Active(r, ...)`.
- Multilingual Bangla/English UI copy and pluralization using `lang.Get` and `lang.Choice`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Feature | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Full-text search | Laravel Scout (`Parcel::search($q)->get()`) | `search.Query[models.Parcel](q).Get(r)` |
| Feature flags | Laravel Pennant (`Feature::active(...)`) | `feature.For(user).Active(r, features.NewAPI)` |
| Translations | `__('Welcome, :name', ['name' => $n])` | `lang.Get(r, "Welcome, :name", "name", n)` |
| Pluralization | `trans_choice(...)` | `lang.Choice(r, count, ":count parcel", ":count parcels")` |

## Search, Feature Flags and Localization Flow

```mermaid
flowchart LR
    A["Merchant Request"] --> B["lang.Get / lang.Choice (bn / en)"]
    A --> C{"feature.For(user).Active(InstantCod)?"}
    C -->|"Yes"| D["Show new Instant COD UI"]
    C -->|"No"| E["Show standard UI"]
    A --> F["search.Query[models.Parcel](q).Get(r)"]
```

## When to Use, When to Avoid

| Feature | When to Use | When to Avoid |
| --- | --- | --- |
| `go.laravel.com/search` | Typo-tolerant parcel/merchant search and faceted filters | Simple `id = ?` lookups (plain DB query is faster) |
| `go.laravel.com/feature` | Rolling out a new COD flow to 10% of merchants | Static configuration or secrets (use `config`) |
| `go.laravel.com/lang` | Multilingual UI strings, flash messages, and emails | Internal code identifiers or server logs (keep logs in English) |

## Step-by-Step Implementation

### 1. Full-Text Search (`go.laravel.com/search`)

List each searchable model in `bootstrap/app.go` via `Searchable: []any{models.Parcel{}}`, then query in handlers:

```go
parcels, err := search.Query[models.Parcel](params.Q).Get(r)
if err != nil {
	return web.Fail(err)
}
```

### 2. Scoped Feature Flags (`go.laravel.com/feature`)

```go
// features/flags.go
var InstantCod = feature.Define("instant_cod", func(ctx context.Context, user *models.User) (bool, error) {
	return user.IsEnterprise, nil
})

// Check in a handler:
active, err := feature.For(user).Active(r, features.InstantCod)
```

### 3. Localization (`go.laravel.com/lang`)

Placeholders `:name`, `:Name` (capitalized), and `:NAME` (uppercase) automatically match casing:

```go
greeting := lang.Get(r, "Welcome back, :name!", "name", merchant.Name)
summary := lang.Choice(r, count, ":count parcel", ":count parcels")
r.Session().Flash("status", lang.Get(r, "Your profile has been saved."))
```

## Production Gotchas and Debugging

- **Null filters on Typesense (`v0.7.0`):** Typesense cannot filter by `nil` and returns an error; index a boolean field like `has_rider` instead.
- **`FEATURE_STORE=memory` in tests:** Keep `FEATURE_STORE=memory` in `tests/tests.go` so flag state stays isolated per test.

> [!TIP]
> Combine `feature.Define` with `lottery.Odds(1, 10).Draw(ctx)` for sticky 10% rollouts; the resolved boolean is stored per user so their experience stays consistent.

## Hands-On Mini Challenge

Define a `smart_routing` feature flag for DeshCourier that activates for 10% of hubs and display the pending parcel count using `lang.Choice`.

## Next Steps

- Build custom CLI commands and reusable packages: [Console Commands and Package Development in Laravel Go](/laravel-go/console-commands-and-packages-in-laravel-go)
