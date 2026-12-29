---
id: "build-a-url-shortener-with-laravel-go"
slug: "build-a-url-shortener-with-laravel-go"
locale: "en"
translation_key: "build-a-url-shortener-with-laravel-go"
title_bn: "প্রজেক্ট টিউটোরিয়াল: Laravel Go দিয়ে SMS Tracking Shortlink সার্ভিস তৈরি"
title_en: "Build a High-Speed URL Shortener and Tracking Link Service with Laravel Go"
summary_bn: "Laravel Go (v0.7.0)-এ জিরো-সেশন স্ট্যাটলেস রাউট, HTTP 302 রিডাইরেক্ট, r.Background দিয়ে নন-ব্লকিং অ্যাসিঙ্ক ক্লিক কাউন্টিং, crypto/rand শর্ট কোড জেনারেশন ও ফিচার টেস্টসহ একটি বাস্তব DeshCourier SMS ট্র্যাকিং শর্টলিংক সার্ভিস বানাও।"
summary_en: "Build a real-world DeshCourier SMS tracking shortlink service using Laravel Go (v0.7.0), featuring zero-session stateless routes, HTTP 302 redirects, non-blocking async click counting via r.Background, crypto/rand short code generation, and full feature tests."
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

# Project Tutorial: Building an SMS Tracking Shortlink Service with Laravel Go

In Bangladesh, SMS messages are limited to 160 characters. To handle this, **DeshCourier** sends short links like `https://dsh.bd/t/k9x2pQ` instead of long tracking URLs. As soon as a customer taps the link, they are instantly redirected to the live tracking page, while the click count is tracked asynchronously in the background, ensuring the redirect remains lightning-fast.

This project is compact but teaches three powerful Laravel Go architectural patterns: session-free ultra-fast routing, `302 Found` redirects, and safe background processing using `r.Background`.

## What You Will Learn

- Why redirect routes should be kept as stateless routes, separate from `routes/web.go` (which includes session, cookie, and CSRF overhead).
- Why you should always use `302 Found` (`web.Redirect`) for short links instead of `301`.
- The difference between raw `go func()` and safe `r.Background(func(ctx context.Context) error)`.
- Atomic database `Increment` operations and full feature testing.

## Quick Comparison (Laravel PHP vs. Laravel Go)

| Task | Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- | --- |
| Stateless Route | `Route::withoutMiddleware(['web'])` | Separate stateless route function (no `web` middleware) |
| Click count after response | `defer(fn () => ...)` | `r.Background(func(ctx context.Context) error { ... })` |
| HTTP 302 Redirect | `redirect()->away($url, 302)` | `web.Redirect(link.TargetURL)` |
| Atomic Increment | `DB::table(...)->increment('clicks')` | `db.Table(...).WhereEq("id", id).Increment(ctx, "clicks", 1)` |

Here is a side-by-side look at the redirect + click counting logic:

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

## Non-Blocking Redirect Flow (Mermaid)

```mermaid
sequenceDiagram
    participant U as Customer Phone (SMS Tap)
    participant G as Laravel Go Stateless Route
    participant DB as PostgreSQL / SQLite
    U->>G: GET /t/k9x2pQ (Zero Session/CSRF Overhead)
    G->>DB: SELECT target_url WHERE code = 'k9x2pQ'
    DB-->>G: Row found (id=42)
    G-->>U: HTTP 302 Found -> Live Tracking URL (Fast!)
    Note over G,DB: r.Background runs in the background after sending the response
    G->>DB: UPDATE tracking_links SET clicks = clicks + 1 WHERE id = 42
```

## When to use what (`r.Background` vs. `r.AfterResponse` vs. Queue)

| Mechanism | Use Case | Restart Safe? |
| --- | --- | --- |
| `r.AfterResponse(fn)` | Very short cleanup (e.g., `os.Remove` temp files); holds the connection until finished | No |
| `r.Background(fn)` | Click counters, light webhooks; does not block response, recovers from panics, and drains on graceful shutdown | Drains on shutdown, not on crash |
| `queue.Dispatch(...)` | Payments, COD invoices, urgent SMS that must not be lost | **Yes (Persistent in DB/Redis)** |

## Step-by-Step Implementation

### 1. Migration and Model Setup

```bash
laravel make:migration create_tracking_links_table
```

In your `database/migrations/` file, ensure you add a `Unique()` index to the `code` column to prevent duplicate codes during race conditions:

```go
schema.Create("tracking_links", func(table *schema.Blueprint) {
	table.ID()
	table.String("code", 16).Unique()
	table.String("target_url", 500)
	table.BigInteger("clicks").Default(0)
	table.Timestamps()
})
```

Model file:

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

### 2. Shortlink Creation and Redirect Handler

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

	// Increment click count in a safe background task without blocking the response
	linkID := link.ID
	r.Background(func(ctx context.Context) error {
		_, err := db.Table("tracking_links").
			WhereEq("id", linkID).
			Increment(ctx, "clicks", 1)
		return err
	})

	// 302 Found: Browser will not cache permanently, ensuring every click is counted!
	return web.Redirect(link.TargetURL)
}
```

> [!TIP]
> `r.Background` not only makes the response non-blocking, but it also prevents the server from crashing if the code inside panics, and it waits for running tasks to finish during a graceful shutdown.

### 3. Registering Session-Free Routes

If you register the redirect endpoint in `routes/web.go`, every tap would unnecessarily decrypt session cookies and perform CSRF checks. Instead, register it as a stateless route in `routes/redirects.go`:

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

### 4. Feature Test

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

## Production Gotchas and Debugging

1. **Never pass `r` to a raw `go func()`:** Once the HTTP response is sent, the request context (`r`) is cancelled, which will cause DB queries in a raw goroutine to fail. Even worse, a panic in a raw goroutine will crash the entire Go server! Always use `r.Background(func(ctx context.Context) error)` and pass `ctx` instead of `r`.
2. **The `301` vs `302` trap:** Using `301 Moved Permanently` causes the customer's browser to cache the link permanently. Subsequent taps won't even reach your server, breaking your click analytics.
3. **Open Redirect Security:** Always validate `TargetURL` using `rule.URL` and, if necessary, restrict it to `http/https` schemes (never allow `javascript:`).

## Try It Yourself

**Mini Challenge:** Add an optional `ExpiresAt *time.Time` column to each `TrackingLink`. If the link has expired, the `Redirect` handler should return a `410 Gone` status code and should not increment the click count.

> **Hint:** `if link.ExpiresAt != nil && time.Now().UTC().After(*link.ExpiresAt) { return web.Text("Tracking link expired.").WithStatus(http.StatusGone) }`.

## Next Steps

Congratulations! You have completed all the core guides and two full production projects for Laravel Go. To sharpen your skills, check out the [Laravel Go CLI Cheat Sheet](/laravel-go/laravel-go-cli-cheat-sheet) or explore our [Laravel Rust track](/laravel-rust/getting-started-with-laravel-rust)!
