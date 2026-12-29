---
id: "laravel-go-vs-laravel-php"
slug: "laravel-go-vs-laravel-php"
locale: "en"
translation_key: "laravel-go-vs-laravel-php"
title_bn: "Laravel Go বনাম Laravel PHP: প্রতিদিনের কোডে কী বদলায় এবং কখন সুইচ করবে"
title_en: "Laravel Go vs Laravel PHP: What Changes and When to Switch"
summary_bn: "Laravel PHP ডেভেলপার হিসেবে Laravel Go (v0.7.0)-এ এলে হ্যান্ডলার, এরর হ্যান্ডলিং, সার্ভিস, মডেল, ভ্যালিডেশন ও ডিপ্লয়মেন্টে কী বদলায় এবং PHP, Go ও Rust-এর মধ্যে কোনটা বেছে নেবে তার বাস্তব গাইড।"
summary_en: "A practical guide for Laravel PHP developers transitioning to Laravel Go (v0.7.0), covering changes in handlers, error handling, services, models, validation, and deployment, along with a decision matrix for PHP, Go, and Rust."
content_type: "comparison"
track: "laravel-go"
category: "comparison"
tags: ["comparison", "laravel-go", "laravel-php", "architecture", "mental-model"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 9
prerequisites: ["getting-started-with-laravel-go"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Request Lifecycle"
    url: "https://laravel.com/go/docs/lifecycle"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Services"
    url: "https://laravel.com/go/docs/services"
    kind: "official-docs"
  - label: "Laravel Go Official Upgrade Guide (v0.4.0 - v0.7.0)"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Laravel Go vs Laravel PHP: What Changes and When to Switch

The first question many developers ask is: "Is Laravel Go here to replace Laravel PHP?" The short answer is **no**. Laravel PHP remains the fastest and most mature ecosystem for web development. Laravel Go exists for scenarios where you want the familiar Laravel structure but need Go features like a single binary, low memory footprint, and high concurrency.

## What You Will Learn

- 8 things that change daily when moving from Laravel PHP to Laravel Go.
- The three core mental models: **No Service Container, No Magic, Errors as Values**.
- Important type-safety rules for `v0.6.0` and `v0.7.0` (`BuildServices` pointers and `numeric.Decimal.Equal`).
- A decision matrix for **Laravel PHP vs Laravel Go vs Laravel Rust** for production teams.

## Quick Comparison (Laravel PHP vs Laravel Go)

| Feature | Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- | --- |
| Handler | Controller class + Constructor DI | Plain function `func(r *web.Request) *web.Response` |
| Error Handling | Throwing Exceptions (`try/catch`) | Explicit `(T, error)` return + `web.Fail(err)` |
| Service Container | Reflection-based IoC Container & Facades | Typed `Services` struct (`services/services.go`) |
| Model & ORM | ActiveRecord Eloquent + Magic properties | `model.Model` struct + Generic `model.Query[T]()` |
| N+1 Lazy Loading | Enabled by default (slow if not careful) | Completely forbidden (Always Explicit Eager Load) |
| Validation | `FormRequest` class + String rules | Go `struct` + Compile-time field pointer rules |
| Configuration | Untyped `config('app.url')` array | Typed `cfg *config.Config` struct |
| Production Artifact | Nginx + PHP-FPM + `vendor/` | A single static binary `./app` |

Compare the code for updating a parcel status in DeshCourier side-by-side:

```php
// Laravel PHP
public function markDelivered(Request $request, Parcel $parcel, SmsGateway $sms)
{
    $parcel->update(['status' => 'delivered']);
    $sms->send($parcel->recipient_phone, "Parcel {$parcel->tracking_code} delivered!");

    return back();
}
```

```go
// Laravel Go (v0.7.0)
func MarkDelivered(r *web.Request) *web.Response {
	parcel, err := model.FromRoute[models.Parcel](r)
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, &parcel, db.Values{"status": "delivered"}); err != nil {
		return web.Fail(err)
	}

	sms := services.From(r).SMS
	if err := sms.Send(r.Context(), parcel.RecipientPhone, "Parcel "+parcel.TrackingCode+" delivered!"); err != nil {
		return web.Fail(err)
	}

	return web.Back()
}
```

Notice that in the Go version, there is no "hidden magic." It is explicitly clear where the database query happens, where errors might occur, and where the `SMS` service originates.

## Architecture Comparison: PHP-FPM vs Go Single Binary

```mermaid
flowchart TB
    subgraph PHP["Laravel PHP (Shared-Nothing per Request)"]
        P1[Nginx] --> P2[PHP-FPM Worker Pool]
        P2 --> P3[Boot Framework per Request / Octane]
        P3 --> P4[Controller + IoC Container]
    end

    subgraph GO["Laravel Go (Single Compiled Binary)"]
        G1[HTTP Request] --> G2[./app net/http Server]
        G2 --> G3[Lightweight Goroutine per Request]
        G3 --> G4[Pre-initialized Services + Pooled DB]
    end
```

## When to Use It (and When Not To)

| Project Type | Best Choice | Why? |
| --- | --- | --- |
| E-commerce backoffice, CMS, Agency client sites | **Laravel PHP** | Nothing beats Filament, Cashier, Spatie packages, and rapid delivery speed. |
| Courier tracking API, Webhook processor, High-traffic SaaS backend | **Laravel Go** | Handles thousands of requests with low RAM, fast compilation, simple Go syntax, and single binary deployment. |
| Real-time Fintech ledger, Critical pause-free systems | **Laravel Rust** | No garbage collector, compile-time ownership, and memory safety. |

## Step-by-Step Implementation: 4 Major Mental Shifts

### 1. Errors are Values, Not Exceptions

In PHP, calling `findOrFail` throws an exception, and the framework's global handler displays a 400/404. In Go, every function returns `(result, error)`. Laravel Go makes this clean using `web.Fail(err)`:
- If `model.FromRoute` does not find a row, `web.Fail(err)` automatically returns a `404`.
- If `r.Validate` fails, `web.Fail(err)` automatically returns a `422` (API) or a flashed redirect (Web/Inertia).
- If `auth.Allow(false)` is triggered, `web.Fail(err)` automatically returns a `403`.

### 2. Typed `Services` Struct Instead of IoC Container

Instead of service providers and reflection bindings, initialize all your clients (e.g., SSLCommerz, SMS Gateway, S3 Client) once in `services/services.go`:

```go
package services

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/config"
)

type Services struct {
	SMS *SMSClient
}

func New(cfg *config.Config) (*Services, error) {
	return &Services{
		SMS: NewSMSClient(cfg.String("SMS_API_KEY")),
	}, nil
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}
```

> [!NOTE]
> **Version Update (`v0.6.0+`):** From `v0.6.0` onwards, the `laravel.BuildServices` constructor stores the returned pointer or interface exactly as it is. Therefore, if the constructor returns `*Services`, use `laravel.ServicesOf[*Services](ctx)` (not `**Services` as in older versions).

### 3. No Hidden Lazy Loading

In Eloquent, writing `$parcel->merchant->name` inside a loop might trigger 100 SQL queries without you realizing it (the N+1 problem). In Laravel Go, if you do not load it using `With("merchant")`, `parcel.Merchant` remains `nil`. This prevents N+1 bugs from ever reaching production.

### 4. Handling Money and `numeric.Decimal` (`v0.7.0`)

Using floats for DeshCourier's COD calculations or fintech amounts is dangerous. Use Laravel Go's `numeric.Decimal`, but note that from `v0.7.0` onwards, two `Decimal` values can never be compared using `==`:

```go
// Correct (v0.7.0+)
if parcel.CodAmount.Equal(collectedAmount) {
	// Correct amount collected
}
```

> [!WARNING]
> **`v0.7.0` Breaking Change:** Using `numeric.Decimal` or structs containing `Decimal` fields with `==` or as map keys will cause a compile error. Always use `.Equal(...)` or `.Cmp(...)`.

## Production Gotchas and Debugging

1. **Package Ecosystem Gap**: Go does not have drop-in admin or billing packages like Filament or Cashier. However, you can directly use Go's rich standard library and `net/http` packages.
2. **Pointer `nil` Panic**: Accessing `parcel.Merchant.Name` without `With("merchant")` will cause a `nil pointer dereference`. Always ensure eager-loading or check `if parcel.Merchant != nil`.
3. **Embedding Migrations and Templates in Binary**: You do not need Go or source code on the production server, but you must ensure Vite's `public/build` or `ASSET_URL` CDN setup is correct (from `v0.7.0`, `ASSET_URL` is effective at runtime).

## Try It Yourself

**Mini Challenge (5 minutes):**
Choose a controller method from your current Laravel PHP project (e.g., creating an order or parcel) and map these 3 things on paper or in a Go file: (1) The handler signature, (2) The validation struct, and (3) Which errors will be passed to `web.Fail(err)`.

> [!TIP]
> **Solution Hint:** You will see that PHP's `try/catch` and `abort_if` patterns reduce down to a clean `if err != nil { return web.Fail(err) }` pattern in Go.

## Next Steps

To get comfortable with daily development and production commands, read: [Laravel Go CLI Cheat Sheet: Complete reference for 'laravel' and './app' commands](/learn/laravel-go/laravel-go-cli-cheat-sheet).
