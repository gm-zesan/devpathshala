---
id: "routing-and-handlers-in-laravel-go"
slug: "routing-and-handlers-in-laravel-go"
locale: "en"
translation_key: "routing-and-handlers-in-laravel-go"
title_bn: "Laravel Go-তে রাউটিং ও হ্যান্ডলার: ফাংশন, Route Model Binding ও net/http"
title_en: "Routing and Handlers in Laravel Go for Laravel Developers"
summary_bn: "Laravel Go (v0.7.0)-এ routes/web.go, প্লেইন Go হ্যান্ডলার, v0.4.0+ অপশনাল প্যারামিটারসহ model.FromRoute, গ্রুপ, রিসোর্স রাউট, মিডলওয়্যার, urls.Route ও স্ট্যান্ডার্ড net/http হ্যান্ডলার মাউন্ট করা শেখো।"
summary_en: "Learn how to manage routes in routes/web.go, use plain Go handlers, implement model.FromRoute (with optional parameters from v0.4.0+), route groups, resource routes, middleware, urls.Route, and mount standard net/http handlers in Laravel Go (v0.7.0)."
content_type: "guide"
track: "laravel-go"
category: "routing"
tags: ["routing", "handlers", "middleware", "net-http", "laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 10
prerequisites: ["getting-started-with-laravel-go", "laravel-go-vs-laravel-php"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Routing"
    url: "https://laravel.com/go/docs/routing"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Handlers"
    url: "https://laravel.com/go/docs/handlers"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Middleware"
    url: "https://laravel.com/go/docs/middleware"
    kind: "official-docs"
  - label: "Laravel Go Official Upgrade Guide (v0.4.0 - v0.6.0)"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Routing and Handlers in Laravel Go: Functions, Route Model Binding, and `net/http`

In Laravel PHP, every route typically maps to a Controller class method, and the framework uses reflection to inject models. In Laravel Go, things are simpler and faster: **there are no Controller classes**. Every handler is just a standard Go function: `func(r *web.Request) *web.Response`.

## What You Will Learn

- Organizing routes in `routes/web.go`, `routes/api.go`, and custom route files (e.g., `routes/webhooks.go`).
- Clean Route Model Binding using `r.PathValue`, `r.PathInt`, and the generic `model.FromRoute[T](r)`.
- Creating route groups (`Prefix`, `Middleware`, `Group`), `route.Resource`, and named URLs using `urls.Route`.
- Writing custom middleware and mounting standard Go `net/http` handlers (like Prometheus `/metrics`) directly.

## Quick Comparison (Laravel PHP vs. Laravel Go)

| Feature | Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- | --- |
| Route Registration | `Route::get('/parcels/{parcel:tracking_code}', [ParcelController::class, 'show'])->name('parcels.show')` | `route.Get("/parcels/{parcel:tracking_code}", parcels.Show).Name("parcels.show")` |
| Route Model Binding | Automatic `show(Parcel $parcel)` | Explicit `model.FromRoute[models.Parcel](r)` |
| Route Groups | `Route::prefix('/merchant')->middleware('auth')->group(...)` | `route.Prefix("/merchant").Middleware(auth.Authenticate{}).Group(func(route *routing.Router) { ... })` |
| Resource Routes | `Route::resource('parcels', ParcelController::class)` | `route.Resource("parcels", routing.Resource{ Index: ..., Show: ... })` |
| Named URLs | `route('parcels.show', $parcel)` | `urls.Route(r, "parcels.show", &parcel)` |
| Redirects | `to_route('parcels.show', $parcel)` | `web.RedirectRoute("parcels.show", &parcel)` |

Compare the code side-by-side:

```php
// Laravel PHP: routes/web.php
Route::prefix('/merchant')
    ->middleware(['auth'])
    ->group(function () {
        Route::resource('parcels', ParcelController::class)->only(['index', 'show', 'store']);
    });
```

```go
// Laravel Go (v0.7.0): routes/web.go
package routes

import (
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/routing"

	"app/handlers/parcels"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/track/{parcel:tracking_code}", parcels.Track).Name("parcels.track")

	route.Prefix("/merchant").Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Resource("parcels", routing.Resource{
			Index: parcels.Index,
			Show:  parcels.Show,
			Store: parcels.Store,
		})
	})
}
```

## Request and Handler Lifecycle

```mermaid
flowchart LR
    A[Incoming HTTP Request] --> B[Router Match + Where Constraints]
    B --> C[Middleware Stack: Web / API / Custom]
    C --> D[Handler: func r *web.Request]
    D --> E{model.FromRoute or r.PathInt}
    E -->|err != nil| F[web.Fail err -> 404 / 422 / 403]
    E -->|OK| G[web.JSON / inertia.Render / web.RedirectRoute]
    F --> H[HTTP Response]
    G --> H
```

## When to Use What

| Pattern | When to use | When not to use |
| --- | --- | --- |
| `model.FromRoute[T](r)` | Standard single-resource show/edit/delete handlers | When you need complex custom queries, multiple joins, or custom error messages |
| `route.Resource(...)` | Standard RESTful CRUD (`Index`, `Create`, `Store`, `Show`, `Edit`, `Update`, `Destroy`) | Non-RESTful actions or single-purpose webhook endpoints |
| `route.Handle("/metrics", stdHandler)` | Mounting existing Go `net/http` packages (Prometheus, pprof, GraphQL) | Standard app handlers where you need `web.Request` helpers and Inertia |

## Step-by-Step Implementation

### 1. Reading Parameters and `model.FromRoute` (`v0.4.0+`)

There are three clean ways to read path parameters:

```go
package parcels

import (
	"fmt"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/web"

	"app/models"
)

// 1. Reading string or integer path values
func ByHub(r *web.Request) *web.Response {
	hubID, err := r.PathInt("hub")
	if err != nil {
		return web.Fail(err)
	}

	zone := r.PathValue("zone")
	return web.Text(fmt.Sprintf("Hub #%d in zone %s", hubID, zone))
}

// 2. Typed Route Model Binding (v0.4.0+ optional parameter name)
func Track(r *web.Request) *web.Response {
	parcel, err := model.FromRoute[models.Parcel](r)
	if err != nil {
		return web.Fail(err) // Automatically returns 404 if not found
	}

	shareURL, err := urls.Route(r, "parcels.track", &parcel)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Parcels/Track", inertia.Props{
		"parcel":   parcel,
		"shareUrl": shareURL,
	})
}
```

> [!NOTE]
> **Version Update (`v0.4.0+`):** Older examples on `rustlaravel.com` show `model.FromRoute[models.Gig](r, "gig")`. Since `v0.4.0`, the second string argument is optional if the parameter name matches the model name. However, if you have two parameters for the same model (e.g., `{origin}` and `{destination}`), you must provide the name explicitly: `model.FromRoute[models.Hub](r, "origin")`.

### 2. Custom Middleware and Webhook Routes

Suppose DeshCourier receives webhooks from a payment gateway (like SSLCommerz or bKash). You don't want CSRF protection here, but you do need to verify the signature. Create a separate `routes/webhooks.go` and custom middleware:

```go
// middleware/verify_webhook.go
package middleware

import "go.laravel.com/web"

type VerifyCourierWebhook struct {
	Secret string
}

func (m VerifyCourierWebhook) Handle(r *web.Request, next web.Next) *web.Response {
	if r.Header.Get("X-Desh-Signature") != m.Secret {
		return web.JSON(map[string]string{"error": "Invalid webhook signature"}).Status(401)
	}

	return next(r)
}
```

```go
// routes/webhooks.go
package routes

import (
	"go.laravel.com/config"
	"go.laravel.com/routing"

	"app/handlers/webhooks"
	"app/middleware"
)

func Webhooks(route *routing.Router, cfg *config.Config) {
	verify := middleware.VerifyCourierWebhook{Secret: cfg.String("WEBHOOK_SECRET")}
	route.Middleware(verify).Post("/webhooks/payment", webhooks.PaymentCallback)
}
```

### 3. Mounting Standard Go `net/http` Handlers

You can mount any `http.Handler` from the Go ecosystem (like `promhttp.Handler()`) directly:

```go
import "github.com/prometheus/client_golang/prometheus/promhttp"

route.Handle("/metrics", promhttp.Handler())
```

## Production Gotchas and Debugging

1. **`v0.6.0` Proxy Config Rename**: To run the app behind a load balancer or Cloudflare, you previously used `m.Proxies` in `bootstrap/app.go`. Since `v0.6.0`, this has been renamed to `m.TrustedProxies` (along with `m.TrustedHeaders`).
2. **`v0.6.0` Resource Parameter Plural Rule**: Resource parameters for irregular English words were updated in `v0.6.0` (e.g., `caches` -> `{cache}`, `media` -> `{medium}`). If you want to keep specific names, set `routing.Resource{Parameter: "parcel"}`.
3. **`v0.6.0` `Where` Constraint Fallback**: If a route parameter does not match a `Where` constraint, Laravel no longer returns a `404` immediately; it now checks subsequent matching routes, public files, and fallback routes.
4. **Encoded Slashes (`%2F`)**: Since `v0.6.0`, `r.Is`, CSRF exclusion, and CORS paths treat `%2F` as part of the path segment, ensuring consistency with routing.
5. **Don't Forget `web.Fail(err)`**: If `FromRoute` or `PathInt` returns an error, do not manually return a `500` status. Always return `web.Fail(err)` so the framework can determine the correct HTTP status (e.g., `404` or `400`).

## Try It Yourself

**Mini Challenge (7 minutes):**
Create a route group for DeshCourier under the `/api/v1` prefix. The `GET /parcels/{parcel:tracking_code}` route should find the parcel and return JSON. Also, add a custom `RequestID` middleware that adds an `X-Request-ID` header to every response.

> [!TIP]
> **Hint:** In your middleware, call `resp := next(r)`, set the header on the response, and `return resp`. For the route group, use `route.Prefix("/api/v1").Middleware(middleware.RequestID{}).Group(...)`.

## Next Steps

Once your routes and handlers are ready, learn how to safely validate user input: [Validation in Laravel Go: Typed Structs, `Sometimes`, `Authorize`, and Database Rules](/learn/laravel-go/validation-in-laravel-go).
