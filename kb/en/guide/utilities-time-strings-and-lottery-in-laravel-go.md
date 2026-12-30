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
locale: "en"
summary_en: "Master Laravel Go (v0.7.0) built-in utilities: testable clock via date.Now(r), str.Slug/Snake/Camel/Limit/Plural, number.Format/Abbreviate/FileSize/Percentage, and deterministic lottery.Odds."
---

## What You Will Learn

- Using `date.Now(r)` instead of `time.Now()` so `client.Travel(...)` works reliably in tests.
- Formatting strings with `go.laravel.com/str` (`Slug`, `Snake`, `Camel`, `Plural`, `Limit`) and numbers with `go.laravel.com/number` (`Format`, `Abbreviate`, `FileSize`, `Percentage`).
- Probabilistic sampling with `lottery.Odds(1, 20).Draw(r)` and deterministic testing via `laraveltest.Lottery(lottery.AlwaysWin)`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Utility | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Current time (testable) | `now()` (Carbon) | `date.Now(r)` (`go.laravel.com/date`) |
| Slug | `Str::slug('Dhaka Hub 1')` | `str.Slug("Dhaka Hub 1")` |
| Snake / Camel | `Str::snake` / `Str::camel` | `str.Snake` / `str.Camel` |
| Number abbreviate | `Number::abbreviate(1250000)` | `number.Abbreviate(1_250_000)` |
| File size | `Number::fileSize(1536)` | `number.FileSize(1536)` |
| Lottery sampling | `Lottery::odds(1, 20)` | `lottery.Odds(1, 20).Draw(r)` |

## Utility Package Map

```mermaid
flowchart LR
    A["App / Handler"] --> B["go.laravel.com/date -> date.Now(r)"]
    A --> C["go.laravel.com/str -> Slug / Snake / Limit"]
    A --> D["go.laravel.com/number -> Format / Abbreviate / FileSize"]
    A --> E["go.laravel.com/lottery -> Odds(1, 20).Draw(r)"]
```

## When to Use, When to Avoid

| Helper | When to Use | When to Avoid |
| --- | --- | --- |
| `date.Now(r)` | Every business timestamp, expiry, and deadline | Never bypass with `time.Now()` if tests use time travel |
| `number.Format` / `Abbreviate` | Dashboard KPI cards and UI summaries | Exact monetary storage or arithmetic (use `numeric.Decimal`) |
| `lottery.Odds` | Session pruning, survey prompts, slow-query sampling | Security tokens or cryptographic randomness |

## Step-by-Step Implementation

### 1. Testable Clock (`date.Now`) and Timezones

```go
now := date.Now(r)
dhaka, _ := time.LoadLocation("Asia/Dhaka")
today := now.In(dhaka).Format(time.DateOnly) // e.g. 2026-12-29
```

### 2. `str` and `number` Helpers

```go
slug := str.Slug("Dhaka Central Hub")       // "dhaka-central-hub"
table := str.Plural(str.Snake("CodPayout")) // "cod_payouts"
short := str.Limit(parcel.Address, 30)      // 30 chars + "..."

formatted := number.Format(1234567)         // "1,234,567"
compact := number.Abbreviate(1_250_000)     // "1.3M"
size := number.FileSize(1536)               // "1.5 KB"
rate := number.Percentage(94.25, 1)         // "94.3%"
```

### 3. `lottery.Odds` and Deterministic Tests

```go
// Show a delivery survey to 1 in 20 merchants
showSurvey := lottery.Odds(1, 20).Draw(r)

// Avoid flaky tests with AlwaysWin or AlwaysLose:
client := tests.New(t, laraveltest.Lottery(lottery.AlwaysWin))
```

## Production Gotchas and Debugging

- **`time.Now()` vs `date.Now(r)`:** Using `time.Now()` ignores `client.Travel(...)` in tests.
- **Flaky lottery tests:** Always pass `laraveltest.Lottery(lottery.AlwaysWin)` or `AlwaysLose` when testing sampled branches.

> [!TIP]
> Tune session garbage collection easily via `cfg.Session.Lottery = lottery.Odds(1, 50)`.

## Hands-On Mini Challenge

On DeshCourier's merchant dashboard, format today's `Asia/Dhaka` date with `date.Now(r)`, abbreviate total parcels with `number.Abbreviate`, and show a feedback banner to 1 in 10 visits using `lottery.Odds(1, 10).Draw(r)`.

## Next Steps

- Review breaking changes through v0.7.0: [Upgrading Laravel Go from v0.5 to v0.7](/laravel-go/upgrading-laravel-go-0-5-to-0-7)
