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
locale: "bn"
---

## কী শিখবে

- Laravel PHP-র `Cache::remember` থেকে Go-র জেনেরিক `cache.Get[T]`, `cache.Remember` এবং `cache.Flexible`-এ মানসিক পরিবর্তন।
- `database`, `redis` এবং `failover` ক্যাশ স্টোর কনফিগার করা এবং `cache.Use` দিয়ে একাধিক স্টোর ব্যবহার করা।
- `cache.Lock` দিয়ে ডিস্ট্রিবিউটেড Atomic Lock বানিয়ে ডাবল COD সেটেলমেন্ট বা ডুপ্লিকেট রিপোর্ট আটকানো।
- `redis.From(r)`, `Pipelined`, `TxPipelined` এবং `redis.NewScript` (Lua) দিয়ে হাই-থ্রুপুট কাউন্টার ও অ্যাটমিক আপডেট।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| কাজের ধরন | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| মান পড়া | `Cache::get('key')` | `cache.Get[T](r, "key")` (টাইপ ব্র্যাকেট বাধ্যতামূলক) |
| রিড + কম্পিউট | `Cache::remember('k', 600, fn() => ...)` | `cache.Remember(r, "k", 10*time.Minute, func(ctx) (T, error))` |
| Stale-while-revalidate | `Cache::flexible('k', [300, 600], fn() => ...)` | `cache.Flexible(r, "k", 5*time.Minute, 10*time.Minute, fn)` |
| নির্দিষ্ট স্টোর | `Cache::store('database')->get(...)` | `cache.Use("database").Remember(...)` |
| Atomic Lock | `Cache::lock('k', 10)->block(5, fn() => ...)` | `cache.Lock("k", 10*time.Second).Run(r, fn)` |
| সরাসরি Redis | `Redis::incr('k')` | `redis.From(r).Incr(r, "k").Result()` |
| টেস্টে মেয়াদ ফুরানো | `Carbon::setTestNow(...)` | `client.Travel(2 * time.Hour)` |

## ক্যাশ ও Stale-While-Revalidate ফ্লো

```mermaid
flowchart TD
    A["Request আসে: hub:dhaka:stats"] --> B{"Cache-এ আছে?"}
    B -->|"Fresh (0-5m)"| C["সরাসরি Cache ভ্যালু রিটার্ন"]
    B -->|"Stale (5-10m)"| D["সাথে সাথে Stale ভ্যালু রিটার্ন"]
    D --> E["Background goroutine নতুন করে রিফ্রেশ করে"]
    B -->|"Expired (10m+) বা Miss"| F["DB কুয়েরি চালিয়ে Cache-এ সেভ ও রিটার্ন"]
```

## কখন ব্যবহার করবে, কখন করবে না

| স্টোর / টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `memory` স্টোর | লোকাল ডেভেলপমেন্ট ও টেস্ট (`tests.New(t)`-এ ডিফল্ট) | একাধিক সার্ভার বা রিস্টার্টে ডেটা ধরে রাখতে চাইলে |
| `database` স্টোর | ছোট-মাঝারি প্রজেক্ট যেখানে আলাদা Redis চালাতে চাও না | প্রতি সেকেন্ডে হাজারো ক্যাশ রিড-রাইট থাকলে |
| `redis` স্টোর | মাল্টি-সার্ভার প্রোডাকশন, Atomic Lock, কাউন্টার ও পাইপলাইন | একদম সিম্পল এক-সার্ভার অ্যাপে বাড়তি ইনফ্রা না চাইলে |
| `failover` স্টোর | প্রাইমারি Redis ডাউন হলেও ক্যাশ রিড চালু রাখতে চাইলে | Atomic Lock-এর জন্য (লক কখনো ফেইলওভার হয় না) |
| `cache.Flexible` | ড্যাশবোর্ড বা রিপোর্টে ১-২ মিনিট পুরনো ডেটা চললে | রিয়েল-টাইম পেমেন্ট ব্যালেন্স বা ইনভেন্টরিতে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. ক্যাশ স্টোর কনফিগার করা ও টেবিল তৈরি

`.env` ফাইলে `CACHE_STORE` সেট করে ডিফল্ট স্টোর বাছাই করো। `database` স্টোর ব্যবহার করলে মাইগ্রেশনে `cache.CreateTables(ctx)` কল করে `cache` ও `cache_locks` টেবিল তৈরি করতে হয়, এবং পুরনো কী মুছতে `laravel cache:prune` চালানো যায়। প্রোডাকশনে Redis-এর সাথে Failover রাখতে চাইলে:

```ini
CACHE_STORE=failover
CACHE_FAILOVER_STORES=redis,database
```

> [!WARNING]
> `failover` স্টোরে সাধারণ রিড-রাইট পরের স্টোরে চলে যায়, কিন্তু **Atomic Lock কখনো ফেইলওভার হয় না**। লক সবসময় লিস্টের প্রথম স্টোর ব্যবহার করে, যাতে স্প্লিট-ব্রেইন না ঘটে।

### ২. DeshCourier হাব ড্যাশবোর্ডে `cache.Remember` ও `cache.Flexible`

মার্চেন্ট ড্যাশবোর্ডে আজকের পার্সেল স্ট্যাটস প্রতিবার DB কুয়েরি না করে `cache.Flexible` দিয়ে ৫ মিনিট ফ্রেশ এবং ১০ মিনিট পর্যন্ত stale-while-revalidate হিসেবে সার্ভ করা যায়:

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

	// ৫ মিনিট ফ্রেশ, ৫ থেকে ১০ মিনিটে সাথে সাথে stale ডেটা দিয়ে ব্যাকগ্রাউন্ডে রিফ্রেশ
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

যদি একদম সিঙ্গেল-ইউজ ভ্যালু পড়ে সাথে সাথে মুছে ফেলতে চাও (যেমন রাইডার হ্যান্ডওভার OTP), তবে `cache.Pull[string](r, "otp:rider:12")` ব্যবহার করো। আর আলাদা স্টোর ধরতে `cache.Use("database")` কল করো।

### ৩. ডাবল COD সেটেলমেন্ট আটকাতে Atomic Lock

মার্চেন্ট যদি দুবার "Settle COD" বাটনে ক্লিক করে, `cache.Lock` নিশ্চিত করবে একই সময়ে একটি রিকোয়েস্টই সেটেলমেন্ট চালাবে। ফাংশন রিটার্ন করলে বা প্যানিক করলেও `Run` নিজে থেকেই লক ছেড়ে দেয়:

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
		// এখানে COD সেটেলমেন্ট জেনারেট ও লেজার আপডেট হবে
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

### ৪. সরাসরি Redis, Pipelines, Transactions ও Lua স্ক্রিপ্ট

হাই-ফ্রিকোয়েন্সি রাইডার ট্র্যাকিং বা ব্যাচ কাউন্টার রিসেটের জন্য `redis.From(r)` বা নির্দিষ্ট কানেকশন `redis.Connection(r, "reports")` ব্যবহার করো। একসাথে অনেক কমান্ড পাঠাতে `Pipelined` এবং অ্যাটমিক `MULTI/EXEC` ব্লকের জন্য `TxPipelined` ব্যবহার হয়:

```go
package tracking

import (
	"errors"
	"fmt"

	"go.laravel.com/redis"
	"go.laravel.com/web"
)

// কন্ডিশনাল অ্যাটমিক কাউন্টারের জন্য Lua স্ক্রিপ্ট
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

	// নির্দিষ্ট কী না থাকলে redis.Nil চেক করতে হয়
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

### ৫. ক্যাশ ও মেয়াদ ফুরানো টেস্ট করা

টেস্টে প্রতিটি `tests.New(t)` আলাদা ফাঁকা `memory` ক্যাশ পায়। `client.Travel` দিয়ে অপেক্ষা না করেই ক্যাশ এক্সপায়ার হওয়া টেস্ট করা যায়:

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

## প্রোডাকশন গটচা ও ডিবাগিং

- **`cache.Flexible` কলব্যাকের ভেতর `r` ব্যবহার করা:** ব্যাকগ্রাউন্ড রিফ্রেশ রিকোয়েস্ট শেষ হওয়ার পরও চলতে পারে, তাই কলব্যাকের ভেতর সবসময় প্যারামিটারের `ctx` ব্যবহার করো, হ্যান্ডলারের `r` নয়।
- **JSON টাইপ মিসম্যাচ:** ক্যাশ ভ্যালু JSON হিসেবে সেভ হয়। `cache.Get[int]` দিয়ে স্ট্রিং পড়তে গেলে `ok=false` নয়, সরাসরি error রিটার্ন করে।
- **থান্ডারিং হার্ড (Cache Stampede):** `cache.Remember` একসাথে মিস হলে একাধিক রিকোয়েস্ট একসাথে DB হিট করে। খুব ভারী রিপোর্টের জন্য `cache.Lock` দিয়ে কোঅর্ডিনেট করো।
- **`redis.Nil` না চেক করা:** Redis-এ কী না থাকলে `err != nil` সত্য হয়। মিসিং কী হ্যান্ডল করতে সবসময় `errors.Is(err, redis.Nil)` চেক করো।

> [!TIP]
> `database` ক্যাশ স্টোর চালালে টাস্ক শিডিউলারে প্রতিদিন একবার `laravel cache:prune` যোগ করে রাখো, না হলে `cache` টেবিল বাড়তেই থাকবে।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য `GET /merchants/{merchant}/summary` হ্যান্ডলার বানাও যেটি `cache.Flexible` ব্যবহার করে ২ মিনিট ফ্রেশ ও ১০ মিনিট stale সার্ভ করবে। পাশাপাশি যখন কোনো নতুন পার্সেল তৈরি হবে, `cache.Forget(r, key)` দিয়ে সেই মার্চেন্টের ক্যাশ ইনভ্যালিডেট করো এবং `client.Travel` দিয়ে এক্সপায়ার টেস্ট লেখো।

## পরবর্তী ধাপ

- ক্যাশড রিকোয়েস্টে কে কী দেখতে পারবে তা নিয়ন্ত্রণ করতে পড়ো: [Laravel Go-তে অথরাইজেশন ও পলিসি](/laravel-go/authorization-and-policies-in-laravel-go)
- ব্যাকগ্রাউন্ড জব দিয়ে ভারী রিপোর্ট বানাতে পড়ো: [Laravel Go-তে কিউ ও জবস](/laravel-go/queues-and-jobs-in-laravel-go)
