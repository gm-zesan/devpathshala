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
locale: "bn"
---

## কী শিখবে

- PHP-র অ্যারে কনফিগ ও IoC কন্টেইনারের বদলে Go-র টাইপড `config.Config` ও `services/services.go` কীভাবে কাজ করে।
- `bootstrap/app.go` থেকে HTTP রিকোয়েস্ট, কিউ ওয়ার্কার ও CLI কমান্ডের বুট লাইফসাইকল।
- `context.Context`-এ অ্যাপ্লিকেশন ক্যারি করা, `laravel.Once` / `laravel.OnceFor` দিয়ে পার-রিকোয়েস্ট মেমোইজেশন, এবং `r.Background` দিয়ে নিরাপদ ব্যাকগ্রাউন্ড goroutine।
- লোকাল ডেভেলপমেন্ট (`laravel dev`) ও প্রজেক্ট ডিরেক্টরি স্ট্রাকচার।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| আর্কিটেকচার অংশ | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| কনফিগারেশন | `config/*.php` অ্যারে | টাইপড `config.Config` + `env.String(...)` |
| কনফিগ পড়া | `config('app.env')` | `config.From(r).App.Env` |
| ডিপেন্ডেন্সি ইনজেকশন | Service Container + `AppServiceProvider` | `services/services.go` স্ট্রাক্ট + ইন্টারফেস |
| পার-রিকোয়েস্ট ক্যাশ | `once(fn() => ...)` | `laravel.Once` ও `laravel.OnceFor` |
| রিকোয়েস্টের পরের কাজ | `defer(fn() => ...)` | `r.Background(func(ctx context.Context) { ... })` |

## অ্যাপ্লিকেশন বুট ও কনটেক্সট লাইফসাইকল

```mermaid
flowchart TD
    A["main.go -> bootstrap.Options()"] --> B["config.Config লোড (.env + configure)"]
    B --> C["services.New(...) ইন্টারফেস ওয়্যারিং"]
    C --> D["HTTP Server / Queue Worker / CLI Command বুট"]
    D --> E["প্রতি রিকোয়েস্টে context.Context-এ App যুক্ত"]
    E --> F["Handler -> cache / db / mail / laravel.Once"]
    F --> G["Graceful Shutdown: চলমান রিকোয়েস্ট শেষ করে বন্ধ"]
```

## কখন ব্যবহার করবে, কখন করবে না

| প্যাটার্ন | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `services/services.go` ইন্টারফেস | এক্সটার্নাল পেমেন্ট গেটওয়ে (bKash/SSLCommerz) বা জিওকোডার যা টেস্টে ফেক করতে হবে | সাধারণ পিওর হেল্পার ফাংশনে (অযথা ইন্টারফেস বানানো) |
| `laravel.Once` / `OnceFor` | একই রিকোয়েস্টে একই DB লুকআপ বারবার এড়াতে | রিকোয়েস্টের বাইরে দীর্ঘমেয়াদী ক্যাশ হিসেবে (ওখানে `cache.Remember`) |
| `r.Background` | রেসপন্স পাঠানোর পর ছোট অ্যাসিঙ্ক ফায়ার-অ্যান্ড-ফরগেট কাজে | ক্রিটিক্যাল পেমেন্ট বা মেইলে (ওখানে `queue` ব্যবহার করো যাতে রিট্রাই থাকে) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. টাইপড কনফিগারেশন (`config.From(r)`)

`bootstrap/app.go`-র `configure` ফাংশনে কাস্টম ডাটাবেস বা Redis কানেকশন যোগ করো এবং হ্যান্ডলারে `config.From(r)` দিয়ে টাইপ-সেফভাবে পড়ো:

```go
func configure(cfg *config.Config, env *config.Env) {
	cfg.Database.Connections = map[string]config.Connection{
		"reporting": {URL: env.String("REPORTING_DATABASE_URL")},
	}
}

// হ্যান্ডলারে এনভায়রনমেন্ট চেক:
appEnv := config.From(r).App.Env
```

### ২. `services/services.go`-তে ইন্টারফেস-ভিত্তিক সার্ভিস ওয়্যারিং

DeshCourier-এ কুরিয়ার জিওকোডিং বা পেমেন্ট ক্লায়েন্টকে ইন্টারফেস হিসেবে টাইপ করে `services/services.go`-তে ওয়্যার করলে প্রোডাকশনে আসল ক্লায়েন্ট এবং টেস্টে ফেক বসানো সহজ হয়:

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

### ৩. `laravel.Once` ও `laravel.OnceFor` দিয়ে পার-রিকোয়েস্ট মেমোইজেশন

একই রিকোয়েস্টে একাধিক পলিসি বা ভিউ যদি একই `Hub` বা `Merchant` চায়, `laravel.OnceFor` নিশ্চিত করে DB কুয়েরি একবারই চলবে:

```go
var FindHub = laravel.OnceFor(func(ctx context.Context, id int64) (models.Hub, error) {
	return model.Find[models.Hub](ctx, id)
})
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **কাঁচা `go func()` দিয়ে ব্যাকগ্রাউন্ড কাজ চালানো:** হ্যান্ডলারের ভেতর কাঁচা `go func()` চালালে রিকোয়েস্ট শেষ হওয়া মাত্র `r` কনটেক্সট ক্যানসেল হয়ে যায় এবং DB/cache কল ফেইল হয়। সবসময় `r.Background` বা `queue` ব্যবহার করো।
- **গ্লোবাল ভ্যারিয়েবলে অ্যাপ স্টেট রাখা:** প্যারালাল টেস্ট (`tests.New(t)`) প্রতি টেস্টে আলাদা অ্যাপ বানায়। গ্লোবাল স্টেট রাখলে টেস্টে রেস কন্ডিশন হবে; সবসময় `ctx`-এর মাধ্যমে সার্ভিস ব্যবহার করো।

> [!TIP]
> লোকাল ডেভেলপমেন্টে `laravel dev` একসাথে Go অটো-রিবিল্ড, Vite ডেভ সার্ভার ও লগ স্ট্রিম চালায়।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য `laravel.OnceFor` ব্যবহার করে `FindActiveMerchant(ctx, id)` লেখো এবং একই হ্যান্ডলারে দুবার কল করে যাচাই করো যেন ডাটাবেসে একটিই কুয়েরি যায়।

## পরবর্তী ধাপ

- পাসওয়ার্ড হ্যাশিং, এনক্রিপশন, 2FA ও সোশ্যাল লগইন শিখতে পড়ো: [Laravel Go সিকিউরিটি টুলকিট](/laravel-go/security-hashing-encryption-2fa-and-social-login-in-laravel-go)
