---
id: "upgrading-laravel-go-to-0-4"
slug: "upgrading-laravel-go-to-0-4"
locale: "en"
translation_key: "upgrading-laravel-go-to-0-4"
title_bn: "Laravel Go 0.4 আপগ্রেড গাইড: model.Model এমবেড, রিলেশনশিপ API, ValidateIntoBag ও AfterResponse"
title_en: "Upgrading Laravel Go to 0.4: Every Breaking Change and Its Fix"
summary_bn: "Laravel Go v0.4.0-এর প্রতিটি ব্রেকিং চেঞ্জ ও ফিক্স: model.Model এমবেডিং, রিলেশনশিপ মেথডে নামের পজিশন, AttachTo/DetachFrom, ValidateIntoBag এবং r.AfterResponse।"
summary_en: "Every breaking change in Laravel Go v0.4.0 and its fix: embedding model.Model, trailing/optional relationship names, AttachTo/DetachFrom, ValidateIntoBag, and r.AfterResponse."
content_type: "upgrade-guide"
track: "laravel-go"
category: "upgrading"
tags: ["upgrading", "breaking-changes", "v0.4.0", "models", "validation", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["upgrading-laravel-go-to-0-3", "models-and-relationships-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "laravel/go-framework v0.7.0 - docs/upgrade.md (v0.4.0)"
    url: "https://github.com/laravel/go-framework/blob/v0.7.0/docs/upgrade.md#v0-4-0"
    kind: "release-notes"
---

## What You'll Learn

- New trailing/optional relationship name positions across `CreateRelated`, `Associate`, `WhereBelongsTo`, and `AttachTo`/`DetachFrom`.
- Method renames: `r.ValidateInInto` -> `r.ValidateIntoBag` and `r.OnFinish` -> `r.AfterResponse`.
- Embedding `model.Model` by value on every model to track loaded relationships cleanly via `RelationLoaded`.

## Breaking Changes and Renames Table

| Before (`v0.3`) | After (`v0.4+` / `v0.7.0`) | Notes |
| --- | --- | --- |
| `model.CreateRelated(r, &parcel, "events", &ev)` | `model.CreateRelated(r, &parcel, &ev)` or `(..., &ev, "events")` | Name moves to end; optional when unambiguous |
| `model.Associate(&parcel, "merchant", &m)` | `model.Associate(&parcel, &m)` or `(..., &m, "merchant")` | Name moves to end |
| `WhereBelongsTo("merchant", &m)` | `WhereBelongsTo(&m)` or `WhereBelongsTo(&m, "merchant")` | Name moves to end |
| `model.Attach(r, &parcel, "tags", id)` | `model.AttachTo(r, &parcel, "tags", id)` | Required when passing IDs or explicit relation names |
| `model.Detach(r, &parcel, "tags", id)` | `model.DetachFrom(r, &parcel, "tags", id)` | Use `DetachFrom` with explicit names/IDs |
| `r.ValidateInInto(bag, &form, rules...)` | `r.ValidateIntoBag(bag, &form, rules...)` | Same arguments and behavior |
| `r.OnFinish(fn)` | `r.AfterResponse(fn)` | Use `laravel.OnFinish` for context-aware finish hooks |

## Embedding `model.Model` on Every Model

Embedding `model.Model` by value enables `!parcel.RelationLoaded("merchant")` checks and lets `web.JSON` / Inertia distinguish unloaded relations from explicit `null` relations with `json:"merchant,omitzero"`:

```go
package models

import "go.laravel.com/model"

type Parcel struct {
	model.Model

	ID         int64     `json:"id"`
	MerchantID *int64    `json:"merchant_id"`
	Merchant   *Merchant `json:"merchant,omitzero" model:"belongs_to"`
}
```

> [!WARNING]
> Calls with string IDs such as `model.Attach(r, &parcel, "tags", "abc")` still compile but panic at runtime because both strings are now treated as related values. Always switch to `model.AttachTo(r, &parcel, "tags", "abc")`.

## Upgrade Checklist

1. Search for: `ValidateInInto`, `OnFinish(`, `model.Attach(`, `model.Detach(`, `WhereBelongsTo(`, `CreateRelated(`.
2. Convert any positional struct literals (`Parcel{1, nil, nil}`) to named fields (`Parcel{ID: 1}`) before embedding `model.Model`.
3. Replace `parcel.Merchant == nil` relation-loaded checks with `!parcel.RelationLoaded("merchant")`.

## Next Steps

- Browse the full Go documentation map: [Laravel Go Docs Explained](/laravel-go/laravel-go-docs-explained)
- Compare Laravel Rust and Laravel Go: [Laravel Rust vs Laravel Go](/shared/laravel-rust-vs-laravel-go)
