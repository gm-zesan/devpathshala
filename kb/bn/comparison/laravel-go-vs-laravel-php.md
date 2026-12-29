---
id: "laravel-go-vs-laravel-php"
slug: "laravel-go-vs-laravel-php"
locale: "bn"
translation_key: "laravel-go-vs-laravel-php"
title_bn: "Laravel Go বনাম Laravel PHP: প্রতিদিনের কোডে কী বদলায় এবং কখন সুইচ করবে"
title_en: "Laravel Go vs Laravel PHP: What Changes and When to Switch"
summary_bn: "Laravel PHP ডেভেলপার হিসেবে Laravel Go (v0.7.0)-এ এলে হ্যান্ডলার, এরর হ্যান্ডলিং, সার্ভিস, মডেল, ভ্যালিডেশন ও ডিপ্লয়মেন্টে কী বদলায় এবং PHP, Go ও Rust-এর মধ্যে কোনটা বেছে নেবে তার বাস্তব গাইড।"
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

# Laravel Go বনাম Laravel PHP: প্রতিদিনের কোডে কী বদলায় এবং কখন সুইচ করবে

অনেক ডেভেলপারের প্রথম প্রশ্ন হলো: "Laravel Go কি Laravel PHP-কে রিপ্লেস করতে আসছে?" সোজা উত্তর হলো **না**। Laravel PHP এখনো ওয়েব ডেভেলপমেন্টের সবচেয়ে দ্রুতগতির ও পরিণত ইকোসিস্টেম। Laravel Go এসেছে সেই সব জায়গার জন্য, যেখানে তুমি Laravel-এর চেনা স্ট্রাকচার চাও, কিন্তু সাথে Go-এর সিঙ্গেল বাইনারি, কম মেমোরি আর হাই-কনকারেন্সি দরকার।

## কী শিখবে

- Laravel PHP থেকে Laravel Go-তে এলে যে ৮টি বিষয় প্রতিদিন বদলে যায়।
- **No Service Container, No Magic, Errors as Values** এই তিনটি মূল মেন্টাল মডেল।
- `v0.6.0» ও `v0.7.0»-এর গুরুত্বপূর্ণ টাইপ-সেফটি নিয়ম (`BuildServices» পয়েন্টার ও `numeric.Decimal.Equal»)।
- বাংলাদেশের প্রোডাকশন টিমের জন্য **Laravel PHP বনাম Laravel Go বনাম Laravel Rust** ডিসিশন ম্যাট্রিক্স।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| বৈশিষ্ট্য | Laravel PHP | Laravel Go (`v0.7.0») |
| --- | --- | --- |
| হ্যান্ডলার | কন্ট্রোলার ক্লাস + কনস্ট্রাক্টর DI | প্লেইন ফাংশন `func(r *web.Request) *web.Response» |
| এরর হ্যান্ডলিং | Exception থ্রো করা (`try/catch») | Explicit `(T, error)» রিটার্ন + `web.Fail(err)» |
| সার্ভিস কন্টেইনার | রিফ্লেকশন-ভিত্তিক IoC Container ও Facades | টাইপড `Services» স্ট্রাক্ট (`services/services.go») |
| মডেল ও ORM | ActiveRecord Eloquent + ম্যাজিক প্রপার্টি | `model.Model» স্ট্রাক্ট + জেনেরিক `model.Query[T]()» |
| N+1 ল্যাজি লোডিং | ডিফল্টভাবে চালু (সতর্ক না থাকলে স্লো হয়) | পুরোপুরি নিষিদ্ধ (সবসময় Explicit Eager Load) |
| ভ্যালিডেশন | `FormRequest» ক্লাস + স্ট্রিং রুল | Go `struct» + কম্পাইল-টাইম ফিল্ড পয়েন্টার রুল |
| কনফিগারেশন | আনটাইপড `config('app.url')» অ্যারে | টাইপড `cfg *config.Config» স্ট্রাক্ট |
| প্রোডাকশন আর্টিফ্যাক্ট | Nginx + PHP-FPM + `vendor/» | একটিমাত্র স্ট্যাটিক বাইনারি `./app» |

DeshCourier-এ একটি পার্সেলের স্ট্যাটাস আপডেট করার কোড পাশাপাশি দেখো:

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

খেয়াল করো, Go ভার্সনে কোনো "লুকানো ম্যাজিক" নেই। কোথায় ডাটাবেস কোয়েরি হচ্ছে, কোথায় এরর হতে পারে, আর কোথা থেকে `SMS» সার্ভিস আসছে সব চোখের সামনে স্পষ্ট।

## আর্কিটেকচার তুলনা: PHP-FPM বনাম Go সিঙ্গেল বাইনারি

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

## কখন ব্যবহার করবে, কখন করবে না

| প্রজেক্টের ধরন | সেরা পছন্দ | কেন? |
| --- | --- | --- |
| ই-কমার্স ব্যাকঅফিস, CMS, এজেন্সি ক্লায়েন্ট সাইট | **Laravel PHP** | Filament, Cashier, Spatie প্যাকেজ আর দ্রুত ডেলিভারি কেউ হারাতে পারে না |
| কুরিয়ার ট্র্যাকিং API, ওয়েবহুক প্রসেসর, হাই-ট্রাফিক SaaS ব্যাকএন্ড | **Laravel Go** | কম RAM-এ হাজারো রিকোয়েস্ট, দ্রুত কম্পাইল, সহজ Go সিনট্যাক্স ও সিঙ্গেল বাইনারি ডিপ্লয় |
| রিয়েল-টাইম ফিনটেক লেজার, অতি ক্রিটিক্যাল পজ-মুক্ত সিস্টেম | **Laravel Rust** | গার্বেজ কালেক্টর নেই, কম্পাইল-টাইম ওনারশিপ ও মেমোরি সেফটি |

## ধাপে ধাপে ইমপ্লিমেন্টেশন: ৪টি বড় মানসিক পরিবর্তন

### ১. এরর হলো সাধারণ ভ্যালু, এক্সেপশন নয়

PHP-তে তুমি `findOrFail» কল করলে এক্সেপশন থ্রো হয় এবং ফ্রেমওয়ার্ক গ্লোবাল হ্যান্ডলারে ৪০০/৪০৪ দেখায়। Go-তে প্রতিটি ফাংশন `(result, error)» রিটার্ন করে। Laravel Go এটাকে খুব ক্লিন করেছে `web.Fail(err)» দিয়ে:
- `model.FromRoute» রো না পেলে `web.Fail(err)» অটোমেটিক `404» দেয়।
- `r.Validate» ফেইল করলে `web.Fail(err)» অটোমেটিক `422» (API) বা ফ্ল্যাশড রিডাইরেক্ট (Web/Inertia) দেয়।
- `auth.Allow(false)» হলে `web.Fail(err)» অটোমেটিক `403» দেয়।

### ২. IoC কন্টেইনারের বদলে টাইপড `Services» স্ট্রাক্ট

সার্ভিস প্রোভাইডার আর রিফ্লেকশন বাইন্ডিংয়ের বদলে `services/services.go»-এ একবার তোমার সব ক্লায়েন্ট (যেমন SSLCommerz, SMS গেটওয়ে, S3 ক্লায়েন্ট) তৈরি করো:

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
> **ভার্সন আপডেট (`v0.6.0+»):** `v0.6.0» থেকে `laravel.BuildServices» কনস্ট্রাক্টর থেকে রিটার্ন করা পয়েন্টার বা ইন্টারফেসকে যেমন আছে তেমনই স্টোর করে। তাই কনস্ট্রাক্টর `*Services» রিটার্ন করলে `laravel.ServicesOf[*Services](ctx)» ব্যবহার করো (পুরনো ভার্সনের মতো `**Services» নয়)।

### ৩. কোনো গোপন Lazy Loading নেই

Eloquent-এ লুপের ভেতর `$parcel->merchant->name» লিখলে অজান্তেই ১০০টা SQL কোয়েরি চলে (N+1 সমস্যা)। Laravel Go-তে `With("merchant")» দিয়ে লোড না করলে `parcel.Merchant» সরাসরি `nil» থাকে। ফলে N+1 বাগ প্রোডাকশনে যাওয়ার সুযোগই পায় না।

### ৪. টাকার হিসাব ও `numeric.Decimal» (`v0.7.0»)

DeshCourier-এর COD টাকার হিসাব বা ফিনটেক অ্যামাউন্টে ফ্লোট ব্যবহার করা বিপজ্জনক। Laravel Go-র `numeric.Decimal» ব্যবহার করো, তবে `v0.7.0» থেকে দুটো `Decimal» ভ্যালু কখনো `==» দিয়ে তুলনা করা যাবে না:

```go
// সঠিক (v0.7.0+)
if parcel.CodAmount.Equal(collectedAmount) {
	// ঠিক পরিমাণ টাকা সংগ্রহ হয়েছে
}
```

> [!WARNING]
> **`v0.7.0» ব্রেকিং চেঞ্জ:** `numeric.Decimal» ও যেসব স্ট্রাক্টে `Decimal» ফিল্ড আছে সেগুলো `==» বা ম্যাপের কী হিসেবে ব্যবহার করলে কম্পাইল এরর দেবে। সবসময় `.Equal(...)» বা `.Cmp(...)» ব্যবহার করো।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **প্যাকেজ ইকোসিস্টেম গ্যাপ**: Go-তে Filament বা Cashier-এর মতো ড্রপ-ইন অ্যাডমিন/বিলিং প্যাকেজ নেই। তবে Go-এর সমৃদ্ধ স্ট্যান্ডার্ড লাইব্রেরি ও `net/http» প্যাকেজগুলো সরাসরি ব্যবহার করা যায়।
2. **পয়েন্টার `nil» প্যানিক**: `With("merchant")» না করে `parcel.Merchant.Name» অ্যাক্সেস করলে `nil pointer dereference» হবে। সবসময় ইগার-লোড নিশ্চিত করো বা `if parcel.Merchant != nil» চেক দাও।
3. **মাইগ্রেশন ও টেমপ্লেট বাইনারিতে এম্বেড**: প্রোডাকশন সার্ভারে Go বা সোর্স কোড রাখার দরকার নেই, তবে Vite-এর `public/build» বা `ASSET_URL» সিডিএন সেটআপ ঠিক রাখতে হবে (`v0.7.0» থেকে `ASSET_URL» রানটাইমে কার্যকর হয়)।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ (৫ মিনিট):**
তোমার বর্তমান কোনো Laravel PHP প্রজেক্টের একটি কন্ট্রোলার মেথড বেছে নাও (যেমন অর্ডার বা পার্সেল তৈরি করা) এবং খাতায় বা Go ফাইলে সেটার ৩টি জিনিস ম্যাপ করো: (১) হ্যান্ডলার সিগনেচার, (২) ভ্যালিডেশন স্ট্রাক্ট, এবং (৩) কোন এররগুলো `web.Fail(err)»-এ যাবে।

> [!TIP]
> **সমাধানের ইঙ্গিত:** দেখবে PHP-র `try/catch» আর `abort_if» সব Go-তে ক্লিন `if err != nil { return web.Fail(err) }» প্যাটার্নে নেমে এসেছে।

## পরবর্তী ধাপ

প্রতিদিনের ডেভেলপমেন্ট ও প্রোডাকশন কমান্ডগুলো হাতের মুঠোয় আনতে পড়ো: [Laravel Go CLI চিট শিট: `laravel» ও `./app» কমান্ডের সম্পূর্ণ রেফারেন্স](/learn/laravel-go/laravel-go-cli-cheat-sheet)।
