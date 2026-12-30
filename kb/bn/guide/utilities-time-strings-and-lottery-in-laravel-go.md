---
id: "utilities-time-strings-and-lottery-in-laravel-go"
slug: "utilities-time-strings-and-lottery-in-laravel-go"
translation_key: "utilities-time-strings-and-lottery-in-laravel-go"
title_bn: "Laravel Go ইউটিলিটি: Date/Time, Strings, Numbers ও Lottery"
title_en: "Laravel Go Utilities: Date/Time, Strings, Numbers and Lottery"
summary_bn: "Laravel Go (v0.7.0)-এর বিল্ট-ইন ইউটিলিটি প্যাকেজ: date.Now(r) (টেস্টেবল ক্লক), str.Slug/Snake/Camel/Limit/Plural, number.Format/Abbreviate/FileSize এবং lottery.Odds ও laraveltest.Lottery শেখো।"
content_type: "guide"
track: "laravel-go"
category: "reference"
tags: ["time", "date", "strings", "numbers", "lottery", "utilities", "laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 8
prerequisites: ["getting-started-with-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Dates and Time"
    url: "https://laravel.com/go/docs/time"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Strings and Numbers"
    url: "https://laravel.com/go/docs/strings"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Lottery"
    url: "https://laravel.com/go/docs/lottery"
    kind: "official-docs"
locale: "bn"
---

## কী শিখবে

- `time.Now()`-এর বদলে `date.Now(r)` ব্যবহার করা যাতে টেস্টে `client.Travel(...)` কাজ করে।
- `go.laravel.com/str` দিয়ে `Slug`, `Snake`, `Camel`, `Plural`, `Limit` এবং `go.laravel.com/number` দিয়ে `Format`, `Abbreviate`, `FileSize`, `Percentage`।
- `lottery.Odds(1, 20).Draw(r)` দিয়ে প্রোবাবিলিস্টিক স্যাম্পলিং এবং `laraveltest.Lottery(lottery.AlwaysWin)` দিয়ে ডিটারমিনিস্টিক টেস্টিং।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| ইউটিলিটি | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| বর্তমান সময় (টেস্টেবল) | `now()` (Carbon) | `date.Now(r)` (`go.laravel.com/date`) |
| স্লাগ তৈরি | `Str::slug('Dhaka Hub 1')` | `str.Slug("Dhaka Hub 1")` |
| স্নেক / ক্যামেল | `Str::snake` / `Str::camel` | `str.Snake` / `str.Camel` |
| নাম্বার ফরম্যাট | `Number::abbreviate(1250000)` | `number.Abbreviate(1_250_000)` |
| ফাইল সাইজ | `Number::fileSize(1536)` | `number.FileSize(1536)` |
| লটারি স্যাম্পলিং | `Lottery::odds(1, 20)` | `lottery.Odds(1, 20).Draw(r)` |

## ইউটিলিটি প্যাকেজ ম্যাপ

```mermaid
flowchart LR
    A["App / Handler"] --> B["go.laravel.com/date -> date.Now(r)"]
    A --> C["go.laravel.com/str -> Slug / Snake / Limit"]
    A --> D["go.laravel.com/number -> Format / Abbreviate / FileSize"]
    A --> E["go.laravel.com/lottery -> Odds(1, 20).Draw(r)"]
```

## কখন ব্যবহার করবে, কখন করবে না

| হেল্পার | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `date.Now(r)` | প্রতিটি বিজনেস লজিক, এক্সপায়ারি ও টাইমস্ট্যাম্পে | কখনোই `time.Now()` দিয়ে রিপ্লেস কোরো না (টেস্টে ট্রাভেল ভাঙবে) |
| `number.Format` / `Abbreviate` | ড্যাশবোর্ড KPI কার্ড ও UI রিপোর্টে | টাকার আসল হিসাব রাখতে (সেখানে `numeric.Decimal` ব্যবহার করো) |
| `lottery.Odds` | সেশন ক্লিনআপ, সার্ভে পপআপ, স্লো-কুয়েরি স্যাম্পলিং | সিকিউরিটি টোকেন বা ক্রিপ্টোগ্রাফিক র‍্যান্ডমনেসে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. টেস্টেবল ক্লক (`date.Now`) ও টাইমজোন

```go
now := date.Now(r)
dhaka, _ := time.LoadLocation("Asia/Dhaka")
today := now.In(dhaka).Format(time.DateOnly) // যেমন 2026-12-29
```

### ২. `str` ও `number` হেল্পার

```go
slug := str.Slug("Dhaka Central Hub")       // "dhaka-central-hub"
table := str.Plural(str.Snake("CodPayout")) // "cod_payouts"
short := str.Limit(parcel.Address, 30)      // 30 chars + "..."

formatted := number.Format(1234567)         // "1,234,567"
compact := number.Abbreviate(1_250_000)     // "1.3M"
size := number.FileSize(1536)               // "1.5 KB"
rate := number.Percentage(94.25, 1)         // "94.3%"
```

### ৩. `lottery.Odds` ও ডিটারমিনিস্টিক টেস্ট

```go
// প্রতি ২০ জন মার্চেন্টের ১ জনকে ডেলিভারি সার্ভে দেখাও
showSurvey := lottery.Odds(1, 20).Draw(r)

// টেস্টে ফ্ল্যাকিনেস এড়াতে AlwaysWin বা AlwaysLose:
client := tests.New(t, laraveltest.Lottery(lottery.AlwaysWin))
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`time.Now()` বনাম `date.Now(r)`:** কোডে `time.Now()` লিখলে টেস্টে `client.Travel(...)` কাজ করবে না।
- **ফ্ল্যাকি লটারি টেস্ট:** লটারি-নির্ভর ফিচার টেস্ট করার সময় সবসময় `laraveltest.Lottery(lottery.AlwaysWin)` বা `AlwaysLose` পাস করো।

> [!TIP]
> `cfg.Session.Lottery = lottery.Odds(1, 50)` দিয়ে ব্যাকগ্রাউন্ড সেশন গার্বেজ কালেকশন সহজে টিউন করা যায়।

## নিজে চেষ্টা করো

DeshCourier-এর মার্চেন্ট ড্যাশবোর্ডে `date.Now(r)` দিয়ে আজকের তারিখ (`Asia/Dhaka`), `number.Abbreviate` দিয়ে মোট পার্সেল সংখ্যা এবং `lottery.Odds(1, 10).Draw(r)` দিয়ে ফিডব্যাক ব্যানার দেখাও।

## পরবর্তী ধাপ

- v0.5.0 থেকে v0.7.0 আপগ্রেড গাইড পড়ো: [Laravel Go v0.5 থেকে v0.7 আপগ্রেড গাইড](/laravel-go/upgrading-laravel-go-0-5-to-0-7)
