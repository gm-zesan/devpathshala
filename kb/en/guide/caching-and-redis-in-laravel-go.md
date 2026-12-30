---
id: "caching-and-redis-in-laravel-go"
slug: "caching-and-redis-in-laravel-go"
translation_key: "caching-and-redis-in-laravel-go"
title_bn: "Laravel Go-তে ক্যাশিং ও Redis: Remember, Flexible, Atomic Locks ও Pipelines"
title_en: "Caching and Redis in Laravel Go: Remember, Flexible, Atomic Locks and Pipelines"
summary_bn: "Laravel Go (v0.7.0)-এ cache.Remember, stale-while-revalidate (cache.Flexible), Failover স্টোর, Atomic Locks, Redis Pipelines/Transactions এবং Lua স্ক্রিপ্টের পূর্ণাঙ্গ প্রোডাকশন গাইড।"
content_type: "guide"
track: "laravel-go"
category: "cache"
tags: ["cache", "redis", "atomic-locks", "performance", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["routing-and-handlers-in-laravel-go", "models-and-relationships-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Cache"
    url: "https://laravel.com/go/docs/cache"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Redis"
    url: "https://laravel.com/go/docs/redis"
    kind: "official-docs"
locale: "en"
summary_en: "A complete production guide to caching and Redis in Laravel Go (v0.7.0), covering cache.Remember, stale-while-revalidate (cache.Flexible), failover stores, atomic locks, Redis pipelines, transactions, and Lua scripts."
---

## What You Will Learn

- The mental shift from Laravel PHP `Cache::remember` to Go generics like `cache.Get[T]`, `cache.Remember`, and `cache.Flexible`.
- Configuring `database`, `redis`, and `failover` cache stores and targeting multiple stores with `cache.Use`.
- Preventing duplicate COD settlements or expensive report runs with distributed atomic locks via `cache.Lock`.
- High-throughput counters and atomic updates with `redis.From(r)`, `Pipelined`, `TxPipelined`, and `redis.NewScript` (Lua).

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Task | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Read value | `Cache::get('key')` | `cache.Get[T](r, "key")` (type brackets required) |
| Read or compute | `Cache::remember('k', 600, fn() => ...)` | `cache.Remember(r, "k", 10*time.Minute, func(ctx) (T, error))` |
| Stale-while-revalidate | `Cache::flexible('k', [300, 600], fn() => ...)` | `cache.Flexible(r, "k", 5*time.Minute, 10*time.Minute, fn)` |
| Specific store | `Cache::store('database')->get(...)` | `cache.Use("database").Remember(...)` |
| Atomic lock | `Cache::lock('k', 10)->block(5, fn() => ...)` | `cache.Lock("k", 10*time.Second).Run(r, fn)` |
| Direct Redis | `Redis::incr('k')` | `redis.From(r).Incr(r, "k").Result()` |
| Test expiration | `Carbon::setTestNow(...)` | `client.Travel(2 * time.Hour)` |

## Cache and Stale-While-Revalidate Flow

```mermaid
flowchart TD
    A["Request arrives: hub:dhaka:stats"] --> B{"In Cache?"}
    B -->|"Fresh (0-5m)"| C["Return cached value directly"]
    B -->|"Stale (5-10m)"| D["Return stale value immediately"]
    D --> E["Background goroutine refreshes value"]
    B -->|"Expired (10m+) or Miss"| F["Run DB query, store in cache, return"]
```

## When to Use, When to Avoid

| Store / Tool | When to Use | When to Avoid |
| --- | --- | --- |
| `memory` store | Local development and tests (default in `tests.New(t)`) | Multi-server deployments or data that must survive restarts |
| `database` store | Small-to-medium apps without a separate Redis server | Thousands of cache reads/writes per second |
| `redis` store | Multi-server production, atomic locks, counters, pipelines | Tiny single-server apps where extra infra is unnecessary |
| `failover` store | Keeping cache reads alive if primary Redis goes down | Atomic locks (locks never fail over) |
| `cache.Flexible` | Dashboards and reports where 1-2 minute stale data is fine | Real-time payment balances or strict inventory checks |

## Step-by-Step Implementation

### 1. Configuring Cache Stores and Creating Tables

Select the default store with `CACHE_STORE` in `.env`. When using the `database` store, create the `cache` and `cache_locks` tables in a migration with `cache.CreateTables(ctx)`, and prune expired rows with `laravel cache:prune`. For production failover from Redis to the database:

```ini
CACHE_STORE=failover
CACHE_FAILOVER_STORES=redis,database
```

> [!WARNING]
> With the `failover` store, regular reads and writes fall back to the next store, but **atomic locks never fail over**. Locks always target the first store in the list so you never get split-brain locking.

### 2. `cache.Remember` and `cache.Flexible` for DeshCourier Hub Stats

Instead of hitting the database on every merchant dashboard load, use `cache.Flexible` to keep hub parcel counts fresh for 5 minutes and serve stale-while-revalidate up to 10 minutes:

```go
package hubs

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/cache"
	"go.laravel.com/db"
	"go.laravel.com/web"
)

type HubStats struct {
	Pending   int `json:"pending"`
	InTransit int `json:"in_transit"`
	Delivered int `json:"delivered"`
}

func Stats(r *web.Request) *web.Response {
	hubID, err := r.PathInt("hub")
	if err != nil {
		return web.Fail(err)
	}

	key := fmt.Sprintf("hub:%d:stats", hubID)

	// Fresh for 5m; between 5m and 10m return stale immediately and refresh in background
	stats, err := cache.Flexible(
		r,
		key,
		5*time.Minute,
		10*time.Minute,
		func(ctx context.Context) (HubStats, error) {
			pending, err := db.Table("parcels").Where("hub_id", hubID).Where("status", "pending").Count(ctx)
			if err != nil {
				return HubStats{}, err
			}
			transit, err := db.Table("parcels").Where("hub_id", hubID).Where("status", "in_transit").Count(ctx)
			if err != nil {
				return HubStats{}, err
			}
			delivered, err := db.Table("parcels").Where("hub_id", hubID).Where("status", "delivered").Count(ctx)
			if err != nil {
				return HubStats{}, err
			}
			return HubStats{Pending: pending, InTransit: transit, Delivered: delivered}, nil
		},
	)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(stats)
}
```

To read and delete a one-time value (like a rider handover OTP) in a single operation, call `cache.Pull[string](r, "otp:rider:12")`. To target a non-default store, call `cache.Use("database")`.

### 3. Preventing Double COD Settlements with Atomic Locks

If a merchant clicks "Settle COD" twice, `cache.Lock` ensures only one request executes the settlement at a time. `Run` automatically releases the lock when the callback returns or panics:

```go
package settlements

import (
	"context"
	"fmt"
	"net/http"
	"time"

	"go.laravel.com/cache"
	"go.laravel.com/web"
)

func Generate(r *web.Request) *web.Response {
	merchantID, err := r.PathInt("merchant")
	if err != nil {
		return web.Fail(err)
	}

	lock := cache.Lock(fmt.Sprintf("cod-settlement:%d", merchantID), 30*time.Second)

	acquired, err := lock.Run(r, func(ctx context.Context) error {
		// Generate COD settlement and update ledger here
		return nil
	})
	if err != nil {
		return web.Fail(err)
	}
	if !acquired {
		return web.Abortf(http.StatusConflict, "Settlement is already running for this merchant.")
	}

	return web.JSON(map[string]string{"status": "settled"})
}
```

### 4. Direct Redis, Pipelines, Transactions, and Lua Scripts

For high-frequency rider scan counters or batch updates, use `redis.From(r)` or a named connection via `redis.Connection(r, "reports")`. Use `Pipelined` to batch commands in one round trip and `TxPipelined` for atomic `MULTI/EXEC` blocks:

```go
package tracking

import (
	"errors"
	"fmt"

	"go.laravel.com/redis"
	"go.laravel.com/web"
)

// Lua script for a conditional atomic counter
var trackScan = redis.NewScript(`
local count = redis.call("incr", KEYS[1])
if count == 1 then
    redis.call("expire", KEYS[1], ARGV[1])
end
return count
`)

func RecordHubScan(r *web.Request) *web.Response {
	hubID, err := r.PathInt("hub")
	if err != nil {
		return web.Fail(err)
	}

	// Always check redis.Nil when a key might be missing
	lastRider, err := redis.From(r).Get(r, fmt.Sprintf("hub:%d:last_rider", hubID)).Result()
	if errors.Is(err, redis.Nil) {
		lastRider = "none"
	} else if err != nil {
		return web.Fail(err)
	}

	var todayScans, totalScans *redis.IntCmd
	_, err = redis.From(r).TxPipelined(r, func(tx redis.Pipeliner) error {
		todayScans = tx.Incr(r, fmt.Sprintf("hub:%d:scans:today", hubID))
		totalScans = tx.Incr(r, "deshcourier:scans:total")
		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	burst, err := trackScan.Run(r, redis.From(r), []string{fmt.Sprintf("hub:%d:burst", hubID)}, 60).Int()
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{
		"last_rider":  lastRider,
		"today_scans": todayScans.Val(),
		"total_scans": totalScans.Val(),
		"burst_1m":    burst,
	})
}
```

### 5. Testing Cache Hits and Expiration

Each `tests.New(t)` instance gets an isolated empty `memory` cache. Use `client.Travel` to verify TTL expiration without sleeping:

```go
package feature_test

import (
	"testing"
	"time"

	"go.laravel.com/cache"

	"app/tests"
)

func TestHubStatsCacheExpires(t *testing.T) {
	client := tests.New(t)

	client.Get("/hubs/1/stats").AssertOK()

	cached, err := cache.Has(client.Context(), "hub:1:stats")
	if err != nil || !cached {
		t.Fatalf("expected hub:1:stats to be cached, err=%v", err)
	}

	client.Travel(11 * time.Minute)

	cached, err = cache.Has(client.Context(), "hub:1:stats")
	if err != nil || cached {
		t.Fatalf("expected hub:1:stats to expire after 11m")
	}
}
```

## Production Gotchas and Debugging

- **Using `r` inside a `cache.Flexible` callback:** The background refresh can outlive the HTTP response, so always use the callback's `ctx` parameter, never the handler's `r`.
- **JSON type mismatch:** Cached values are JSON-encoded. Reading a string back with `cache.Get[int]` returns an error rather than `ok=false`.
- **Cache stampede:** Concurrent misses on `cache.Remember` each execute the callback. Coordinate expensive computations with `cache.Lock`.
- **Forgetting `redis.Nil`:** A missing Redis key returns a non-nil error. Always check `errors.Is(err, redis.Nil)` before treating it as a failure.

> [!TIP]
> If you run the `database` cache store in production, schedule `laravel cache:prune` daily so expired rows do not grow the `cache` table indefinitely.

## Hands-On Mini Challenge

Build a `GET /merchants/{merchant}/summary` handler for DeshCourier using `cache.Flexible` (2m fresh, 10m stale). When a new parcel is created, invalidate that merchant's cache key with `cache.Forget(r, key)` and write a test using `client.Travel` to confirm expiration.

## Next Steps

- Control who can access cached endpoints: [Authorization and Policies in Laravel Go](/laravel-go/authorization-and-policies-in-laravel-go)
- Offload heavy report generation to background workers: [Queues and Jobs in Laravel Go](/laravel-go/queues-and-jobs-in-laravel-go)
