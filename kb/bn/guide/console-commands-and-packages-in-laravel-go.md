---
id: "console-commands-and-packages-in-laravel-go"
slug: "console-commands-and-packages-in-laravel-go"
translation_key: "console-commands-and-packages-in-laravel-go"
title_bn: "Laravel Go-তে Console Commands ও Package Development"
title_en: "Console Commands and Package Development in Laravel Go"
summary_bn: "Laravel Go (v0.7.0)-এ console.Console দিয়ে কাস্টম আর্টিসান-স্টাইল CLI কমান্ড, আনঅ্যাটেনডেড প্রম্পট ভ্যালিডেশন (--no-interaction) এবং laravel.Options.Packages দিয়ে রিইউজেবল Go প্যাকেজ তৈরি শেখো।"
content_type: "guide"
track: "laravel-go"
category: "cli"
tags: ["console", "cli", "packages", "architecture", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["laravel-go-cli-cheat-sheet", "configuration-lifecycle-services-and-context-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Console"
    url: "https://laravel.com/go/docs/console"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Package Development"
    url: "https://laravel.com/go/docs/packages"
    kind: "official-docs"
locale: "bn"
---

## কী শিখবে

- `Run(ctx context.Context, c *console.Console) error` মেথড দিয়ে টাইপড কাস্টম CLI কমান্ড বানানো।
- `--no-interaction` মোডে (ক্রন/শিডিউলার) প্রম্পট ডিফল্ট ভ্যালিডেশন (`v0.7.0`)।
- `laravel.Options.Packages` দিয়ে রাউট, মাইগ্রেশন, ভিউ ও কনফিগসহ রিইউজেবল Laravel Go প্যাকেজ তৈরি।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| কাজের ধরন | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| কাস্টম কমান্ড | `class PruneParcels extends Command` | স্ট্রাক্ট + `Run(ctx, c *console.Console) error` |
| প্যাকেজ রেজিস্ট্রেশন | `ServiceProvider` + Composer auto-discovery | `laravel.Options{Packages: ...}` |
| আনঅ্যাটেনডেড রান | `php artisan ... --no-interaction` | `./app ... --no-interaction` |

## কমান্ড ও প্যাকেজ রেজিস্ট্রেশন ফ্লো

```mermaid
flowchart LR
    A["bootstrap/app.go -> laravel.Options"] --> B["Packages: []laravel.Package"]
    B --> C["প্যাকেজ যোগ করে Routes / Migrations / Commands"]
    A --> D["App Commands: Run(ctx, c *console.Console)"]
    D --> E["laravel <cmd> (Dev) / ./app <cmd> (Prod)"]
```

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| কাস্টম Console Command | নাইটলি COD রিকনসিলিয়েশন, ডেটা মাইগ্রেশন, হেলথ অডিট | ওয়েব রিকোয়েস্টের ভেতরে তাৎক্ষণিক ইউজার অ্যাকশনে |
| Reusable Package | একাধিক অ্যাপে একই পেমেন্ট গেটওয়ে (যেমন bKash/SSLCommerz) বা অডিট লগ শেয়ার করতে | একটিমাত্র অ্যাপের নিজস্ব ডোমেইন লজিকে (অযথা আলাদা রিপো বানিয়ো না) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. কাস্টম CLI কমান্ড লেখা

```go
package commands

import (
	"context"

	"go.laravel.com/console"
	"go.laravel.com/db"
)

type PruneExpiredQuotes struct {
	Days int
}

func (p *PruneExpiredQuotes) Run(ctx context.Context, c *console.Console) error {
	deleted, err := db.Table("shipping_quotes").WhereEq("expired", true).Delete(ctx)
	if err != nil {
		return err
	}
	c.Infof("Pruned %d expired shipping quotes.", deleted)
	return nil
}
```

### ২. `laravel.Options.Packages`-এ প্যাকেজ ইনস্টল করা

একটি প্যাকেজ নিজের রাউট, মাইগ্রেশন, ভিউ ও কমান্ড বান্ডল করে দেয়, যা অ্যাপের `bootstrap/app.go`-র `laravel.Options`-এ যুক্ত করা হয়:

```go
func Options() laravel.Options {
	return laravel.Options{
		// Packages: []laravel.Package{bkash.Package()},
	}
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`v0.7.0` প্রম্পট ডিফল্ট ভ্যালিডেশন:** শিডিউল্ড বা ডেপ্লয়েড কমান্ডে ইন্টারঅ্যাক্টিভ প্রম্পটের ডিফল্ট মান `console.Required` বা `console.Validate` না মানলে এখন ফেইল হয়। ডিপ্লয়ের আগে প্রতিটি শিডিউল্ড কমান্ড একবার `--no-interaction` দিয়ে টেস্ট করো।
- **লং-রানিং কমান্ডে ট্রেসিং:** লং-রানিং ওয়াচার কমান্ডের অটোমেটিক ট্রেস স্প্যান থাকে না; প্রতিটি লুপ পাসে নিজের `tracing.Start` বসাও।

> [!TIP]
> প্রোডাকশন সার্ভারে `laravel` CLI ইনস্টল করার দরকার নেই; কম্পাইল করা সিঙ্গেল বাইনারি `./app <command>` দিয়েই সব কাস্টম কমান্ড চলে।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য `cod:reconcile` কমান্ড লেখো যেটি পেন্ডিং COD সেটেলমেন্ট গুনে `c.Infof` দিয়ে রিপোর্ট দেখাবে এবং `--no-interaction` দিয়ে চালিয়ে যাচাই করো।

## পরবর্তী ধাপ

- ডেট/টাইম, স্ট্রিং, নাম্বার ও লটারি ইউটিলিটি শিখতে পড়ো: [Laravel Go ইউটিলিটি: Date/Time, Strings, Numbers ও Lottery](/laravel-go/utilities-time-strings-and-lottery-in-laravel-go)
