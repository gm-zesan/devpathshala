---
id: "error-handling-logging-and-tracing-in-laravel-go"
slug: "error-handling-logging-and-tracing-in-laravel-go"
translation_key: "error-handling-logging-and-tracing-in-laravel-go"
title_bn: "Laravel Go-তে এরর হ্যান্ডলিং, লগিং ও ট্রেসিং: web.Fail, web.Abortf, slog ও OpenTelemetry"
title_en: "Error Handling, Logging and Tracing in Laravel Go: web.Fail, web.Abortf, slog and OpenTelemetry"
summary_bn: "Laravel Go (v0.7.0)-এ web.Fail, web.Abort, web.Abortf, সার্ভিস লেয়ারে web.Errorf, কনটেক্সট-অ্যাওয়্যার slog.InfoContext/slog.Group এবং OpenTelemetry tracing.Start দিয়ে অবজার্ভেবিলিটি শেখো।"
content_type: "guide"
track: "laravel-go"
category: "errors-logging"
tags: ["errors", "logging", "slog", "tracing", "opentelemetry", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["routing-and-handlers-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Error Handling"
    url: "https://laravel.com/go/docs/errors"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Logging"
    url: "https://laravel.com/go/docs/logging"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Tracing"
    url: "https://laravel.com/go/docs/tracing"
    kind: "official-docs"
locale: "en"
summary_en: "Master error handling, structured logging, and OpenTelemetry tracing in Laravel Go (v0.7.0) using web.Fail, web.Abort, web.Abortf, web.Errorf, context-aware slog, and tracing.Start."
---

## What You Will Learn

- The exact difference between `web.Fail(err)`, `web.Abort(status)`, `web.Abortf(status, msg, ...)` in handlers and `web.Errorf` in service code.
- Keeping production responses safe when `APP_DEBUG=false` while logging full internal errors.
- Using Go's standard `log/slog` (`slog.InfoContext(r, ...)` and `slog.Group`) so `request_id` and request context attach automatically.
- Exporting OpenTelemetry traces with `tracing.Start(ctx, ...)` and OTLP environment variables to Jaeger or Sentry.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Concept | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Return error | `throw new Exception(...)` | `return web.Fail(err)` |
| Abort with status | `abort(403)` | `return web.Abort(http.StatusForbidden)` |
| Abort with message | `abort(409, 'Already settled')` | `return web.Abortf(http.StatusConflict, "Already settled")` |
| HTTP error from service | `abort(409, ...)` | `return web.Errorf(http.StatusConflict, "Already settled")` |
| Structured logging | `Log::info('...', ['id' => 1])` | `slog.InfoContext(r, "...", "id", 1)` |
| Per-package log level | Channel config | `LOG_LEVEL=info,app/orders=debug,sms=warning` |
| Custom trace span | Third-party APM | `ctx, span := tracing.Start(ctx, "Name", "k", v)` |

## Error, Log and Trace Observability Pipeline

```mermaid
flowchart LR
    A["HTTP Request arrives"] --> B["Auto OTel Span + request_id created"]
    B --> C["Handler / Service: slog.InfoContext + tracing.Start"]
    C --> D{"Error occurred?"}
    D -->|"No"| E["200 Response + Span End"]
    D -->|"web.Abortf / web.Errorf"| F["Client-safe Status + Message"]
    D -->|"web.Fail(err)"| G["Full Error Log + APP_DEBUG Safe Response"]
```

## When to Use, When to Avoid

| Tool | When to Use | When to Avoid |
| --- | --- | --- |
| `web.Abort(status)` | When standard HTTP status text (403/404) is enough | When returning a custom message (use `web.Abortf`) |
| `web.Errorf(status, ...)` | Inside service/domain packages below handlers | Directly as a handler return value (handlers return `*web.Response`) |
| `slog.InfoContext(r, ...)` | Every request/job log so `request_id` is attached | Plain `slog.Info(...)` (drops `request_id` and context) |
| `tracing.Start` | Measuring slow business logic or long-running CLI loops | Trivial one-line helpers (creates noisy spans) |

## Step-by-Step Implementation

### 1. `web.Errorf` in Services and `web.Fail` / `web.Abortf` in Handlers

Handlers return `*web.Response`, while service functions return `error`. Returning `web.Errorf` from service code lets `web.Fail(err)` respond with the exact HTTP status and client-safe message:

```go
// services/settlements.go
package settlements

import (
	"context"
	"fmt"
	"net/http"

	"go.laravel.com/web"

	"app/models"
)

func MarkDisbursed(ctx context.Context, s *models.CodSettlement) error {
	if s.Status == "disbursed" {
		return web.Errorf(http.StatusConflict, "Settlement #%d is already disbursed.", s.ID)
	}
	// Perform database update...
	return nil
}

// Usage inside a handler:
func Complete(r *web.Request) *web.Response {
	var s models.CodSettlement
	// After loading the model:
	if err := MarkDisbursed(r, &s); err != nil {
		return web.Fail(fmt.Errorf("completing settlement %d: %w", s.ID, err))
	}
	return web.NoContent()
}
```

### 2. Context-Aware Structured Logging (`log/slog`)

Configure JSON output and per-package log levels in `.env`:

```ini
LOG_CHANNEL=stderr
LOG_FORMAT=json
LOG_LEVEL=info,app/settlements=debug,sms=warning
```

Always use the `Context`-suffixed `slog` functions and group related keys with `slog.Group`:

```go
slog.InfoContext(r, "Parcel dispatched to hub.",
	"parcel_id", parcel.ID,
	slog.Group("merchant",
		"id", merchant.ID,
		"tier", merchant.Tier,
	),
)
```

### 3. OpenTelemetry Tracing and Custom Spans

Laravel Go automatically instruments HTTP requests, database queries, and queue jobs. Enable OTLP export and 10% sampling in production:

```ini
OTEL_SERVICE_NAME=deshcourier-api
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_TRACES_SAMPLER=parentbased_traceidratio
OTEL_TRACES_SAMPLER_ARG=0.1
```

Wrap heavy domain functions with `tracing.Start` (keeping sensitive PII like emails or phone numbers out of span attributes):

```go
package billing

import (
	"context"

	"go.laravel.com/tracing"
)

func CalculateCodPayout(ctx context.Context, merchantID int64) error {
	ctx, span := tracing.Start(ctx, "CalculateCodPayout", "merchant.id", merchantID)
	defer span.End()

	// Every DB query run with this ctx becomes a child of this span
	return nil
}
```

## Production Gotchas and Debugging

- **Passing a message to `web.Abort`:** `web.Abort` only accepts `status int`; use `web.Abortf` whenever you include a custom message.
- **Leaving `APP_DEBUG=true` in production:** Leaks internal SQL errors and stack details to clients. Always set `APP_DEBUG=false` in production.
- **`slog.Info` vs `slog.InfoContext`:** Calling `slog.Info` drops `request_id` and scoped request context, making production log correlation much harder.
- **Forgetting `defer span.End()`:** Unclosed spans are not exported and hold memory.

> [!WARNING]
> Never put passwords, API tokens, or customer national IDs into trace attributes or logs. Log identifiers only (such as `merchant.id` and `parcel.id`).

## Hands-On Mini Challenge

Write a DeshCourier parcel cancellation service function that starts a span with `tracing.Start(ctx, "CancelParcel", "parcel.id", parcel.ID)`, returns `web.Errorf(http.StatusConflict, ...)` if the parcel is already delivered, and writes a structured JSON log with `slog.InfoContext` on success.

## Next Steps

- Optimize database queries and pagination: [Database, Query Builder, Pagination and Schema in Laravel Go](/laravel-go/database-queries-pagination-and-schema-in-laravel-go)
- Review production deployment setup: [Deploying Laravel Go](/laravel-go/deploying-laravel-go-to-laravel-cloud)
