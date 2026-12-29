---
id: "build-a-url-shortener-with-laravel-go"
slug: "build-a-url-shortener-with-laravel-go"
locale: "bn"
translation_key: "build-a-url-shortener-with-laravel-go"
title_bn: "প্রজেক্ট টিউটোরিয়াল: Laravel Go দিয়ে SMS Tracking Shortlink সার্ভিস তৈরি"
title_en: "Build a High-Speed URL Shortener and Tracking Link Service with Laravel Go"
summary_bn: "Laravel Go (v0.7.0)-এ জিরো-সেশন স্ট্যাটলেস রাউট, HTTP 302 রিডাইরেক্ট, r.Background দিয়ে নন-ব্লকিং অ্যাসিঙ্ক ক্লিক কাউন্টিং, crypto/rand শর্ট কোড জেনারেশন ও ফিচার টেস্টসহ একটি বাস্তব DeshCourier SMS ট্র্যাকিং শর্টলিংক সার্ভিস বানাও।"
content_type: "project-tutorial"
track: "laravel-go"
category: "project-tutorial"
tags: ["project-tutorial", "routing", "background-work", "redirects", "laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["getting-started-with-laravel-go", "routing-and-handlers-in-laravel-go", "models-and-relationships-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Context & Background Work"
    url: "https://laravel.com/go/docs/context"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Routing"
    url: "https://laravel.com/go/docs/routing"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Responses"
    url: "https://laravel.com/go/docs/responses"
    kind: "official-docs"
---

# প্রজেক্ট টিউটোরিয়াল: Laravel Go দিয়ে SMS Tracking Shortlink সার্ভিস তৈরি

বাংলাদেশে কুরিয়ারের SMS-এ ১৬০ অক্ষরের সীমা থাকে, তাই **DeshCourier** কাস্টমারকে লম্বা ট্র্যাকিং URL না পাঠিয়ে ছোট লিংক পাঠায়: `https://dsh.bd/t/k9x2pQ`। কাস্টমার লিংকে ট্যাপ করা মাত্রই তাৎক্ষণিক লাইভ ট্র্যাকিং পেজে রিডাইরেক্ট হবে, আর পেছনে অ্যাসিঙ্কভাবে ক্লিক সংখ্যা গুনে রাখা হবে যেন রিডাইরেক্ট ১ মিলিসেকেন্ডও ধীর না হয়!

এই প্রজেক্টটা ছোট হলেও এতে Laravel Go-র তিনটি দারুণ আর্কিটেকচারাল কৌশল শেখা হয়: সেশন-ফ্রি আল্ট্রা-ফাস্ট রাউট, `302 Found` রিডাইরেক্ট, আর `r.Background` দিয়ে নিরাপদ ব্যাকগ্রাউন্ড কাজ।

## কী শিখবে

- কেন রিডাইরেক্ট রাউটকে `routes/web.go` (সেশন + কুকি + CSRF) থেকে আলাদা স্ট্যাটলেস রাউট হিসেবে রাখা উচিত।
- কেন শর্টলিংকে `301` না দিয়ে সবসময় `302 Found` (`web.Redirect`) দিতে হয়।
- কাঁচা `go func()` বনাম নিরাপদ `r.Background(func(ctx context.Context) error)` ব্যবহারের পার্থক্য।
- অ্যাটমিক ডেটাবেস `Increment` এবং সম্পূর্ণ ফিচার টেস্ট।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| কাজ | Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- | --- |
| সেশন ছাড়া রাউট | `Route::withoutMiddleware(['web'])` | আলাদা স্ট্যাটলেস রাউট ফাংশন (`web` মিডলওয়্যার নেই) |
| রেসপন্সের পর ক্লিক কাউন্ট | `defer(fn () => ...)` | `r.Background(func(ctx context.Context) error { ... })` |
| HTTP 302 রিডাইরেক্ট | `redirect()->away($url, 302)` | `web.Redirect(link.TargetURL)` |
| অ্যাটমিক ইনক্রিমেন্ট | `DB::table(...)->increment('clicks')` | `db.Table(...).WhereEq("id", id).Increment(ctx, "clicks", 1)` |

পাশাপাশি রিডাইরেক্ট + ক্লিক কাউন্টিং দেখো:

```php
// Laravel PHP
defer(fn () => DB::table('tracking_links')->where('id', $link->id)->increment('clicks'));
return redirect()->away($link->target_url, 302);
```

```go
// Laravel Go (v0.7.0)
linkID := link.ID
r.Background(func(ctx context.Context) error {
	_, err := db.Table("tracking_links").WhereEq("id", linkID).Increment(ctx, "clicks", 1)
	return err
})
return web.Redirect(link.TargetURL)
```

## নন-ব্লকিং রিডাইরেক্ট ফ্লো (Mermaid)

```mermaid
sequenceDiagram
    participant U as Customer Phone (SMS Tap)
    participant G as Laravel Go Stateless Route
    participant DB as PostgreSQL / SQLite
    U->>G: GET /t/k9x2pQ (Zero Session/CSRF Overhead)
    G->>DB: SELECT target_url WHERE code = 'k9x2pQ'
    DB-->>G: Row found (id=42)
    G-->>U: HTTP 302 Found -> Live Tracking URL (Fast!)
    Note over G,DB: রেসপন্স পাঠিয়ে দিয়েই পেছনে r.Background চলে
    G->>DB: UPDATE tracking_links SET clicks = clicks + 1 WHERE id = 42
```

## কখন ব্যবহার করবে, কখন করবে না (`r.Background` বনাম `r.AfterResponse` বনাম Queue)

| মেকানিজম | কখন ব্যবহার করবে | রিস্টার্ট সেফ? |
| --- | --- | --- |
| `r.AfterResponse(fn)` | অতি ছোট ক্লিনআপ (যেমন টেম্প ফাইল `os.Remove`); কানেকশন শেষ হওয়া পর্যন্ত ধরে রাখে | না |
| `r.Background(fn)` | ক্লিক কাউন্টার, হালকা ওয়েবহুক; রেসপন্স ব্লক করে না, প্যানিক রিকভার করে ও গ্রেসফুল শাটডাউনে ড্রেন হয় | শাটডাউনে ড্রেন হয়, ক্র্যাশে না |
| `queue.Dispatch(...)` | পেমেন্ট, COD ইনভয়েস, জরুরি SMS যা কোনোভাবেই হারানো যাবে না | **হ্যাঁ (DB/Redis-এ স্থায়ী)** |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. মাইগ্রেশন ও মডেল তৈরি

```bash
laravel make:migration create_tracking_links_table
```

`database/migrations/` ফাইলে `code` কলামে অবশ্যই `Unique()` ইনডেক্স দাও যাতে রেস কন্ডিশনে ডুপ্লিকেট কোড তৈরি না হয়:

```go
schema.Create("tracking_links", func(table *schema.Blueprint) {
	table.ID()
	table.String("code", 16).Unique()
	table.String("target_url", 500)
	table.BigInteger("clicks").Default(0)
	table.Timestamps()
})
```

মডেল ফাইল:

```go
// models/tracking_link.go
package models

import "time"

type TrackingLink struct {
	ID        int64
	Code      string
	TargetURL string
	Clicks    int64
	CreatedAt time.Time
	UpdatedAt time.Time
}
```

### ২. শর্টলিংক তৈরি ও রিডাইরেক্ট হ্যান্ডলার

```go
// handlers/links/links.go
package links

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"net/http"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type CreateLink struct {
	TargetURL string `json:"target_url"`
}

func (f *CreateLink) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.TargetURL, rule.Required, rule.URL, rule.Max(500)),
	)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[CreateLink]()
	if err != nil {
		return web.Fail(err)
	}

	buf := make([]byte, 6)
	_, _ = rand.Read(buf)
	code := base64.RawURLEncoding.EncodeToString(buf)

	link := models.TrackingLink{
		Code:      code,
		TargetURL: form.TargetURL,
	}
	if err := model.Create(r, &link); err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{
		"code":      link.Code,
		"short_url": "/t/" + link.Code,
	}).WithStatus(http.StatusCreated)
}

func Redirect(r *web.Request) *web.Response {
	code := r.PathValue("code")
	link, err := model.Query[models.TrackingLink]().
		WhereEq("code", code).
		First(r)
	if err != nil {
		return web.Abort(http.StatusNotFound)
	}

	// রেসপন্স ব্লক না করে নিরাপদ ব্যাকগ্রাউন্ডে ক্লিক কাউন্ট বাড়াও
	linkID := link.ID
	r.Background(func(ctx context.Context) error {
		_, err := db.Table("tracking_links").
			WhereEq("id", linkID).
			Increment(ctx, "clicks", 1)
		return err
	})

	// 302 Found: ব্রাউজার পার্মানেন্ট ক্যাশ করবে না, তাই প্রতি ক্লিক কাউন্ট হবে!
	return web.Redirect(link.TargetURL)
}
```

> [!TIP]
> `r.Background` শুধু রেসপন্স নন-ব্লকিং করে তাই নয়, ভেতরের কোড প্যানিক করলেও সার্ভার ক্র্যাশ হতে দেয় না এবং গ্রেসফুল শাটডাউনের সময় রানিং কাজগুলো শেষ হওয়ার জন্য অপেক্ষা করে।

### ৩. সেশন-ফ্রি আলাদা রাউট রেজিস্ট্রেশন

রিডাইরেক্ট এন্ডপয়েন্টকে `routes/web.go`-এ রাখলে প্রতিটি ট্যাপে অযথা সেশন কুকি ডিক্রিপ্ট ও CSRF চেক হতো। তাই `routes/redirects.go`-এ আলাদা স্ট্যাটলেস রাউট হিসেবে রেজিস্টার করো:

```go
// routes/redirects.go
package routes

import (
	"go.laravel.com/config"
	"go.laravel.com/routing"

	"app/handlers/links"
)

func Redirects(route *routing.Router, cfg *config.Config) {
	route.Get("/t/{code}", links.Redirect)
}
```

### ৪. ফিচার টেস্ট

```go
package feature_test

import (
	"testing"

	"go.laravel.com/model"

	"app/models"
	"app/tests"
)

func TestTrackingShortlinkRedirectsAndCountsClick(t *testing.T) {
	client := tests.New(t)

	link := models.TrackingLink{
		Code:      "dhk2026",
		TargetURL: "https://deshcourier.com/track/DSH-9981",
	}
	if err := model.Create(client.Context(), &link); err != nil {
		t.Fatal(err)
	}

	client.Get("/t/dhk2026").AssertRedirect("https://deshcourier.com/track/DSH-9981")

	updated, err := model.Find[models.TrackingLink](client.Context(), link.ID)
	if err != nil {
		t.Fatal(err)
	}
	if updated.Clicks != 1 {
		t.Fatalf("expected 1 click, got %d", updated.Clicks)
	}
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

1. **কখনো কাঁচা `go func()` দিয়ে `r` পাস করবে না:** HTTP রেসপন্স পাঠানো শেষ হলেই `r` (রিকোয়েস্ট কনটেক্সট) ক্যানসেল হয়ে যায়, ফলে কাঁচা গো-রুটিনের DB কোয়েরি ফেল করবে। আরও ভয়াবহ হলো, কাঁচা গো-রুটিনে প্যানিক হলে পুরো Go সার্ভার ক্র্যাশ করে! সবসময় `r.Background(func(ctx context.Context) error)` ব্যবহার করো এবং ভেতরে `r` নয়, `ctx` পাস করো।
2. **`301` বনাম `302` ফাঁদ:** `301 Moved Permanently` দিলে কাস্টমারের ব্রাউজার লিংকটি স্থায়ীভাবে ক্যাশ করে ফেলে, ফলে দ্বিতীয়বার ট্যাপ করলে সার্ভার আর কোনো রিকোয়েস্টই পায় না এবং ক্লিক অ্যানালিটিক্স ভেঙে যায়।
3. **ওপেন রিডাইরেক্ট সিকিউরিটি:** `TargetURL` অবশ্যই `rule.URL` এবং প্রয়োজনে শুধুমাত্র `http/https` স্কিম (কখনো `javascript:` নয়) ভ্যালিডেট করবে।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ:** প্রতিটি `TrackingLink`-এ একটি অপশনাল `ExpiresAt *time.Time` কলাম যোগ করো। লিংকের মেয়াদ শেষ হয়ে গেলে `Redirect` হ্যান্ডলার `410 Gone` স্ট্যাটাস কোড রিটার্ন করবে এবং ক্লিক কাউন্ট বাড়াবে না।

> **হিন্ট:** `if link.ExpiresAt != nil && time.Now().UTC().After(*link.ExpiresAt) { return web.Text("Tracking link expired.").WithStatus(http.StatusGone) }`।

## পরবর্তী ধাপ

অভিনন্দন! তুমি Laravel Go-এর সব কোর গাইড ও দুটি পূর্ণাঙ্গ প্রোডাকশন প্রজেক্ট শেষ করেছো। এবার তোমার অর্জিত জ্ঞান ঝালাই করতে দেখতে পারো [Laravel Go CLI Cheat Sheet](/laravel-go/laravel-go-cli-cheat-sheet) অথবা আমাদের [Laravel Rust ট্র্যাক](/laravel-rust/getting-started-with-laravel-rust)!
