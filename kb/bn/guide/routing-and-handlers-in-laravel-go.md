---
id: "routing-and-handlers-in-laravel-go"
slug: "routing-and-handlers-in-laravel-go"
locale: "bn"
translation_key: "routing-and-handlers-in-laravel-go"
title_bn: "Laravel Go-তে রাউটিং ও হ্যান্ডলার: ফাংশন, Route Model Binding ও net/http"
title_en: "Routing and Handlers in Laravel Go for Laravel Developers"
summary_bn: "Laravel Go (v0.7.0)-এ routes/web.go, প্লেইন Go হ্যান্ডলার, v0.4.0+ অপশনাল প্যারামিটারসহ model.FromRoute, গ্রুপ, রিসোর্স রাউট, মিডলওয়্যার, urls.Route ও স্ট্যান্ডার্ড net/http হ্যান্ডলার মাউন্ট করা শেখো।"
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

# Laravel Go-তে রাউটিং ও হ্যান্ডলার: ফাংশন, Route Model Binding ও `net/http»

Laravel PHP-তে প্রতিটি রাউট সাধারণত একটি Controller ক্লাসের মেথডে যায় এবং ফ্রেমওয়ার্ক রিফ্লেকশন দিয়ে মডেল ইনজেক্ট করে। Laravel Go-তে বিষয়টা আরও সরল ও দ্রুত: **কোনো Controller ক্লাস নেই**। প্রতিটি হ্যান্ডলার একেবারে সাধারণ একটি Go ফাংশন: `func(r *web.Request) *web.Response»।

## কী শিখবে

- `routes/web.go», `routes/api.go» ও কাস্টম রাউট ফাইলে (`routes/webhooks.go») রাউট সাজানো।
- `r.PathValue», `r.PathInt» এবং জেনেরিক `model.FromRoute[T](r)» দিয়ে ক্লিন Route Model Binding।
- রাউট গ্রুপ (`Prefix», `Middleware», `Group»), `route.Resource», আর `urls.Route» দিয়ে নেমড URL তৈরি।
- কাস্টম মিডলওয়্যার লেখা এবং স্ট্যান্ডার্ড Go `net/http» হ্যান্ডলার (যেমন Prometheus `/metrics») সরাসরি মাউন্ট করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| ফিচার | Laravel PHP | Laravel Go (`v0.7.0») |
| --- | --- | --- |
| রাউট রেজিস্ট্রেশন | `Route::get('/parcels/{parcel:tracking_code}', [ParcelController::class, 'show'])->name('parcels.show')» | `route.Get("/parcels/{parcel:tracking_code}", parcels.Show).Name("parcels.show")» |
| Route Model Binding | অটোমেটিক `show(Parcel $parcel)» | Explicit `model.FromRoute[models.Parcel](r)» |
| রাউট গ্রুপ | `Route::prefix('/merchant')->middleware('auth')->group(...)» | `route.Prefix("/merchant").Middleware(auth.Authenticate{}).Group(func(route *routing.Router) { ... })» |
| রিসোর্স রাউট | `Route::resource('parcels', ParcelController::class)» | `route.Resource("parcels", routing.Resource{ Index: ..., Show: ... })» |
| নেমড URL | `route('parcels.show', $parcel)» | `urls.Route(r, "parcels.show", &parcel)» |
| রিডাইরেক্ট | `to_route('parcels.show', $parcel)» | `web.RedirectRoute("parcels.show", &parcel)» |

পাশাপাশি কোড দেখো:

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

## রিকোয়েস্ট ও হ্যান্ডলার লাইফসাইকেল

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

## কখন ব্যবহার করবে, কখন করবে না

| প্যাটার্ন | কখন ব্যবহার করবে | কখন করবে না |
| --- | --- | --- |
| `model.FromRoute[T](r)» | স্ট্যান্ডার্ড সিঙ্গেল-রিসোর্স শো/এডিট/ডিলিট হ্যান্ডলারে | যখন জটিল কাস্টম কোয়েরি বা একাধিক জয়েনসহ কাস্টম এরর মেসেজ দরকার |
| `route.Resource(...)» | স্ট্যান্ডার্ড RESTful CRUD (`Index», `Create», `Store», `Show», `Edit», `Update», `Destroy») | নন-RESTful অ্যাকশন বা সিঙ্গেল-পারপাস ওয়েবহুক এন্ডপয়েন্টে |
| `route.Handle("/metrics", stdHandler)» | বিদ্যমান Go `net/http» প্যাকেজ (Prometheus, pprof, GraphQL) মাউন্ট করতে | সাধারণ অ্যাপ হ্যান্ডলারে যেখানে `web.Request» হেল্পার ও Inertia দরকার |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. প্যারামিটার পড়া ও `model.FromRoute» (`v0.4.0+»)

পাথ প্যারামিটার পড়ার তিনটি ক্লিন উপায় আছে:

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

// ১. স্ট্রিং বা ইন্টিজার পাথ ভ্যালু পড়া
func ByHub(r *web.Request) *web.Response {
	hubID, err := r.PathInt("hub")
	if err != nil {
		return web.Fail(err)
	}

	zone := r.PathValue("zone")
	return web.Text(fmt.Sprintf("Hub #%d in zone %s", hubID, zone))
}

// ২. টাইপড Route Model Binding (v0.4.0+ অপশনাল প্যারাম নাম)
func Track(r *web.Request) *web.Response {
	parcel, err := model.FromRoute[models.Parcel](r)
	if err != nil {
		return web.Fail(err) // না পেলে অটোমেটিক 404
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
> **ভার্সন আপডেট (`v0.4.0+»):** `rustlaravel.com»-এর পুরনো উদাহরণে `model.FromRoute[models.Gig](r, "gig")» লেখা আছে। `v0.4.0» থেকে প্যারামিটারের নাম মডেলের নামের সাথে মিলে গেলে দ্বিতীয় স্ট্রিং আর্গুমেন্ট দেওয়া ঐচ্ছিক। তবে একই মডেলের দুটো প্যারামিটার থাকলে (যেমন `{origin}» ও `{destination}») নাম explicitly দেবে: `model.FromRoute[models.Hub](r, "origin")»।

### ২. কাস্টম মিডলওয়্যার ও ওয়েবহুক রাউট

ধরো DeshCourier-এ পেমেন্ট গেটওয়ে (যেমন SSLCommerz বা bKash) থেকে ওয়েবহুক আসে, যেটাতে CSRF লাগবে না কিন্তু সিগনেচার ভেরিফাই করতে হবে। এর জন্য আলাদা `routes/webhooks.go» আর কাস্টম মিডলওয়্যার লেখো:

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

### ৩. স্ট্যান্ডার্ড Go `net/http» হ্যান্ডলার মাউন্ট করা

Go ইকোসিস্টেমের যেকোনো `http.Handler» (যেমন `promhttp.Handler()») সরাসরি মাউন্ট করা যায়:

```go
import "github.com/prometheus/client_golang/prometheus/promhttp"

route.Handle("/metrics", promhttp.Handler())
```

## প্রোডাকশন গটচা ও ডিবাগিং

1. **`v0.6.0» প্রক্সি কনফিগ রিনেম**: লোড ব্যালেন্সার বা Cloudflare-এর পেছনে অ্যাপ চালাতে `bootstrap/app.go»-এ আগে `m.Proxies» লেখা হতো। `v0.6.0» থেকে এটার নাম বদলে `m.TrustedProxies» (এবং সাথে `m.TrustedHeaders») হয়েছে।
2. **`v0.6.0» রিসোর্স প্যারামিটার প্লুরাল রুল**: অনিয়মিত ইংরেজি শব্দের রিসোর্স প্যারামিটার `v0.6.0»-এ আপডেট হয়েছে (যেমন `caches» -> `{cache}», `media» -> `{medium}»)। নির্দিষ্ট নাম ধরে রাখতে চাইলে `routing.Resource{Parameter: "parcel"}» সেট করো।
3. **`v0.6.0» `Where» কনস্ট্রেইন্ট ফলব্যাক**: কোনো রাউট প্যারামিটার `Where» কনস্ট্রেইন্টে না মিললে Laravel এখন সরাসরি `404» না দিয়ে পরের ম্যাচিং রাউট, পাবলিক ফাইল ও ফলব্যাক রাউট চেক করে।
4. **এনকোডেড স্ল্যাশ (`%2F»)**: `v0.6.0» থেকে `r.Is», CSRF এক্সক্লুশন ও CORS পাথ `%2F»-কে পাথ সেগমেন্টের অংশ হিসেবে ধরে, রাউটিংয়ের সাথে সামঞ্জস্য রেখে।
5. **`web.Fail(err)» ভুলে যাওয়া**: `FromRoute» বা `PathInt» এরর দিলে নিজে হাতে `500» রিটার্ন না করে সবসময় `web.Fail(err)» রিটার্ন করো, যাতে ফ্রেমওয়ার্ক সঠিক HTTP স্ট্যাটাস (`404» বা `400») দিতে পারে।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ (৭ মিনিট):**
DeshCourier-এর জন্য `/api/v1» প্রিফিক্সের ভেতর একটি রাউট গ্রুপ বানাও, যেখানে `GET /parcels/{parcel:tracking_code}» রাউটটি পার্সেল খুঁজে JSON দেবে, আর একটি কাস্টম `RequestID» মিডলওয়্যার প্রতিটি রেসপন্সে `X-Request-ID» হেডার যোগ করবে।

> [!TIP]
> **সমাধানের ইঙ্গিত:** মিডলওয়্যারে `resp := next(r)» কল করে রেসপন্সে হেডার সেট করে `return resp» করো, আর রাউট গ্রুপে `route.Prefix("/api/v1").Middleware(middleware.RequestID{}).Group(...)» ব্যবহার করো।

## পরবর্তী ধাপ

রাউট ও হ্যান্ডলার তৈরি হলে ইউজারের ইনপুট নিরাপদে যাচাই করতে শেখো: [Laravel Go-তে ভ্যালিডেশন: টাইপড স্ট্রাক্ট, `Sometimes», `Authorize» ও ডাটাবেস রুল](/learn/laravel-go/validation-in-laravel-go)।
