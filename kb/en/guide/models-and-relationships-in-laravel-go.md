---
id: "models-and-relationships-in-laravel-go"
slug: "models-and-relationships-in-laravel-go"
locale: "en"
translation_key: "models-and-relationships-in-laravel-go"
title_bn: "Laravel Go মডেল ও রিলেশনশিপ: Struct ট্যাগ, Eager Loading ও আধুনিক Query API"
title_en: "Models and Relationships in Laravel Go for Eloquent Developers"
summary_bn: "Laravel Go (v0.7.0)-এ model.Model স্ট্রাক্ট, জেনেরিক model.Query[T], N+1 মুক্ত Eager Loading, v0.4.0+ WithWhere/HasWhere/WithRequiredWhere, CreateRelated, Attach/AttachTo ও ট্রানজেকশন শেখো।"
summary_en: "Master Laravel Go (v0.7.0) models using the model.Model struct, generic model.Query[T], N+1 free Eager Loading, v0.4.0+ WithWhere/HasWhere/WithRequiredWhere methods, CreateRelated, Attach/AttachTo, and transactions."
content_type: "guide"
track: "laravel-go"
category: "models"
tags: ["models", "relationships", "eloquent", "eager-loading", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 12
prerequisites: ["getting-started-with-laravel-go", "routing-and-handlers-in-laravel-go"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Models"
    url: "https://laravel.com/go/docs/models"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Model Relationships"
    url: "https://laravel.com/go/docs/model-relationships"
    kind: "official-docs"
  - label: "Laravel Go Official Upgrade Guide (v0.4.0 - v0.7.0)"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Laravel Go Models and Relationships: Struct Tags, Eager Loading, and Modern Query API

Working with Eloquent is incredibly comfortable, but it comes with two classic production headaches: **accidental N+1 lazy loading** and **$fillable / $guarded misconfigurations**. Laravel Go solves both of these issues from the ground up:
1. Models are standard Go structs, so you do not need `$fillable` (whatever fields you set are what get saved).
2. **There is no Lazy Loading**. Relationships are only loaded when you explicitly call `With(...)` or `WithWhere(...)`.

> [!NOTE]
> **Important Version Update (v0.4.0 to v0.7.0):** Many examples on `rustlaravel.com` still use outdated syntax like `WithQuery`, `WhereHas`, `CreateRelated(r, &post, "comments", &c)`, or old `Attach` signatures. All code below has been updated to follow the official `laravel/go-framework v0.7.0` standards.

## What You Will Learn

- Declaring relationships like `model:"belongs_to"`, `model:"has_many"`, and `model:"belongs_to_many"` by embedding `model.Model` and using typed enums.
- Using generic `model.Query[T]()`, Scopes, Pagination, and `db.Transaction` / `db.TransactionWithAttempts`.
- New relationship query methods in v0.4.0+: `WithWhere`, `HasWhere`, `WithRequired`, `WithRequiredWhere`, and `WithCountWhere`.
- Safe usage of `model.CreateRelated(r, &parcel, &event)` and `model.Attach` vs. `model.AttachTo`.

## Quick Comparison (Eloquent vs. Laravel Go)

| Eloquent (Laravel PHP) | Laravel Go (v0.7.0) |
| --- | --- |
| `Parcel::where('status', 'in_transit')->latest()->get()` | `model.Query[models.Parcel]().WhereEq("status", models.InTransit).Latest().Get(r)` |
| `Parcel::with('merchant')->get()` | `model.Query[models.Parcel]().With("merchant").Get(r)` |
| `Parcel::with(['events' => fn($q) => $q->latest()->limit(5)])` | `model.Query[models.Parcel]().WithWhere("events", func(q *model.Builder[models.ShipmentEvent]) *model.Builder[models.ShipmentEvent] { return q.Latest().Limit(5) }).Get(r)` |
| `Parcel::whereHas('events', $fn)->with(['events' => $fn])` | `model.Query[models.Parcel]().WithRequiredWhere("events", fn).Get(r)` |
| `$parcel->events()->create([...])` | `model.CreateRelated(r, &parcel, &event)` |
| `$parcel->tags()->attach($tag)` | `model.Attach(r, &parcel, tag)` (Model) / `model.AttachTo(r, &parcel, "tags", tag.ID)` (ID) |

Take a look at the model declarations side-by-side:

```php
// Laravel PHP: app/Models/Parcel.php
class Parcel extends Model
{
    public function merchant(): BelongsTo { return $this->belongsTo(Merchant::class); }
    public function events(): HasMany { return $this->hasMany(ShipmentEvent::class); }
    public function tags(): BelongsToMany { return $this->belongsToMany(HandlingTag::class); }
}
```

```go
// Laravel Go (v0.7.0): models/parcel.go
package models

import (
	"time"

	"go.laravel.com/model"
)

type ParcelStatus string

const (
	StatusPending   ParcelStatus = "pending"
	StatusInTransit ParcelStatus = "in_transit"
	StatusDelivered ParcelStatus = "delivered"
)

type Parcel struct {
	model.Model

	ID           int64        `json:"id"`
	MerchantID   int64        `json:"merchant_id"`
	TrackingCode string       `json:"tracking_code"`
	Status       ParcelStatus `json:"status" db:",default"`
	DeliveredAt  *time.Time   `json:"delivered_at"`
	CreatedAt    time.Time    `json:"created_at"`
	UpdatedAt    time.Time    `json:"updated_at"`

	Merchant *Merchant       `json:"merchant,omitzero" model:"belongs_to"`
	Events   []ShipmentEvent `json:"events,omitzero" model:"has_many"`
	Tags     []HandlingTag   `json:"tags,omitzero" model:"belongs_to_many"`
}
```

## DeshCourier Data Model and Relationship Diagram

```mermaid
erDiagram
    MERCHANT ||--o{ PARCEL : "has_many"
    PARCEL ||--o{ SHIPMENT_EVENT : "has_many"
    PARCEL }o--o{ HANDLING_TAG : "belongs_to_many"

    MERCHANT {
        int64 id PK
        string shop_name
        string phone
    }
    PARCEL {
        int64 id PK
        int64 merchant_id FK
        string tracking_code UK
        string status
    }
    SHIPMENT_EVENT {
        int64 id PK
        int64 parcel_id FK
        string hub_code
        string note
    }
    HANDLING_TAG {
        int64 id PK
        string name
    }
```

## When to Use (and When Not To)

| Tool | When to Use | When Not to Use |
| --- | --- | --- |
| `model.Query[T]()` + `WithWhere` | For 90% of application reads, relationship loading, pagination, and filtering. | For complex analytical reports or window-function SQL. |
| `db.Table(...)` / Raw SQL | Bulk reporting, aggregations, or dashboard stats. | Standard CRUD where model hooks, timestamps, and relationships are needed. |
| `WithRequiredWhere` | When you want to filter both the parent and eager-load the child using the same filter. | When you want to show parent rows even if the relationship doesn't exist (use `WithWhere` instead). |

## Step-by-Step Implementation

### 1. Eager Loading, Scopes, and `WithRequiredWhere` (v0.4.0+)

```go
// Reusable Scope
func ActiveParcels(q *model.Builder[models.Parcel]) *model.Builder[models.Parcel] {
	return q.WhereEq("status", models.StatusInTransit)
}

// Dashboard Query: Fetch merchants with the last 3 events for each parcel
parcels, err := model.Query[models.Parcel]().
	Scope(ActiveParcels).
	With("merchant").
	WithWhere("events", func(q *model.Builder[models.ShipmentEvent]) *model.Builder[models.ShipmentEvent] {
		return q.Latest().Limit(3)
	}).
	Get(r)
```

> [!TIP]
> **v0.6.0 Per-Parent Limit:** Starting from v0.6.0, using `Limit(3)` inside `WithWhere`, `HasWhere`, `WithRequiredWhere`, or `WithCountWhere` loads **3 events separately for each parcel** (in older versions, it would return only 3 events total across all parcels).

### 2. Creating Related Rows and Attaching Join Tables (v0.4.0+)

From v0.4.0 onwards, the relationship name argument has moved to the end. If only one relationship can be inferred from the model type, you don't even need to provide the name!

```go
// Create a new scan event for a parcel (automatically infers "events" relationship)
event := models.ShipmentEvent{
	HubCode: "DHK-NORTH",
	Note:    "Arrived at Uttara sorting hub",
}
if err := model.CreateRelated(r, &parcel, &event); err != nil {
	return web.Fail(err)
}

// Attach a tag using a model value
if err := model.Attach(r, &parcel, fragileTag); err != nil {
	return web.Fail(err)
}

// If you want to attach using an ID or string directly, you MUST use AttachTo!
if err := model.AttachTo(r, &parcel, "tags", fragileTag.ID); err != nil {
	return web.Fail(err)
}
```

### 3. Transactions and Deadlock Retries (v0.7.0)

To keep parcel creation and the initial event log atomic, use `db.Transaction`. To handle deadlocks in MySQL or MariaDB, using `db.TransactionWithAttempts` in v0.7.0 is the best practice:

```go
err := db.TransactionWithAttempts(r, 3, func(ctx context.Context) error {
	if err := model.Create(ctx, &parcel); err != nil {
		return err
	}
	return model.CreateRelated(ctx, &parcel, &initialEvent)
})
```

## Production Gotchas and Debugging

> [!WARNING]
> **Attach vs. AttachTo Panic Trap (v0.4.0+):** Never write `model.Attach(r, &parcel, "tags", tagID)`! In newer versions, `Attach` expects a model value and will panic if it sees two strings. Use `model.Attach(r, &parcel, tag)` for model values, and strictly use `model.AttachTo(r, &parcel, "tags", tag.ID)` for IDs (and `model.DetachFrom` for detaching).

1. **v0.4.0 Rename List (Keep these in mind)**:
   - `WithQuery` -> `WithWhere`
   - `WithCountQuery` -> `WithCountWhere`
   - `model.LoadQuery` -> `model.LoadWhere`
   - `WhereHas` -> `HasWhere`
   - `WhereDoesntHave` -> `DoesntHaveWhere`
2. **v0.6.0 Table Pluralization Changes**: Table names for irregular models have changed (e.g., `Feedback` -> `feedback`, `Medium` -> `media`). To keep old table names, define `func (Feedback) TableName() string { return "feedbacks" }`.
3. **v0.7.0 MySQL/MariaDB Deadlocks**: When a deadlock occurs, the entire transaction rolls back. Even if you ignore the error, subsequent queries will return deadlock errors. Use `db.TransactionWithAttempts` if retries are necessary.
4. **Unloaded Relationships in JSON**: Always add the `json:"events,omitzero"` tag to relationship fields. Otherwise, unloaded relationships will send unnecessary `null` values in your API responses.

## Try It Yourself

**Mini Challenge (8 minutes):**
Write a query for DeshCourier that returns only those `Merchant` records who have at least one `in_transit` parcel, eager-load those `in_transit` parcels, and limit it to the 5 most recent parcels for each merchant.

> [!TIP]
> **Solution Hint:** Use `model.Query[models.Merchant]().WithRequiredWhere("parcels", func(q *model.Builder[models.Parcel]) *model.Builder[models.Parcel] { return q.WhereEq("status", models.StatusInTransit).Latest().Limit(5) }).Get(r)`.

## Next Steps

Once you have mastered models and relationships, learn the core pillars of security: [Authentication in Laravel Go: Session Login, Auto Throttling, and Personal Access Tokens](/learn/laravel-go/authentication-in-laravel-go).
