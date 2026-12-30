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
locale: "bn"
---

## কী শিখবে

- `web.MiddlewareFunc` দিয়ে হালকা মিডলওয়্যার ও আফটার-মিডলওয়্যার (রেসপন্স হেডার যোগ) লেখা।
- `web.Request` (`*http.Request` এমবেড করা) থেকে `r.IP()`, `r.IPNetwork()`, `r.BearerToken()`, `r.PathInt()` ও `r.Header.Get()` পড়া।
- `web.JSON`, `web.Text`, `web.NoContent`, `web.RedirectRoute` এবং `.WithStatus()` / `.WithHeader()` চেইনিং।
- `middleware.ThrottlePerMinute(60)`, `.WithBucket("uploads")`, `.Without(middleware.Throttle{})` এবং IPv6 `/64` বাকেটিং।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| কাজের ধরন | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| কাস্টম মিডলওয়্যার | `handle($request, Closure $next)` | `func(r *web.Request, next web.Handler) *web.Response` |
| রেসপন্স স্ট্যাটাস | `response()->json($d, 202)` | `web.JSON(d).WithStatus(http.StatusAccepted)` |
| নেমড রিডাইরেক্ট | `redirect()->route('parcels.show', $p)` | `web.RedirectRoute("parcels.show", &p)` |
| Bearer টোকেন পড়া | `$request->bearerToken()` | `r.BearerToken()` |
| রেট লিমিট | `->middleware('throttle:60,1')` | `.Middleware(middleware.ThrottlePerMinute(60))` |
| গ্রুপ থ্রটল বাদ দেওয়া | `->withoutMiddleware(...)` | `.Without(middleware.Throttle{})` |

## মিডলওয়্যার ও রেট-লিমিট পাইপলাইন

```mermaid
flowchart LR
    A["Incoming Request"] --> B["Trusted Proxies -> r.IP() / r.IPNetwork()"]
    B --> C["middleware.ThrottlePerMinute(60)"]
    C -->|"সীমা ছাড়িয়েছে"| D["429 Too Many Requests"]
    C -->|"অনুমোদিত"| E["Custom Middleware (Pre-check)"]
    E --> F["Handler -> *web.Response"]
    F --> G["After-Middleware: .WithHeader(...)"]
```

## কখন ব্যবহার করবে, কখন করবে না

| প্যাটার্ন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `web.MiddlewareFunc` | ১-২ লাইনের হেডার বা গার্ড মিডলওয়্যার | কনফিগারযোগ্য বা স্টেটফুল মিডলওয়্যারে (তখন স্ট্রাক্ট বানাও) |
| `m.API.Append(Throttle)` | পুরো API গ্রুপে গ্লোবাল রেট লিমিট বসাতে | হেলথ-চেক `/status` রাউটে (ওখানে `.Without(middleware.Throttle{})` দাও) |
| `.WithBucket("uploads")` | ভারী আপলোড এন্ডপয়েন্টের আলাদা কোটা রাখতে | যখন সব এন্ডপয়েন্টে একটিই শেয়ার্ড লিমিট যথেষ্ট |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. কাস্টম মিডলওয়্যার ও আফটার-মিডলওয়্যার

```go
func noIndex(r *web.Request, next web.Handler) *web.Response {
	return next(r).WithHeader("X-Robots-Tag", "noindex")
}

// রাউটে সংযুক্তি
route.Get("/tracking/preview/{parcel}", tracking.Preview).
	Middleware(web.MiddlewareFunc(noIndex))
```

### ২. রিকোয়েস্ট ও রেসপন্স চেইনিং

`web.Request` স্ট্যান্ডার্ড `*http.Request` এমবেড করে। লোড ব্যালেন্সারের পেছনে থাকলে ট্রাস্টেড প্রক্সি কনফিগার করার পর `r.IP()` ও `r.IPNetwork()` আসল ক্লায়েন্টের ঠিকানা দেয়:

```go
func ExportParcels(r *web.Request) *web.Response {
	agent := r.Header.Get("User-Agent")
	clientIP := r.IP()

	// ব্যাকগ্রাউন্ড এক্সপোর্ট কিউ করার পর 202 Accepted রিটার্ন
	return web.JSON(map[string]string{
		"status": "queued",
		"ip":     clientIP,
		"agent":  agent,
	}).WithStatus(http.StatusAccepted)
}
```

### ৩. API রেট লিমিটিং ও বাকেট আইসোলেশন

`bootstrap/app.go`-তে পুরো API গ্রুপে ডিফল্ট লিমিট বসিয়ে ভারী আপলোডে আলাদা বাকেট এবং স্ট্যাটাস এন্ডপয়েন্টে থ্রটল বাদ দেওয়া যায়:

```go
// bootstrap/app.go
m.API.Append(middleware.ThrottlePerMinute(60))

// routes/api.go
route.Post("/parcels/bulk-upload", parcels.BulkUpload).
	Middleware(middleware.ThrottlePerMinute(10).WithBucket("uploads"))

route.Get("/status", status.Show).
	Without(middleware.Throttle{})
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`.Status()` বনাম `.WithStatus()`:** Laravel Go-তে মেথডের নাম `.WithStatus(http.StatusCreated)`, `.Status()` নয়।
- **গ্রুপে মিডলওয়্যার ক্রম:** সবসময় `route.Middleware(...).Group(...)` লিখো, `route.Group(...).Middleware(...)` নয়।
- **Auth-এর আগে Throttle:** লগইন করা ইউজারকে ইউজার ID দিয়ে কাউন্ট করতে চাইলে `auth.Via(...)`-কে `middleware.ThrottlePerMinute(...)`-এর আগে বসাও।
- **`web.HTML`-এ ইউজার ইনপুট:** `web.HTML` কোনো এস্কেপিং ছাড়াই স্ট্রিং পাঠায়, তাই ইউজারের দেওয়া ডেটা কখনোই `web.HTML`-এ দিয়ো না।

> [!TIP]
> গেস্ট ইউজারদের জন্য Laravel Go IPv6 অ্যাড্রেসকে `/64` নেটওয়ার্ক অনুযায়ী লিমিট করে (`r.IPNetwork()`), ফলে একই নেটওয়ার্কে IP বদলালেও রেট লিমিট বাইপাস করা যায় না।

## নিজে চেষ্টা করো

DeshCourier API-তে একটি `X-Request-Hub` হেডার যাচাইকারী `web.MiddlewareFunc` লেখো এবং `/api/parcels` গ্রুপে `auth.Via`-এর পর `middleware.ThrottlePerMinute(120)` যুক্ত করো।

## পরবর্তী ধাপ

- অ্যাপ কনফিগারেশন, সার্ভিস ও কনটেক্সট বুঝতে পড়ো: [Laravel Go আর্কিটেকচার: কনফিগারেশন, লাইফসাইকল, সার্ভিস ও কনটেক্সট](/laravel-go/configuration-lifecycle-services-and-context-in-laravel-go)
