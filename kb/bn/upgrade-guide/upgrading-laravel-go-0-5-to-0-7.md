---
id: "upgrading-laravel-go-0-5-to-0-7"
slug: "upgrading-laravel-go-0-5-to-0-7"
translation_key: "upgrading-laravel-go-0-5-to-0-7"
title_bn: "Laravel Go v0.5 থেকে v0.7 আপগ্রেড গাইড: সব ব্রেকিং চেঞ্জ ও ফিক্স"
title_en: "Upgrading Laravel Go from v0.5 to v0.7: Every Breaking Change and Behavioral Update"
summary_bn: "Laravel Go v0.5.0, v0.6.0 এবং v0.7.0 (2026-12-27)-এর প্রতিটি ব্রেকিং চেঞ্জ: Mailable ctx, TrustedProxies, লগইন থ্রটলিং, numeric.Decimal তুলনা, Chain Catch ও MySQL ডেডলক ফিক্স।"
content_type: "upgrade-guide"
track: "laravel-go"
category: "upgrading"
tags: ["upgrading", "v0.5", "v0.6", "v0.7", "breaking-changes", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["upgrading-laravel-go-to-0-4"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Upgrading"
    url: "https://laravel.com/go/docs/upgrading"
    kind: "official-docs"
  - label: "Laravel Go Official Changelog (upgrade.md)"
    url: "https://github.com/laravel/go-framework/blob/v0.7.0/docs/upgrade.md"
    kind: "github"
locale: "bn"
---

## কী শিখবে

- `v0.4.0` থেকে `v0.5.0`, `v0.6.0` এবং লেটেস্ট `v0.7.0`-এ নিরাপদ আপগ্রেড ধাপ।
- প্রতিটি রিলিজের কম্পাইল-টাইম ব্রেকিং চেঞ্জ ও রানটাইম বিহেভিয়ারাল পরিবর্তন।
- আপগ্রেডের আগে ও পরে চালানোর প্রোডাকশন চেকলিস্ট।

## রিলিজ-ভিত্তিক ব্রেকিং চেঞ্জ টেবিল

| ভার্সন | ব্রেকিং / গুরুত্বপূর্ণ পরিবর্তন | তোমার কোডে কী বদলাবে |
| --- | --- | --- |
| `v0.5.0` | Mailable ও Notification এখন `ctx` পায় | `Build(ctx context.Context) mail.Message` ও `Messages(ctx, user)` সিগনেচার আপডেট করো |
| `v0.5.0` | IPv6 `/64` রেট লিমিটিং | কাস্টম রেট-লিমিট কী-তে `r.IP()`-এর বদলে `r.IPNetwork()` ব্যবহার করো |
| `v0.6.0` | `Middleware.Proxies` -> `TrustedProxies` | `bootstrap/app.go`-তে ফিল্ড রিনেম করো |
| `v0.6.0` | বিল্ট-ইন ৫/মিনিট লগইন থ্রটলিং | ম্যানুয়াল `rate.Attempt` সরাও; কাস্টম লিমিটে `auth.AttemptThrottled` ব্যবহার করো (JSON-এ এখন `429`) |
| `v0.6.0` | স্কিপড ইউনিক জব খালি `JobID` দেয় | `queue.JobID` সেভ করার আগে `""` চেক করো |
| `v0.7.0` | `numeric.Decimal` `==` দিয়ে তুলনা করা যায় না | `a.Equal(b)` বা `a.Compare(b)` ব্যবহার করো |
| `v0.7.0` | Chain callback-এ `Catch` মেথড লাগে | কিউ চেইন হ্যান্ডলারে `Catch` যোগ করো |
| `v0.7.0` | `ASSET_URL` এখন রানটাইমে চালু হয় | Vite অ্যাসেট CDN-এ না থাকলে `.env` থেকে `ASSET_URL` সরাও |
| `v0.7.0` | `--no-interaction` প্রম্পট ডিফল্ট ভ্যালিডেশন | শিডিউল্ড CLI কমান্ড `--no-interaction` দিয়ে টেস্ট করো |
| `v0.7.0` | MySQL/MariaDB ডেডলক রোলব্যাক সেফটি | ট্রানজ্যাকশন রিট্রাইয়ে `db.TransactionWithAttempts` ব্যবহার করো |

## আপগ্রেড এক্সিকিউশন ফ্লো

```mermaid
flowchart LR
    A["go.mod -> v0.7.0 আপডেট"] --> B["Signature Fix (Build ctx, TrustedProxies, Equal)"]
    B --> C["go test ./..."]
    C --> D["Scheduled CLI --no-interaction চেক"]
    D --> E["ASSET_URL ও DB ডেডলক অডিট -> Deploy"]
```

## কোড ফিক্স উদাহরণ (`v0.7.0`)

`v0.7.0`-এ `numeric.Decimal` সরাসরি `==` দিয়ে তুলনা করলে কম্পাইল হয় না; `Equal` ব্যবহার করো:

```go
// ভুল (v0.7.0-এ কম্পাইল এরর):
// if parcel.CodAmount == settlement.TotalAmount

// সঠিক (v0.7.0):
if parcel.CodAmount.Equal(settlement.TotalAmount) {
	// ম্যাচ করেছে
}
```

## আপগ্রেড চেকলিস্ট

1. `go.mod`-এ `go.laravel.com`-কে `v0.7.0`-এ আপডেট করে `go mod tidy` চালাও।
2. কোডবেসে `Middleware.Proxies`, `==` সহ `Decimal`, এবং `Build()` (কনটেক্সট ছাড়া) সার্চ করে ঠিক করো।
3. প্রোডাকশন `.env`-এ `ASSET_URL` এবং `SQS_REGION` আছে কিনা যাচাই করো।
4. সব শিডিউল্ড কমান্ড `--no-interaction` দিয়ে একবার চালিয়ে দেখো।
5. `go test ./...` সব পাস করলে বাইনারি রিবিল্ড করে ডিপ্লয় করো।

> [!TIP]
> ফ্রেমওয়ার্ক আপগ্রেড করলে রিপোর এআই এজেন্ট স্কিলগুলো নিজে থেকে আপডেট হয় না; নতুন `v0.7.0` অথেনটিকেশন ও প্যাটার্নের জন্য তোমার কোডিং এজেন্টকে স্কিল আপডেট করতে বলো।

## পরবর্তী ধাপ

- পুরো Laravel Go ডক্সের ম্যাপ দেখতে পড়ো: [Laravel Go ডক্স ম্যাপ](/laravel-go/laravel-go-docs-explained)
