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
locale: "bn"
---

## কী শিখবে

- হ্যান্ডলারে `web.Fail(err)`, `web.Abort(status)`, `web.Abortf(status, msg, ...)` এবং ডোমেইন/সার্ভিস কোডে `web.Errorf` ব্যবহারের সঠিক পার্থক্য।
- `APP_DEBUG=false` অবস্থায় ইন্টারনাল এরর লিক না করে নিরাপদ প্রোডাকশন রেসপন্স দেওয়া।
- Go-র স্ট্যান্ডার্ড `log/slog`-এ `slog.InfoContext(r, ...)` ও `slog.Group` ব্যবহার করে অটোমেটিক `request_id` ও `context` যোগ করা।
- `tracing.Start(ctx, ...)` এবং OTLP এনভায়রনমেন্ট ভ্যারিয়েবল দিয়ে Jaeger বা Sentry-তে OpenTelemetry ট্রেস পাঠানো।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| কনসেপ্ট | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| এরর রিটার্ন | `throw new Exception(...)` | `return web.Fail(err)` |
| স্ট্যাটাস দিয়ে থামানো | `abort(403)` | `return web.Abort(http.StatusForbidden)` |
| কাস্টম মেসেজ সহ থামানো | `abort(409, 'Already settled')` | `return web.Abortf(http.StatusConflict, "Already settled")` |
| সার্ভিস থেকে HTTP এরর | `abort(409, ...)` | `return web.Errorf(http.StatusConflict, "Already settled")` |
| স্ট্রাকচার্ড লগিং | `Log::info('...', ['id' => 1])` | `slog.InfoContext(r, "...", "id", 1)` |
| প্যাকেজ-ভিত্তিক লগ লেভেল | চ্যানেল কনফিগ | `LOG_LEVEL=info,app/orders=debug,sms=warning` |
| কাস্টম ট্রেস স্প্যান | থার্ড-পার্টি APM | `ctx, span := tracing.Start(ctx, "Name", "k", v)` |

## এরর, লগ ও ট্রেস অবজার্ভেবিলিটি পাইপলাইন

```mermaid
flowchart LR
    A["HTTP Request আসে"] --> B["Auto OTel Span + request_id তৈরি"]
    B --> C["Handler / Service: slog.InfoContext + tracing.Start"]
    C --> D{"এরর হয়েছে?"}
    D -->|"না"| E["200 Response + Span End"]
    D -->|"web.Abortf / web.Errorf"| F["Client-safe Status + Message"]
    D -->|"web.Fail(err)"| G["Full Error Log + APP_DEBUG অনুযায়ী Safe Response"]
```

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `web.Abort(status)` | স্ট্যান্ডার্ড HTTP টেক্সটই যথেষ্ট হলে (যেমন 403/404) | কাস্টম মেসেজ দিতে চাইলে (`web.Abortf` ব্যবহার করো) |
| `web.Errorf(status, ...)` | হ্যান্ডলারের নিচের সার্ভিস/ডোমেইন প্যাকেজে | সরাসরি হ্যান্ডলারের রিটার্ন ভ্যালু হিসেবে (হ্যান্ডলার `*web.Response` চায়) |
| `slog.InfoContext(r, ...)` | প্রতিটি রিকোয়েস্ট/জব লগে যাতে `request_id` থাকে | `slog.Info(...)` (কনটেক্সট ছাড়া `request_id` হারিয়ে যায়) |
| `tracing.Start` | ধীর বিজনেস লজিক বা লং-রানিং CLI লুপ মাপতে | এক লাইনের ট্রিভিয়াল হেল্পার ফাংশনে (অযথা স্প্যান নয়েজ) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. সার্ভিস লেয়ারে `web.Errorf` ও হ্যান্ডলারে `web.Fail` / `web.Abortf`

হ্যান্ডলার `*web.Response` রিটার্ন করে, কিন্তু তার নিচের সার্ভিস ফাংশন `error` রিটার্ন করে। সার্ভিসে `web.Errorf` রিটার্ন করলে হ্যান্ডলারের `web.Fail(err)` নিজে থেকেই সেই স্ট্যাটাস কোড ও নিরাপদ মেসেজ ক্লায়েন্টকে পাঠাবে:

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
	// ডাটাবেস আপডেট...
	return nil
}

// হ্যান্ডলারে ব্যবহার:
func Complete(r *web.Request) *web.Response {
	var s models.CodSettlement
	// মডেল লোড করার পর:
	if err := MarkDisbursed(r, &s); err != nil {
		return web.Fail(fmt.Errorf("completing settlement %d: %w", s.ID, err))
	}
	return web.NoContent()
}
```

### ২. কনটেক্সট-অ্যাওয়্যার স্ট্রাকচার্ড লগিং (`log/slog`)

`.env`-এ প্রোডাকশনের জন্য JSON ফরম্যাট এবং প্যাকেজ-ভিত্তিক লেভেল সেট করা যায়:

```ini
LOG_CHANNEL=stderr
LOG_FORMAT=json
LOG_LEVEL=info,app/settlements=debug,sms=warning
```

কোডে সবসময় `Context`-সাফিক্সওয়ালা মেথড ব্যবহার করো এবং সম্পর্কিত ফিল্ডগুলো `slog.Group` দিয়ে সাজাও:

```go
slog.InfoContext(r, "Parcel dispatched to hub.",
	"parcel_id", parcel.ID,
	slog.Group("merchant",
		"id", merchant.ID,
		"tier", merchant.Tier,
	),
)
```

### ৩. OpenTelemetry ট্রেসিং ও কাস্টম স্প্যান

Laravel Go HTTP রিকোয়েস্ট, DB কুয়েরি এবং কিউ জব অটোমেটিক ট্রেস করে। প্রোডাকশনে OTLP এক্সপোর্ট ও ১০% স্যাম্পলিং চালু করতে:

```ini
OTEL_SERVICE_NAME=deshcourier-api
OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
OTEL_TRACES_SAMPLER=parentbased_traceidratio
OTEL_TRACES_SAMPLER_ARG=0.1
```

নিজের ভারী ফাংশনে কাস্টম স্প্যান যোগ করতে `tracing.Start` ব্যবহার করো (এবং সংবেদনশীল ডেটা যেমন ইমেইল বা ফোন নম্বর অ্যাট্রিবিউটে দিয়ো না):

```go
package billing

import (
	"context"

	"go.laravel.com/tracing"
)

func CalculateCodPayout(ctx context.Context, merchantID int64) error {
	ctx, span := tracing.Start(ctx, "CalculateCodPayout", "merchant.id", merchantID)
	defer span.End()

	// এই ctx দিয়ে চালানো প্রতিটি DB কুয়েরি এই স্প্যানের child হিসেবে দেখাবে
	return nil
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`web.Abort`-এ মেসেজ পাস করা:** `web.Abort` শুধু `status int` নেয়; মেসেজ দিতে চাইলে `web.Abortf` ব্যবহার করতে হয়।
- **`APP_DEBUG=true` প্রোডাকশনে রেখে দেওয়া:** এতে ইন্টারনাল SQL এরর ও স্ট্যাক ডিটেইল ইউজারের কাছে ফাঁস হয়ে যায়। প্রোডাকশনে সবসময় `APP_DEBUG=false` রাখো।
- **`slog.Info` বনাম `slog.InfoContext`:** `slog.Info` কল করলে `request_id` ও রিকোয়েস্ট কনটেক্সট লগে যুক্ত হয় না, ফলে প্রোডাকশন ডিবাগিং কঠিন হয়ে পড়ে।
- **`defer span.End()` ভুলে যাওয়া:** স্প্যান বন্ধ না করলে ট্রেস এক্সপোর্ট হয় না এবং মেমোরি ধরে রাখে।

> [!WARNING]
> ট্রেস অ্যাট্রিবিউট বা লগে কখনোই পাসওয়ার্ড, API টোকেন বা গ্রাহকের জাতীয় পরিচয়পত্রের নম্বর লগ কোরো না। শুধু ID (যেমন `merchant.id`, `parcel.id`) রাখো।

## নিজে চেষ্টা করো

DeshCourier-এর পার্সেল ক্যানসেলেশন ফ্লোতে একটি সার্ভিস ফাংশন লেখো যেটি `tracing.Start(ctx, "CancelParcel", "parcel.id", parcel.ID)` দিয়ে স্প্যান শুরু করবে, ডেলিভার্ড পার্সেলের জন্য `web.Errorf(http.StatusConflict, ...)` রিটার্ন করবে, এবং সফল হলে `slog.InfoContext` দিয়ে JSON লগ লিখবে।

## পরবর্তী ধাপ

- ডাটাবেস কুয়েরি ও পেজিনেশন অপ্টিমাইজ করতে পড়ো: [Laravel Go-তে ডাটাবেস, কুয়েরি বিল্ডার, পেজিনেশন ও স্কিমা](/laravel-go/database-queries-pagination-and-schema-in-laravel-go)
- প্রোডাকশন ডিপ্লয়মেন্ট চেকলিস্ট দেখতে পড়ো: [Laravel Go ডিপ্লয়মেন্ট গাইড](/laravel-go/deploying-laravel-go-to-laravel-cloud)
