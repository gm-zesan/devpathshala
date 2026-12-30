---
id: "search-feature-flags-and-localization-in-laravel-go"
slug: "search-feature-flags-and-localization-in-laravel-go"
translation_key: "search-feature-flags-and-localization-in-laravel-go"
title_bn: "Laravel Go-তে Search, Feature Flags ও Localization (i18n)"
title_en: "Search, Feature Flags and Localization (i18n) in Laravel Go"
summary_bn: "Laravel Go (v0.7.0)-এ search.Query[T] ফুল-টেক্সট সার্চ (Meilisearch/Typesense), feature.Define ও feature.For দিয়ে স্কোপড ফিচার ফ্ল্যাগ, এবং lang.Get/lang.Choice দিয়ে বাংলা-ইংরেজি লোকালাইজেশন শেখো।"
content_type: "guide"
track: "laravel-go"
category: "ecosystem"
tags: ["search", "feature-flags", "localization", "i18n", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["models-and-relationships-in-laravel-go", "authentication-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Search"
    url: "https://laravel.com/go/docs/search"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Feature Flags"
    url: "https://laravel.com/go/docs/feature-flags"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Localization"
    url: "https://laravel.com/go/docs/localization"
    kind: "official-docs"
locale: "bn"
---

## কী শিখবে

- `bootstrap/app.go`-তে `Searchable: []any{models.Parcel{}}` রেজিস্টার করে `search.Query[models.Parcel](q).Get(r)` দিয়ে দ্রুত ফুল-টেক্সট সার্চ।
- `feature.Define` ও `feature.For(user).Active(r, ...)` দিয়ে মার্চেন্ট-ভিত্তিক গ্র্যাজুয়াল ফিচার রোলআউট।
- `lang.Get(r, "Welcome back, :name!", "name", user.Name)` ও `lang.Choice` দিয়ে বাংলা-ইংরেজি বহুভাষী অ্যাপ বানানো।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| ফিচার | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| ফুল-টেক্সট সার্চ | Laravel Scout (`Parcel::search($q)->get()`) | `search.Query[models.Parcel](q).Get(r)` |
| ফিচার ফ্ল্যাগ | Laravel Pennant (`Feature::active(...)`) | `feature.For(user).Active(r, features.NewAPI)` |
| ট্রান্সলেশন | `__('Welcome, :name', ['name' => $n])` | `lang.Get(r, "Welcome, :name", "name", n)` |
| প্লুরাল ট্রান্সলেশন | `trans_choice(...)` | `lang.Choice(r, count, ":count parcel", ":count parcels")` |

## সার্চ, ফিচার ফ্ল্যাগ ও লোকালাইজেশন ফ্লো

```mermaid
flowchart LR
    A["Merchant Request"] --> B["lang.Get / lang.Choice (bn / en)"]
    A --> C{"feature.For(user).Active(InstantCod)?"}
    C -->|"হ্যাঁ"| D["নতুন Instant COD UI দেখাও"]
    C -->|"না"| E["স্ট্যান্ডার্ড UI দেখাও"]
    A --> F["search.Query[models.Parcel](q).Get(r)"]
```

## কখন ব্যবহার করবে, কখন করবে না

| ফিচার | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `go.laravel.com/search` | টাইপো-টলারেন্ট পার্সেল/মার্চেন্ট সার্চ ও ফ্যাসেটেড ফিল্টার | সাধারণ `id = ?` লুকআপে (সরাসরি DB কুয়েরি দ্রুত) |
| `go.laravel.com/feature` | নতুন COD ফিচার বা ড্যাশবোর্ড ১০% মার্চেন্টে রোলআউট করতে | স্থায়ী কনফিগারেশন বা সিক্রেট রাখতে (সেখানে `config`) |
| `go.laravel.com/lang` | বাংলা + ইংরেজি UI মেসেজ, ফ্ল্যাশ ও ইমেইলে | কোড আইডেন্টিফায়ার বা লগ মেসেজে (লগ ইংরেজিতে রাখো) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. ফুল-টেক্সট সার্চ (`go.laravel.com/search`)

`bootstrap/app.go`-তে `Searchable: []any{models.Parcel{}}` যোগ করো, তারপর হ্যান্ডলারে কুয়েরি করো:

```go
parcels, err := search.Query[models.Parcel](params.Q).Get(r)
if err != nil {
	return web.Fail(err)
}
```

### ২. স্কোপড ফিচার ফ্ল্যাগ (`go.laravel.com/feature`)

```go
// features/flags.go
var InstantCod = feature.Define("instant_cod", func(ctx context.Context, user *models.User) (bool, error) {
	return user.IsEnterprise, nil
})

// হ্যান্ডলারে চেক:
active, err := feature.For(user).Active(r, features.InstantCod)
```

### ৩. লোকালাইজেশন (`go.laravel.com/lang`)

`:name`, `:Name` (ক্যাপিটালাইজড) এবং `:NAME` (অল-ক্যাপস) প্লেসহোল্ডার অটোমেটিক কেস বদলে দেয়:

```go
greeting := lang.Get(r, "Welcome back, :name!", "name", merchant.Name)
summary := lang.Choice(r, count, ":count parcel", ":count parcels")
r.Session().Flash("status", lang.Get(r, "Your profile has been saved."))
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **Typesense-এ `nil` ফিল্টার (`v0.7.0`):** Typesense `nil` দিয়ে ফিল্টার করতে পারে না এবং error দেয়; পরিবর্তে বুলিয়ান ফিল্ড (যেমন `has_rider`) ইনডেক্স করে ফিল্টার করো।
- **টেস্টে `FEATURE_STORE=memory`:** `tests/tests.go`-এ `FEATURE_STORE=memory` রাখলে ফ্ল্যাগ স্টেট টেস্টের বাইরে লিক হয় না।

> [!TIP]
> ফিচার ফ্ল্যাগ গ্র্যাজুয়াল রোলআউট করতে `feature.Define`-এর ভেতরে `lottery.Odds(1, 10).Draw(ctx)` ব্যবহার করতে পারো, এবং রেজাল্ট DB-তে সেভ থাকায় ওই ইউজার সবসময় একই অভিজ্ঞতা পাবে।

## নিজে চেষ্টা করো

DeshCourier-এ `feature.Define("smart_routing", ...)` ফ্ল্যাগ বানাও যা প্রথম ১০% হাবের জন্য চালু হবে, এবং `lang.Choice` দিয়ে পেন্ডিং পার্সেল সংখ্যা দেখাও।

## পরবর্তী ধাপ

- কাস্টম CLI কমান্ড ও রিইউজেবল প্যাকেজ বানাতে পড়ো: [Laravel Go-তে Console Commands ও Package Development](/laravel-go/console-commands-and-packages-in-laravel-go)
