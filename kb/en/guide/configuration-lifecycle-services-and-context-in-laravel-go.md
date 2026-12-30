---
id: "configuration-lifecycle-services-and-context-in-laravel-go"
slug: "configuration-lifecycle-services-and-context-in-laravel-go"
translation_key: "configuration-lifecycle-services-and-context-in-laravel-go"
title_bn: "Laravel Go আর্কিটেকচার: কনফিগারেশন, লাইফসাইকল, সার্ভিস ও কনটেক্সট"
title_en: "Laravel Go Architecture: Configuration, Lifecycle, Services and Context"
summary_bn: "Laravel Go (v0.7.0)-এ টাইপড config.Config ও env হেল্পার, ডিরেক্টরি স্ট্রাকচার, রিকোয়েস্ট লাইফসাইকল, services/services.go ডিপেন্ডেন্সি ওয়্যারিং, এবং laravel.Once / OnceFor / r.Background কনটেক্সট শেখো।"
content_type: "guide"
track: "laravel-go"
category: "getting-started"
tags: ["architecture", "configuration", "services", "context", "lifecycle", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["getting-started-with-laravel-go", "laravel-go-vs-laravel-php"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Configuration"
    url: "https://laravel.com/go/docs/configuration"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Request Lifecycle"
    url: "https://laravel.com/go/docs/lifecycle"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Services"
    url: "https://laravel.com/go/docs/services"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - The Context"
    url: "https://laravel.com/go/docs/context"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Directory Structure"
    url: "https://laravel.com/go/docs/structure"
    kind: "official-docs"
locale: "en"
summary_en: "Understand Laravel Go (v0.7.0) architecture: typed config.Config and env helpers, directory structure, request lifecycle, services/services.go wiring, laravel.Once/OnceFor memoization, and r.Background."
---

## What You Will Learn

- How Laravel Go replaces PHP config arrays and the IoC container with typed `config.Config` and `services/services.go`.
- The boot lifecycle across HTTP servers, queue workers, and CLI commands from `bootstrap/app.go`.
- Carrying the app on `context.Context`, per-request memoization with `laravel.Once` / `laravel.OnceFor`, and safe background work via `r.Background`.
- Local development (`laravel dev`) and project directory layout.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Architecture Layer | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Configuration | `config/*.php` arrays | Typed `config.Config` + `env.String(...)` |
| Reading config | `config('app.env')` | `config.From(r).App.Env` |
| Dependency injection | Service Container + `AppServiceProvider` | `services/services.go` struct + interfaces |
| Per-request memoization | `once(fn() => ...)` | `laravel.Once` and `laravel.OnceFor` |
| Post-response work | `defer(fn() => ...)` | `r.Background(func(ctx context.Context) { ... })` |

## Application Boot and Context Lifecycle

```mermaid
flowchart TD
    A["main.go -> bootstrap.Options()"] --> B["Load config.Config (.env + configure)"]
    B --> C["Wire services.New(...) interfaces"]
    C --> D["Boot HTTP Server / Queue Worker / CLI Command"]
    D --> E["Attach App to per-request context.Context"]
    E --> F["Handler -> cache / db / mail / laravel.Once"]
    F --> G["Graceful Shutdown: drain active requests"]
```

## When to Use, When to Avoid

| Pattern | When to Use | When to Avoid |
| --- | --- | --- |
| `services/services.go` interface | External payment gateways (bKash/SSLCommerz) or geocoders you fake in tests | Pure helper functions (avoid unnecessary interfaces) |
| `laravel.Once` / `OnceFor` | Avoiding repeated DB lookups within the same request | Cross-request caching (use `cache.Remember` instead) |
| `r.Background` | Lightweight fire-and-forget work after responding | Critical payments or emails (use `queue` for durable retries) |

## Step-by-Step Implementation

### 1. Typed Configuration (`config.From(r)`)

Register extra database or Redis connections inside `configure` in `bootstrap/app.go` and read typed values anywhere with `config.From(r)`:

```go
func configure(cfg *config.Config, env *config.Env) {
	cfg.Database.Connections = map[string]config.Connection{
		"reporting": {URL: env.String("REPORTING_DATABASE_URL")},
	}
}

// Read environment in a handler:
appEnv := config.From(r).App.Env
```

### 2. Interface-Driven Wiring in `services/services.go`

Type external integrations as interfaces in `services/services.go` so production wires the real client while tests swap in a fake cleanly:

```go
// services/services.go
package services

import "app/geo"

type Services struct {
	Geocoder geo.Geocoder
}

func New() *Services {
	return &Services{
		Geocoder: geo.NewNominatim(),
	}
}
```

### 3. Per-Request Memoization with `laravel.Once` and `laravel.OnceFor`

When multiple policies or helpers look up the same `Hub` during one request, `laravel.OnceFor` ensures the DB query runs only once:

```go
var FindHub = laravel.OnceFor(func(ctx context.Context, id int64) (models.Hub, error) {
	return model.Find[models.Hub](ctx, id)
})
```

## Production Gotchas and Debugging

- **Raw `go func()` inside handlers:** Spawning a raw goroutine with `r` cancels its context as soon as the response finishes, causing DB and cache calls to fail. Always use `r.Background` or a queued job.
- **Package-level global state:** Parallel tests (`tests.New(t)`) boot isolated app instances per test; global state causes data races. Always pass `ctx`.

> [!TIP]
> During local development, `laravel dev` coordinates Go auto-rebuild, Vite, and log streaming in a single terminal.

## Hands-On Mini Challenge

Create a `FindActiveMerchant` helper using `laravel.OnceFor` for DeshCourier and call it twice inside a single handler to confirm only one database query executes.

## Next Steps

- Secure passwords, secrets, 2FA, and OAuth: [Laravel Go Security Toolkit](/laravel-go/security-hashing-encryption-2fa-and-social-login-in-laravel-go)
