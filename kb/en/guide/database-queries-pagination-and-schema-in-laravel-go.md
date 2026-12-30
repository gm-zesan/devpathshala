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
locale: "en"
summary_en: "Deep dive into Laravel Go (v0.7.0) database access: type-safe db.Select/SelectOne, Query Builder (WhereGroup, GroupBy, Upsert, slices.Chunk), Paginate vs SimplePaginate, Schema Builder blueprints, and migration safety."
---

## What You Will Learn

- Type-safe raw SQL (`db.Select[T]`, `db.SelectOne[T]`, `db.Exec`) and automatic `*db.NotFoundError` (404) handling.
- Query Builder patterns with `db.Table`: `WhereEq`, `WhereIn`, `WhereGroup`, `GroupBy`, `Scope`, `Upsert`, and `slices.Chunk` batch inserts.
- Choosing between `Paginate[T](r, r.Page(15))` and `SimplePaginate[T]` to skip expensive COUNT queries on large tables.
- Defining tables with `schema.Create`, `schema.Rename`, `schema.DropIfExists`, and avoiding MySQL DDL migration traps.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Task | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Raw SQL select | `DB::select('select ...', [$id])` | `db.Select[T](ctx, "select ... ?", id)` |
| Single row or 404 | `firstOrFail()` | `db.SelectOne[T]` (`*db.NotFoundError` -> 404) |
| Query builder | `DB::table('parcels')->where(...)` | `db.Table("parcels").WhereEq("status", "pending")` |
| Parenthesized group | `->where(fn($q) => ...)` | `.WhereGroup(func(q *db.Query) { ... })` |
| Offset pagination | `->paginate(15)` | `.OrderBy("id").Paginate[T](r, r.Page(15))` |
| Simple pagination | `->simplePaginate(15)` | `.OrderBy("id").SimplePaginate[T](r, r.Page(15))` |
| Create table | `Schema::create('parcels', fn($t) => ...)` | `schema.Create(ctx, "parcels", func(t *schema.Blueprint) { ... })` |

## Choosing the Right Database Layer

```mermaid
flowchart TD
    A["Need a DB operation"] --> B{"CRUD + Relations?"}
    B -->|"Yes"| C["model package (models.Parcel)"]
    B -->|"No, Reports/Aggregates"| D{"Complex SQL CTE/Window?"}
    D -->|"Yes"| E["db.Select[T] / db.SelectOne[T]"]
    D -->|"No"| F["db.Table Query Builder + Paginate / SimplePaginate"]
```

## When to Use, When to Avoid

| Tool | When to Use | When to Avoid |
| --- | --- | --- |
| `db.Select[T]` / `SelectOne[T]` | Complex reporting SQL, CTEs, window functions | Dynamic search filters that would require string concatenation |
| `db.Table` Query Builder | Dynamic filters, aggregates, bulk `Upsert` | When you need model hooks or eager-loaded relationships |
| `Paginate` | When UI requires page numbers (1, 2, 3...) and total counts | Multi-million row tables where COUNT is slow (use `SimplePaginate`) |
| `SimplePaginate` | Previous / Next feeds and high-volume logs | When UI must display "Total 4,520 parcels" |

## Step-by-Step Implementation

### 1. Type-Safe Raw SQL (`db.Select` and `db.SelectOne`)

Every `?` placeholder is bound as a query parameter, preventing SQL injection. When no row matches, `db.SelectOne` returns `*db.NotFoundError`, which `web.Fail(err)` turns into a `404 Not Found`:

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

### 2. Query Builder, `WhereGroup`, `GroupBy` and `slices.Chunk` Batch Inserts

Large imports can exceed your database's bind-parameter limit. Split large slices with `slices.Chunk(rows, 1000)` before inserting:

```go
// Total COD grouped by merchant
totals := db.Table("parcels").
	Select("merchant_id").
	SelectRaw("sum(cod_amount) as total_cod").
	WhereEq("status", "delivered").
	GroupBy("merchant_id")

// Chunk large imports into batches of 1000 rows
for chunk := range slices.Chunk(rows, 1000) {
	if _, err := db.Table("parcels").Insert(ctx, chunk...); err != nil {
		return err
	}
}
```

### 3. `Paginate` vs `SimplePaginate`

Always pair pagination with an explicit `OrderBy` so rows stay deterministic across page requests:

```go
func Index(r *web.Request) *web.Response {
	// Skip COUNT query on large shipment logs with SimplePaginate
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

### 4. Schema Builder and Safe Migrations

Generate timestamped migrations with `laravel make:migration create_cod_settlements_table`:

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

Running, refreshing, and targeting named connections:

```bash
laravel migrate
laravel migrate:fresh --seed
laravel migrate --database reporting
```

> [!WARNING]
> MySQL and MariaDB implicitly commit transactions on DDL statements like `CREATE TABLE`. Keep each table change in its own migration so a failure never leaves a half-applied migration.

## Production Gotchas and Debugging

- **Paginating without `OrderBy`:** Without deterministic ordering, the same row can appear on multiple pages or disappear between requests.
- **`OrWhere` operator precedence:** Just like SQL, `Where(a).OrWhere(b).Where(c)` evaluates as `a OR (b AND c)`. Always use `WhereGroup` for explicit parentheses.
- **Forgetting to rebuild the binary:** Migrations and schema dumps are embedded in the binary; rebuild after adding new ones.

> [!TIP]
> On model queries, `.Paginate(r, r.Page(15))` needs no generic type brackets `[T]` because the model query already knows its row type.

## Hands-On Mini Challenge

Write a query on DeshCourier's `parcels` table that uses `WhereGroup` to filter `status = 'pending' OR status = 'in_transit'`, orders by `created_at`, and returns 25 rows per page with `SimplePaginate`.

## Next Steps

- Cache expensive reporting queries: [Caching and Redis in Laravel Go](/laravel-go/caching-and-redis-in-laravel-go)
- Review models and eager-loaded relationships: [Models and Relationships in Laravel Go](/laravel-go/models-and-relationships-in-laravel-go)
