---
id: "models-and-relationships-in-laravel-go"
slug: "models-and-relationships-in-laravel-go"
locale: "bn"
translation_key: "models-and-relationships-in-laravel-go"
title_bn: "Laravel Go মডেল ও রিলেশনশিপ: Struct ট্যাগ, Eager Loading ও আধুনিক Query API"
title_en: "Models and Relationships in Laravel Go for Eloquent Developers"
summary_bn: "Laravel Go (v0.7.0)-এ model.Model স্ট্রাক্ট, জেনেরিক model.Query[T], N+1 মুক্ত Eager Loading, v0.4.0+ WithWhere/HasWhere/WithRequiredWhere, CreateRelated, Attach/AttachTo ও ট্রানজেকশন শেখো।"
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

# Laravel Go মডেল ও রিলেশনশিপ: Struct ট্যাগ, Eager Loading ও আধুনিক Query API

Eloquent-এ কাজ করা দারুণ আরামের, কিন্তু প্রোডাকশনে এর দুটো ক্লাসিক মাথাব্যথা আছে: **অজান্তেই N+1 ল্যাজি লোডিং** আর **$fillable / $guarded মিসকনফিগারেশন**। Laravel Go এই দুটো সমস্যাই গোড়া থেকে সমাধান করেছে:
1. মডেল হলো সাধারণ Go স্ট্রাক্ট, তাই `$fillable» লাগে না (তুমি যে ফিল্ড সেট করবে সেটাই সেভ হবে)।
2. **কোনো Lazy Loading নেই**। রিলেশনশিপ শুধু তখনই লোড হয় যখন তুমি ইচ্ছে করে `With(...)» বা `WithWhere(...)» কল করো।

> [!NOTE]
> **গুরুত্বপূর্ণ ভার্সন আপডেট (`v0.4.0» থেকে `v0.7.0»):** `rustlaravel.com»-এর অনেক উদাহরণে এখনো পুরনো `WithQuery», `WhereHas», `CreateRelated(r, &post, "comments", &c)» বা পুরনো `Attach» সিনট্যাক্স আছে। নিচে সব কোড অফিসিয়াল `laravel/go-framework v0.7.0» অনুযায়ী আপডেট করা হয়েছে।

## কী শিখবে

- `model.Model» এম্বেড করে টাইপড এনাম ও `model:"belongs_to"», `model:"has_many"», `model:"belongs_to_many"» রিলেশনশিপ ডিক্লেয়ার করা।
- জেনেরিক `model.Query[T]()», স্কোপ (`Scope»), পেজিনেশন ও `db.Transaction» / `db.TransactionWithAttempts»।
- `v0.4.0+»-এর নতুন রিলেশনশিপ কোয়েরি মেথড: `WithWhere», `HasWhere», `WithRequired», `WithRequiredWhere», `WithCountWhere»।
- `model.CreateRelated(r, &parcel, &event)» ও `model.Attach» বনাম `model.AttachTo»-এর নিরাপদ ব্যবহার।

## সহজ তুলনা (Eloquent বনাম Laravel Go)

| Eloquent (Laravel PHP) | Laravel Go (`v0.7.0») |
| --- | --- |
| `Parcel::where('status', 'in_transit')->latest()->get()» | `model.Query[models.Parcel]().WhereEq("status", models.InTransit).Latest().Get(r)» |
| `Parcel::with('merchant')->get()» | `model.Query[models.Parcel]().With("merchant").Get(r)» |
| `Parcel::with(['events' => fn($q) => $q->latest()->limit(5)])» | `model.Query[models.Parcel]().WithWhere("events", func(q *model.Builder[models.ShipmentEvent]) *model.Builder[models.ShipmentEvent] { return q.Latest().Limit(5) }).Get(r)» |
| `Parcel::whereHas('events', $fn)->with(['events' => $fn])» | `model.Query[models.Parcel]().WithRequiredWhere("events", fn).Get(r)» |
| `$parcel->events()->create([...])» | `model.CreateRelated(r, &parcel, &event)» |
| `$parcel->tags()->attach($tag)» | `model.Attach(r, &parcel, tag)» (মডেল) / `model.AttachTo(r, &parcel, "tags", tag.ID)» (ID) |

পাশাপাশি মডেল ডিক্লারেশন দেখো:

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

	ID           int64        `json:"id"»
	MerchantID   int64        `json:"merchant_id"»
	TrackingCode string       `json:"tracking_code"»
	Status       ParcelStatus `json:"status" db:",default"»
	DeliveredAt  *time.Time   `json:"delivered_at"»
	CreatedAt    time.Time    `json:"created_at"»
	UpdatedAt    time.Time    `json:"updated_at"»

	Merchant *Merchant       `json:"merchant,omitzero" model:"belongs_to"»
	Events   []ShipmentEvent `json:"events,omitzero" model:"has_many"»
	Tags     []HandlingTag   `json:"tags,omitzero" model:"belongs_to_many"»
}
```

## DeshCourier ডেটা মডেল ও রিলেশনশিপ ডায়াগ্রাম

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

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন করবে না |
| --- | --- | --- |
| `model.Query[T]()» + `WithWhere» | ৯০% অ্যাপ্লিকেশন রিড, রিলেশন লোডিং, পেজিনেশন ও ফিল্টারিংয়ে | জটিল অ্যানালিটিক্যাল রিপোর্ট বা উইন্ডো-ফাংশন SQL-এ |
| `db.Table(...)» / র' SQL | বাল্ক রিপোর্টিং, অ্যাগ্রিগেশন বা ড্যাশবোর্ড স্ট্যাটসে | সাধারণ CRUD যেখানে মডেলের হুক, টাইমস্ট্যাম্প ও রিলেশন দরকার |
| `WithRequiredWhere» | যখন একই ফিল্টার দিয়ে প্যারেন্ট ফিল্টার এবং চাইল্ড ইগার-লোড দুটোই করতে চাও | যখন রিলেশন না থাকলেও প্যারেন্ট রো-গুলো দেখাতে হবে (তখন `WithWhere» দাও) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. ইগার লোডিং, স্কোপ ও `WithRequiredWhere» (`v0.4.0+»)

```go
// রিইউজেবল স্কোপ
func ActiveParcels(q *model.Builder[models.Parcel]) *model.Builder[models.Parcel] {
	return q.WhereEq("status", models.StatusInTransit)
}

// ড্যাশবোর্ড কোয়েরি: মার্চেন্ট ও প্রতি পার্সেলের সর্বশেষ ৩টি ইভেন্টসহ
parcels, err := model.Query[models.Parcel]().
	Scope(ActiveParcels).
	With("merchant").
	WithWhere("events", func(q *model.Builder[models.ShipmentEvent]) *model.Builder[models.ShipmentEvent] {
		return q.Latest().Limit(3)
	}).
	Get(r)
```

> [!TIP]
> **`v0.6.0» পার-প্যারেন্ট Limit:** `v0.6.0» থেকে `WithWhere», `HasWhere», `WithRequiredWhere» বা `WithCountWhere»-এর ভেতরে `Limit(3)» দিলে সেটা **প্রতিটি পার্সেলের জন্য আলাদাভাবে ৩টি ইভেন্ট** লোড করে (পুরনো ভার্সনে সব পার্সেল মিলিয়ে মোট ৩টি আসত)।

### ২. রিলেটেড রো তৈরি ও জয়েন-টেবিল অ্যাটাচ (`v0.4.0+»)

`v0.4.0» থেকে রিলেশনশিপের নাম আর্গুমেন্টের শেষে চলে গেছে এবং মডেল টাইপ থেকে একটাই রিলেশনশিপ বোঝা গেলে নাম লেখাই লাগে না!

```go
// পার্সেলের নতুন স্ক্যান ইভেন্ট তৈরি (রিলেশনশিপের নাম স্বয়ংক্রিয়ভাবে "events" বুঝে নেবে)
event := models.ShipmentEvent{
	HubCode: "DHK-NORTH",
	Note:    "Arrived at Uttara sorting hub",
}
if err := model.CreateRelated(r, &parcel, &event); err != nil {
	return web.Fail(err)
}

// মডেল ভ্যালু দিয়ে ট্যাগ অ্যাটাচ করা
if err := model.Attach(r, &parcel, fragileTag); err != nil {
	return web.Fail(err)
}

// অথবা সরাসরি ID / string দিয়ে অ্যাটাচ করতে চাইলে অবশ্যই AttachTo ব্যবহার করো!
if err := model.AttachTo(r, &parcel, "tags", fragileTag.ID); err != nil {
	return web.Fail(err)
}
```

### ৩. ট্রানজেকশন ও ডেডলক রিট্রাই (`v0.7.0»)

পার্সেল তৈরি আর প্রথম ইভেন্ট লগ করা একসাথে অ্যাটমিক রাখতে `db.Transaction» ব্যবহার করো। MySQL বা MariaDB-তে ডেডলক হ্যান্ডেল করতে `v0.7.0»-এ `db.TransactionWithAttempts» ব্যবহার করাই সেরা প্র্যাকটিস:

```go
err := db.TransactionWithAttempts(r, 3, func(ctx context.Context) error {
	if err := model.Create(ctx, &parcel); err != nil {
		return err
	}
	return model.CreateRelated(ctx, &parcel, &initialEvent)
})
```

## প্রোডাকশন গটচা ও ডিবাগিং

> [!WARNING]
> **`Attach» বনাম `AttachTo» প্যানিক ট্র্যাপ (`v0.4.0+»):** কখনোই `model.Attach(r, &parcel, "tags", tagID)» লিখবে না! নতুন ভার্সনে `Attach» দুটি স্ট্রিংকেই রিলেটেড ভ্যালু ধরে নিয়ে প্যানিক করবে। মডেল ভ্যালু দিলে `model.Attach(r, &parcel, tag)», আর ID দিলে অবশ্যই `model.AttachTo(r, &parcel, "tags", tag.ID)» (এবং ডিটাচে `model.DetachFrom») ব্যবহার করবে।

1. **`v0.4.0» রিনেম তালিকা (মনে রাখো)**:
   - `WithQuery» -> `WithWhere»
   - `WithCountQuery» -> `WithCountWhere»
   - `model.LoadQuery» -> `model.LoadWhere»
   - `WhereHas» -> `HasWhere»
   - `WhereDoesntHave» -> `DoesntHaveWhere»
2. **`v0.6.0» টেবিল প্লুরাল পরিবর্তন**: অনিয়মিত মডেলের টেবিল নাম বদলেছে (যেমন `Feedback» -> `feedback», `Medium» -> `media»)। পুরনো টেবিল ধরে রাখতে `func (Feedback) TableName() string { return "feedbacks" }» ডিফাইন করো।
3. **`v0.7.0» MySQL/MariaDB ডেডলক**: ডেডলক হলে পুরো ট্রানজেকশন রোলব্যাক হয় এবং এরর ইগনোর করলেও পরের কোয়েরিগুলো ডেডলক এররই রিটার্ন করে। রিট্রাই দরকার হলে `db.TransactionWithAttempts» ব্যবহার করো।
4. **JSON-এ আনলোডেড রিলেশন**: রিলেশনশিপ ফিল্ডে সবসময় `json:"events,omitzero"» ট্যাগ দাও, নাহলে আনলোডেড রিলেশন API রেসপন্সে অপ্রয়োজনীয় `null» পাঠাবে।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ (৮ মিনিট):**
DeshCourier-এ এমন একটি কোয়েরি লেখো যেটা শুধু সেইসব `Merchant» রিটার্ন করবে যাদের অন্তত একটি `in_transit» পার্সেল আছে, সাথে সেই `in_transit» পার্সেলগুলো ইগার-লোড করবে এবং প্রতিটি মার্চেন্টের সর্বোচ্চ ৫টি সাম্প্রতিক পার্সেল আনবে।

> [!TIP]
> **সমাধানের ইঙ্গিত:** `model.Query[models.Merchant]().WithRequiredWhere("parcels", func(q *model.Builder[models.Parcel]) *model.Builder[models.Parcel] { return q.WhereEq("status", models.StatusInTransit).Latest().Limit(5) }).Get(r)» ব্যবহার করো।

## পরবর্তী ধাপ

মডেল আর রিলেশনশিপ আয়ত্ত হয়ে গেলে এবার সিকিউরিটির মূল স্তম্ভ শিখো: [Laravel Go-তে অথেনটিকেশন: সেশন লগইন, অটো থ্রটলিং ও Personal Access Tokens](/learn/laravel-go/authentication-in-laravel-go)।
