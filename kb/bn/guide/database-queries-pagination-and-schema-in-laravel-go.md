---
id: "database-queries-pagination-and-schema-in-laravel-go"
slug: "database-queries-pagination-and-schema-in-laravel-go"
translation_key: "database-queries-pagination-and-schema-in-laravel-go"
title_bn: "Laravel Go-তে ডাটাবেস, কুয়েরি বিল্ডার, পেজিনেশন ও স্কিমা বিল্ডার"
title_en: "Database, Query Builder, Pagination and Schema Builder in Laravel Go"
summary_bn: "Laravel Go (v0.7.0)-এ db.Select/SelectOne, db.Table কুয়েরি বিল্ডার (WhereGroup, Upsert, slices.Chunk), Paginate বনাম SimplePaginate, schema.Create ব্লুপ্রিন্ট ও নিরাপদ মাইগ্রেশন শেখো।"
content_type: "guide"
track: "laravel-go"
category: "database"
tags: ["database", "query-builder", "pagination", "schema", "migrations", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 12
prerequisites: ["getting-started-with-laravel-go", "models-and-relationships-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Database"
    url: "https://laravel.com/go/docs/database"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Query Builder"
    url: "https://laravel.com/go/docs/queries"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Pagination"
    url: "https://laravel.com/go/docs/pagination"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Schema Builder"
    url: "https://laravel.com/go/docs/schema"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Migrations"
    url: "https://laravel.com/go/docs/migrations"
    kind: "official-docs"
locale: "bn"
---

## কী শিখবে

- টাইপ-সেফ র SQL (`db.Select[T]`, `db.SelectOne[T]`, `db.Exec`) এবং অটোমেটিক `*db.NotFoundError` (404) হ্যান্ডলিং।
- `db.Table` কুয়েরি বিল্ডারে `WhereEq`, `WhereIn`, `WhereGroup`, `GroupBy`, `Scope`, `Upsert` ও `slices.Chunk` ব্যাচ ইনসার্ট।
- `Paginate[T](r, r.Page(15))` বনাম `SimplePaginate[T]` (বড় টেবিলে COUNT কুয়েরি এড়ানো)।
- `schema.Create`, `schema.Rename`, `schema.DropIfExists` এবং MySQL/PostgreSQL মাইগ্রেশন সেফটি।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| কাজের ধরন | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| র SQL সিলেক্ট | `DB::select('select ...', [$id])` | `db.Select[T](ctx, "select ... ?", id)` |
| এক রো না মিললে 404 | `firstOrFail()` | `db.SelectOne[T]` (`*db.NotFoundError` -> 404) |
| কুয়েরি বিল্ডার | `DB::table('parcels')->where(...)` | `db.Table("parcels").WhereEq("status", "pending")` |
| প্যারেন্থেসিস গ্রুপ | `->where(fn($q) => ...)` | `.WhereGroup(func(q *db.Query) { ... })` |
| পেজিনেশন | `->paginate(15)` | `.OrderBy("id").Paginate[T](r, r.Page(15))` |
| সিম্পল পেজিনেশন | `->simplePaginate(15)` | `.OrderBy("id").SimplePaginate[T](r, r.Page(15))` |
| স্কিমা তৈরি | `Schema::create('parcels', fn($t) => ...)` | `schema.Create(ctx, "parcels", func(t *schema.Blueprint) { ... })` |

## ডাটাবেস অ্যাক্সেস লেয়ার নির্বাচন ফ্লো

```mermaid
flowchart TD
    A["ডাটাবেস অপারেশন দরকার"] --> B{"CRUD + রিলেশন?"}
    B -->|"হ্যাঁ"| C["model প্যাকেজ (models.Parcel)"]
    B -->|"না, রিপোর্ট/অ্যাগ্রিগেট"| D{"জটিল SQL CTE/Window?"}
    D -->|"হ্যাঁ"| E["db.Select[T] / db.SelectOne[T]"]
    D -->|"না"| F["db.Table Query Builder + Paginate / SimplePaginate"]
```

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `db.Select[T]` / `SelectOne[T]` | কমপ্লেক্স রিপোর্ট, CTE, উইন্ডো ফাংশন | ডায়নামিক ফিল্টার যেখানে স্ট্রিং কনক্যাট করতে হয় |
| `db.Table` Query Builder | ডায়নামিক সার্চ ফিল্টার, অ্যাগ্রিগেট, বাল্ক `Upsert` | যেখানে মডেল হুক বা রিলেশন দরকার |
| `Paginate` | পেজ নম্বর (1, 2, 3...) ও মোট রো সংখ্যা দেখাতে হলে | কয়েক মিলিয়ন রো-এর টেবিলে (সেখানে `SimplePaginate` দ্রুত) |
| `SimplePaginate` | শুধু Previous / Next লিংক যথেষ্ট হলে | যখন UI-তে "Total 4,520 parcels" দেখাতেই হবে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. টাইপ-সেফ র SQL (`db.Select` ও `db.SelectOne`)

প্রতিটি প্যারামিটার `?` দিয়ে বাইন্ড হয়, তাই SQL ইনজেকশন সম্ভব নয়। `db.SelectOne` কোনো রো না পেলে `*db.NotFoundError` দেয়, যা `web.Fail(err)` অটোমেটিক `404 Not Found` বানিয়ে দেয়:

```go
package merchants

import (
	"go.laravel.com/db"
	"go.laravel.com/web"
)

type MerchantSummary struct {
	ID    int64  `db:"id" json:"id"`
	Name  string `db:"name" json:"name"`
	Total int64  `db:"total" json:"total"`
}

func Summary(r *web.Request) *web.Response {
	id, err := r.PathInt("merchant")
	if err != nil {
		return web.Fail(err)
	}

	row, err := db.SelectOne[MerchantSummary](
		r,
		"select m.id, m.name, count(p.id) as total from merchants m left join parcels p on p.merchant_id = m.id where m.id = ? group by m.id, m.name",
		id,
	)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(row)
}
```

### ২. Query Builder, `WhereGroup`, `GroupBy` এবং `slices.Chunk` বাল্ক ইনসার্ট

বড় CSV ইমপোর্টে একসাথে হাজারো রো ইনসার্ট করলে ডাটাবেসের প্যারামিটার লিমিট ভেঙে যেতে পারে। তাই `slices.Chunk(rows, 1000)` দিয়ে ব্যাচ করে ইনসার্ট করো:

```go
// মার্চেন্ট অনুযায়ী মোট COD হিসাব
totals := db.Table("parcels").
	Select("merchant_id").
	SelectRaw("sum(cod_amount) as total_cod").
	WhereEq("status", "delivered").
	GroupBy("merchant_id")

// বড় ইমপোর্ট ১০০০ রো করে চাঙ্ক করা
for chunk := range slices.Chunk(rows, 1000) {
	if _, err := db.Table("parcels").Insert(ctx, chunk...); err != nil {
		return err
	}
}
```

### ৩. `Paginate` বনাম `SimplePaginate`

পেজিনেশনের আগে সবসময় `OrderBy` দাও, যাতে পেজ ১ ও পেজ ২-এর মধ্যে রো এলোমেলো না হয়:

```go
func Index(r *web.Request) *web.Response {
	// বড় শিপমেন্ট লগের জন্য COUNT কুয়েরি এড়াতে SimplePaginate
	page, err := db.Table("shipment_events").
		WhereEq("hub_id", 1).
		OrderBy("id").
		SimplePaginate[ShipmentEventRow](r, r.Page(20))
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(page)
}
```

### ৪. Schema Builder ও নিরাপদ মাইগ্রেশন

`laravel make:migration create_cod_settlements_table` দিয়ে মাইগ্রেশন বানাও। প্রতিটি মাইগ্রেশন UTC টাইমস্ট্যাম্প দিয়ে শুরু হয়:

```go
return schema.Create(ctx, "cod_settlements", func(table *schema.Blueprint) {
	table.ID()
	table.ForeignID("merchant_id")
	table.String("reference", 64)
	table.Decimal("total_amount", 12, 2)
	table.String("status", 32)
	table.Timestamps()
})
```

মাইগ্রেশন চালানো, রিসেট ও আলাদা কানেকশনে চালানোর কমান্ড:

```bash
laravel migrate
laravel migrate:fresh --seed
laravel migrate --database reporting
```

> [!WARNING]
> MySQL এবং MariaDB-তে `CREATE TABLE` বা `ALTER TABLE` DDL স্টেটমেন্ট অটোমেটিক ট্রানজ্যাকশন কমিট করে দেয়। তাই MySQL-এ অর্ধেক-অ্যাপ্লাইড মাইগ্রেশন এড়াতে প্রতিটি টেবিলের পরিবর্তন আলাদা মাইগ্রেশন ফাইলে রাখো।

## প্রোডাকশন গটচা ও ডিবাগিং

- **`OrderBy` ছাড়া পেজিনেশন:** অর্ডার না দিলে এক রিকোয়েস্ট থেকে পরের রিকোয়েস্টে একই রো দুই পেজে রিপিট হতে পারে।
- **`OrWhere` প্রেসিডেন্স ভুল:** SQL-এর মতো `Where(a).OrWhere(b).Where(c)` হয় `a OR (b AND c)`। ব্র্যাকেট দিতে সবসময় `WhereGroup` ব্যবহার করো।
- **বাইনারি রিবিল্ড ভুলে যাওয়া:** নতুন মাইগ্রেশন বা স্কিমা ডাম্প যোগ করলে প্রোডাকশন বাইনারি আবার বিল্ড করতে হয়।

> [!TIP]
> মডেল কুয়েরিতে `.Paginate(r, r.Page(15))` কল করলে জেনেরিক টাইপ ব্র্যাকেট `[T]` লেখার দরকার হয় না, কারণ কুয়েরি নিজেই মডেলের টাইপ জানে।

## নিজে চেষ্টা করো

DeshCourier-এর `parcels` টেবিলের জন্য একটি কুয়েরি লেখো যেটি `WhereGroup` দিয়ে `status = 'pending' OR status = 'in_transit'` ফিল্টার করবে, `created_at` অনুযায়ী অর্ডার করবে এবং `SimplePaginate` দিয়ে প্রতি পেজে ২৫টি পার্সেল রিটার্ন করবে।

## পরবর্তী ধাপ

- ভারী রিপোর্ট কুয়েরি ক্যাশ করতে পড়ো: [Laravel Go-তে ক্যাশিং ও Redis](/laravel-go/caching-and-redis-in-laravel-go)
- মডেল ও রিলেশনশিপের বিস্তারিত পড়ো: [Laravel Go-তে মডেল ও রিলেশনশিপ](/laravel-go/models-and-relationships-in-laravel-go)
