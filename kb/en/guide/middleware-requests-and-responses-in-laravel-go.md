---
id: "middleware-requests-and-responses-in-laravel-go"
slug: "middleware-requests-and-responses-in-laravel-go"
translation_key: "middleware-requests-and-responses-in-laravel-go"
title_bn: "Laravel Go-তে মিডলওয়্যার, রিকোয়েস্ট, রেসপন্স ও রেট লিমিটিং"
title_en: "Middleware, Requests, Responses and Rate Limiting in Laravel Go"
summary_bn: "Laravel Go (v0.7.0)-এ কাস্টম মিডলওয়্যার (web.MiddlewareFunc), web.Request হেল্পার (IP/IPNetwork/BearerToken), রেসপন্স চেইনিং (WithStatus/WithHeader/RedirectRoute) এবং middleware.ThrottlePerMinute রেট লিমিটিং শেখো।"
content_type: "guide"
track: "laravel-go"
category: "middleware"
tags: ["middleware", "requests", "responses", "rate-limiting", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["routing-and-handlers-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Middleware"
    url: "https://laravel.com/go/docs/middleware"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Requests"
    url: "https://laravel.com/go/docs/requests"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Responses"
    url: "https://laravel.com/go/docs/responses"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Rate Limiting"
    url: "https://laravel.com/go/docs/rate-limiting"
    kind: "official-docs"
locale: "en"
summary_en: "Master custom middleware (web.MiddlewareFunc), web.Request helpers (IP, IPNetwork, BearerToken), response chaining (WithStatus, WithHeader, RedirectRoute), and middleware.ThrottlePerMinute rate limiting in Laravel Go (v0.7.0)."
---

## What You Will Learn

- Writing concise pre- and after-middleware with `web.MiddlewareFunc`.
- Reading `r.IP()`, `r.IPNetwork()`, `r.BearerToken()`, `r.PathInt()`, and `r.Header.Get()` from `web.Request`.
- Chaining `web.JSON`, `web.Text`, `web.NoContent`, `web.RedirectRoute` with `.WithStatus()` and `.WithHeader()`.
- Configuring `middleware.ThrottlePerMinute(60)`, `.WithBucket("uploads")`, `.Without(middleware.Throttle{})`, and IPv6 `/64` bucketing.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Task | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Custom middleware | `handle($request, Closure $next)` | `func(r *web.Request, next web.Handler) *web.Response` |
| Response status | `response()->json($d, 202)` | `web.JSON(d).WithStatus(http.StatusAccepted)` |
| Named redirect | `redirect()->route('parcels.show', $p)` | `web.RedirectRoute("parcels.show", &p)` |
| Read bearer token | `$request->bearerToken()` | `r.BearerToken()` |
| Rate limit | `->middleware('throttle:60,1')` | `.Middleware(middleware.ThrottlePerMinute(60))` |
| Skip group throttle | `->withoutMiddleware(...)` | `.Without(middleware.Throttle{})` |

## Middleware and Rate-Limiting Pipeline

```mermaid
flowchart LR
    A["Incoming Request"] --> B["Trusted Proxies -> r.IP() / r.IPNetwork()"]
    B --> C["middleware.ThrottlePerMinute(60)"]
    C -->|"Exceeded"| D["429 Too Many Requests"]
    C -->|"Allowed"| E["Custom Middleware (Pre-check)"]
    E --> F["Handler -> *web.Response"]
    F --> G["After-Middleware: .WithHeader(...)"]
```

## When to Use, When to Avoid

| Pattern | When to Use | When to Avoid |
| --- | --- | --- |
| `web.MiddlewareFunc` | Short 1-2 line header or guard middleware | Configurable or stateful middleware (use a struct type) |
| `m.API.Append(Throttle)` | Global default rate limit across all API routes | Health-check `/status` routes (opt out with `.Without(middleware.Throttle{})`) |
| `.WithBucket("uploads")` | Separate quota for heavy upload or export endpoints | When one shared quota per user/IP is sufficient |

## Step-by-Step Implementation

### 1. Custom Middleware and After-Middleware

```go
func noIndex(r *web.Request, next web.Handler) *web.Response {
	return next(r).WithHeader("X-Robots-Tag", "noindex")
}

// Attach to a route
route.Get("/tracking/preview/{parcel}", tracking.Preview).
	Middleware(web.MiddlewareFunc(noIndex))
```

### 2. Request Inspection and Response Chaining

`web.Request` embeds Go's standard `*http.Request`. Once trusted proxies are configured behind your load balancer, `r.IP()` and `r.IPNetwork()` report the true client address:

```go
func ExportParcels(r *web.Request) *web.Response {
	agent := r.Header.Get("User-Agent")
	clientIP := r.IP()

	// Return 202 Accepted after queueing the background export
	return web.JSON(map[string]string{
		"status": "queued",
		"ip":     clientIP,
		"agent":  agent,
	}).WithStatus(http.StatusAccepted)
}
```

### 3. API Rate Limiting and Bucket Isolation

Append a default throttle to the API group in `bootstrap/app.go`, isolate heavy uploads with a dedicated bucket, and exempt health checks:

```go
// bootstrap/app.go
m.API.Append(middleware.ThrottlePerMinute(60))

// routes/api.go
route.Post("/parcels/bulk-upload", parcels.BulkUpload).
	Middleware(middleware.ThrottlePerMinute(10).WithBucket("uploads"))

route.Get("/status", status.Show).
	Without(middleware.Throttle{})
```

## Production Gotchas and Debugging

- **`.WithStatus()` not `.Status()`:** On `*web.Response`, the method is `.WithStatus(http.StatusCreated)`.
- **Middleware before Group:** Always write `route.Middleware(...).Group(...)`, never `route.Group(...).Middleware(...)`.
- **Throttle order with Auth:** Place `auth.Via(...)` before `middleware.ThrottlePerMinute(...)` so authenticated users are rate-limited by user ID rather than IP.
- **User input in `web.HTML`:** `web.HTML` writes raw unescaped HTML, so never pass untrusted user input to it.

> [!TIP]
> For guests, Laravel Go groups IPv6 clients by their `/64` network (`r.IPNetwork()`), stopping attackers from bypassing limits by cycling IPv6 addresses.

## Hands-On Mini Challenge

Write a `web.MiddlewareFunc` for DeshCourier that validates an `X-Request-Hub` header and attach `middleware.ThrottlePerMinute(120)` after `auth.Via` on the `/api/parcels` route group.

## Next Steps

- Understand app bootstrap, typed services, and context: [Laravel Go Architecture: Configuration, Lifecycle, Services and Context](/laravel-go/configuration-lifecycle-services-and-context-in-laravel-go)
