---
id: "task-scheduling-in-laravel-go"
slug: "task-scheduling-in-laravel-go"
locale: "bn"
translation_key: "task-scheduling-in-laravel-go"
title_bn: "Laravel Go-তে Task Scheduling: UTC, কনকারেন্সি, OnOneRunner ও No-Overlap"
title_en: "Task Scheduling in Laravel Go: UTC, Concurrency, OnOneRunner and No-Overlap"
summary_bn: "Laravel Go (v0.7.0)-এ commands/schedule.go, বাংলাদেশ সময় (UTC+6) থেকে UTC কনভার্সন, কনকারেন্ট ও Blocking টাস্ক, WithoutOverlapping + OnOneRunner শেয়ার্ড ক্যাশ লক, হুক, v0.7.0 --no-interaction চেক এবং টেস্টিং শেখো।"
content_type: "guide"
track: "laravel-go"
category: "scheduling"
tags: ["scheduling", "cron", "concurrency", "locks", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 10
prerequisites: ["queues-and-jobs-in-laravel-go", "laravel-go-cli-cheat-sheet"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Scheduling"
    url: "https://laravel.com/go/docs/scheduling"
    kind: "official-docs"
  - label: "Laravel Go Framework Source Docs - scheduling.md"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/scheduling.md"
    kind: "official-docs"
  - label: "Laravel Go Official Upgrade Guide (v0.7.0)"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Laravel Go-তে Task Scheduling: UTC, কনকারেন্সি, OnOneRunner ও No-Overlap

প্রোডাকশন অ্যাপে অসংখ্য পুনরাবৃত্তিমূলক কাজ থাকে: **DeshCourier**-এ প্রতি রাত ১১টায় মার্চেন্টদের COD সেটেলমেন্ট হিসাব করা, প্রতি ঘণ্টায় মেয়াদোত্তীর্ণ ট্র্যাকিং টোকেন মোছা, আর ৪৮ ঘণ্টার পুরনো `failed_jobs` পরিষ্কার করা। প্রতিটি কাজের জন্য সার্ভারে আলাদা আলাদা cron এন্ট্রি ম্যানেজ করা ভীষণ ঝামেলার।

Laravel Go-তে পুরো শিডিউল থাকে ভার্সন-কন্ট্রোলড `commands/schedule.go` ফাইলে, আর সার্ভারে শুধু **একটাই** cron এন্ট্রি দিতে হয় (Laravel Cloud-এ তো সেটাও লাগে না, একটা টগল অন করলেই হয়!)।

## কী শিখবে

- `commands/schedule.go`-তে `s.Call`, `s.Command`, এবং `s.Job` দিয়ে টাস্ক শিডিউল করা।
- কেন সব শিডিউল **UTC**-তে চলে এবং বাংলাদেশ সময় (BST / UTC+6) কীভাবে কনভার্ট করবে।
- বাই ডিফল্ট কনকারেন্ট এক্সিকিউশন বনাম `Blocking()` দিয়ে অর্ডার মেনে চলা।
- মাল্টি-সার্ভারে `s.UseCache(cache.Use("database"))`, `WithoutOverlapping()` ও `OnOneRunner()`।
- `Before`, `OnSuccess`, `OnFailure` হুক, `v0.7.0`-এর `--no-interaction` প্রম্পট ভ্যালিডেশন, এবং নামকৃত ফাংশন টেস্ট করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- |
| `routes/console.php` (`Schedule::...`) | `commands/schedule.go` (`func Schedule(ctx, s *schedule.Schedule)`) |
| `Schedule::call(fn () => ...)->daily()` | `s.Call("name", NamedFunc).Daily()` |
| `Schedule::command('cod:reconcile')->hourly()` | `s.Command("cod:reconcile").Hourly()` |
| `Schedule::job(new SendDigest)->daily()` | `s.Job(jobs.SendDigest{}).Name("digest").Daily()` |
| `->withoutOverlapping()` | `.WithoutOverlapping()` / `.WithoutOverlappingFor(30 * time.Minute)` |
| `->onOneServer()` | `.OnOneRunner()` |
| `php artisan schedule:work` | `laravel schedule:work` (লোকাল) / `./app schedule:run` (সার্ভার) |

পাশাপাশি শিডিউল ডেফিনিশন দেখো:

```php
// Laravel PHP: routes/console.php
Schedule::command('cod:reconcile')
    ->dailyAt('17:00')
    ->onOneServer()
    ->withoutOverlapping();
```

```go
// Laravel Go (v0.7.0): commands/schedule.go
s.Command("cod:reconcile").
	DailyAt("17:00").
	OnOneRunner().
	WithoutOverlapping()
```

### বাংলাদেশ সময় (UTC+6) থেকে UTC কনভার্সন চিট-শিট

Laravel Go-র শিডিউলার সবসময় **UTC** ব্যবহার করে, যাতে ডেলাইট সেভিং বা সার্ভার টাইমজোন বদলালেও কোনো টাস্ক দুবার বা মিস না হয়। ঢাকার সময়ে শিডিউল করতে হলে ৬ ঘণ্টা বিয়োগ করে দাও:

| ঢাকার সময় (BST, UTC+6) | Laravel Go শিডিউলে লিখবে (UTC) |
| --- | --- |
| সকাল ৯:০০ (অফিস শুরু) | `.DailyAt("03:00")` |
| দুপুর ২:০০ (হাব ডিসপ্যাচ চেক) | `.DailyAt("08:00")` |
| রাত ১১:০০ (COD সেটেলমেন্ট) | `.DailyAt("17:00")` |
| রাত ১২:০০ (নাইটলি ক্লিনআপ) | `.DailyAt("18:00")` |

## মাল্টি-সার্ভার শিডিউলার লক আর্কিটেকচার (Mermaid)

```mermaid
flowchart TD
    S1[Server 1: ./app schedule:run] --> L[(Shared Cache: Database / Redis)]
    S2[Server 2: ./app schedule:run] --> L
    L -->|Lock Acquired| R1[Server 1 runs cod:reconcile]
    L -->|Lock Exists| R2[Server 2 skips task safely]
    R1 -->|Finish / Error| H[OnSuccess / OnFailure Hooks]
    H --> U[Release WithoutOverlapping Lock]
```

## কখন ব্যবহার করবে, কখন করবে না

| টাস্কের ধরন | সেরা পদ্ধতি | কেন |
| --- | --- | --- |
| ছোট ক্লিনআপ (১-৫ সেকেন্ড) | `s.Call("prune-...", NamedFunc)` | আলাদা কমান্ড ফাইল লাগে না, সরাসরি টেস্ট করা যায় |
| বড় রিপোর্ট / রিইউজেবল টুল | `s.Command("cod:reconcile")` | ম্যানুয়ালি CLI থেকেও রান করা যায় |
| ভারী কাজ যা রিট্রাই ও ব্যাকঅফ চায় | `s.Job(jobs.SyncLedger{})` | শিডিউলার শুধু কিউতে পুশ করে বেরিয়ে যাবে, ওয়ার্কার রিট্রাই সামলাবে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. `commands/schedule.go`-তে শিডিউল ও শেয়ার্ড ক্যাশ লক

`bootstrap/app.go`-এ `Options.Schedule: commands.Schedule` পাস করা থাকে। মাল্টি-সার্ভার লক কাজ করানোর জন্য `s.UseCache` দিয়ে শেয়ার্ড স্টোর (যেমন `database` বা `redis`) সেট করে নাও:

```go
// commands/schedule.go
package commands

import (
	"context"
	"log/slog"
	"time"

	"go.laravel.com/cache"
	"go.laravel.com/db"
	"go.laravel.com/schedule"

	"app/jobs"
)

func Schedule(ctx context.Context, s *schedule.Schedule) {
	// সব লক (OnOneRunner ও WithoutOverlapping) শেয়ার্ড DB ক্যাশে রাখো
	s.UseCache(cache.Use("database"))

	// ১. নামকৃত ফাংশন (রাত ১২টা ঢাকা = ১৮:০০ UTC)
	s.Call("prune-expired-tracking-tokens", PruneExpiredTrackingTokens).
		DailyAt("18:00").
		OnOneRunner()

	// ২. অর্ডার-ডিপেন্ডেন্ট টাস্ক: আগে COD রিকনসাইল, তারপর স্টেটমেন্ট পাঠানো
	s.Command("cod:reconcile").
		DailyAt("17:00"). // রাত ১১টা ঢাকা
		OnOneRunner().
		WithoutOverlappingFor(45 * time.Minute).
		Blocking().
		OnFailure(func(ctx context.Context, res schedule.Result) error {
			slog.ErrorContext(ctx, "COD reconcile failed", "error", res.Err, "duration", res.Duration)
			return nil
		})

	s.Command("cod:send-statements").
		DailyAt("17:00").
		OnOneRunner()

	// ৩. একই জব টাইপ একাধিকবার শিডিউল করলে অবশ্যই আলাদা Name() দাও!
	s.Job(jobs.SendMerchantDigest{Tier: "enterprise"}).
		Name("enterprise-digest").
		DailyAt("03:00").
		OnOneRunner()

	s.Job(jobs.SendMerchantDigest{Tier: "standard"}).
		Name("standard-digest").
		DailyAt("03:00").
		OnOneRunner()

	// ৪. ৪৮ ঘণ্টার পুরনো failed_jobs পরিষ্কার
	s.Command("queue:flush --hours=48").Daily().OnOneRunner()
}

func PruneExpiredTrackingTokens(ctx context.Context) error {
	_, err := db.Table("tracking_tokens").
		WhereLt("expires_at", time.Now().UTC()).
		Delete(ctx)
	return err
}
```

> [!NOTE]
> ডিফল্টভাবে `schedule:run` একই মিনিটে ডিউ থাকা সব টাস্ক **একসাথে (concurrently)** চালায়। এখানে `cod:reconcile`-এ `.Blocking()` দেওয়ার ফলে এর পরের `cod:send-statements` টাস্কটি রিকনসিলিয়েশন শেষ হওয়ার আগ পর্যন্ত অপেক্ষা করবে।

### ২. লোকাল ডেভেলপমেন্ট ও প্রোডাকশন Cron

লোকালে টেস্ট করতে:

```bash
# সব শিডিউল করা টাস্ক ও পরবর্তী UTC রান টাইম দেখা
laravel schedule:list -v

# লোকালে প্রতি মিনিটে অটো রান করা
laravel schedule:work
```

প্রোডাকশন VPS সার্ভারে শুধু একটাই cron এন্ট্রি:

```cron
* * * * * cd /var/www/deshcourier && ./app schedule:run >> /dev/null 2>&1
```

আর সাব-মিনিট টাস্ক থাকলে প্রতি ডিপ্লয়ের পর পুরনো প্রসেস থামাতে চালাও:

```bash
./app schedule:interrupt
```

### ৩. শিডিউল করা ফাংশন টেস্ট করা

শিডিউলার কখন চালাবে সেটা ফ্রেমওয়ার্কের কাজ; তোমার টেস্ট সরাসরি ফাংশন বা কমান্ডের লজিক ভেরিফাই করবে। তাই ইনলাইন ক্লোজার না লিখে `PruneExpiredTrackingTokens`-এর মতো নামকৃত ফাংশন লেখো:

```go
package feature_test

import (
	"testing"
	"time"

	"go.laravel.com/db"

	"app/commands"
	"app/tests"
)

func TestPruningExpiredTrackingTokensRemovesOldRows(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()

	_, err := db.Table("tracking_tokens").Insert(ctx, db.Values{
		"token":      "expired-123",
		"expires_at": time.Now().UTC().Add(-2 * time.Hour),
	})
	if err != nil {
		t.Fatal(err)
	}

	if err := commands.PruneExpiredTrackingTokens(ctx); err != nil {
		t.Fatal(err)
	}

	count, _ := db.Table("tracking_tokens").Count(ctx)
	if count != 0 {
		t.Fatalf("expected 0 tokens, got %d", count)
	}
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

1. **`memory` ক্যাশে `WithoutOverlapping` কাজ করে না!** প্রতিটি `./app schedule:run` আলাদা OS প্রসেস, তাই `memory` ক্যাশের লক পরের মিনিটের প্রসেস দেখতে পায় না। `laravel schedule:list` চালালেই এই ওয়ার্নিং ধরা পড়বে; সবসময় `database` বা `redis` ক্যাশ দাও।
2. **v0.7.0-এ Unattended Prompt ডিফল্ট ভ্যালিডেশন:** তোমার শিডিউল করা কোনো কমান্ডে যদি `console` প্রম্পট থাকে এবং তার ডিফল্ট ভ্যালু `console.Required` বা `console.Validate` পাস না করে, তাহলে `v0.7.0`-এ আন-অ্যাটেন্ডেড রান ফেল করবে! ডিপ্লয়ের আগে সব শিডিউল করা কমান্ড একবার `./app your:command --no-interaction` দিয়ে টেস্ট করো।
3. **একই জব টাইপ দুবার শিডিউল করা:** `Name("...")` না দিলে `OnOneRunner` দুটোকে একই টাস্ক ধরে শুধু একটা চালাবে।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ:** **DeshCourier**-এর জন্য প্রতি শুক্রবার বিকেল ৫টায় (ঢাকা সময়, অর্থাৎ `11:00` UTC) `hub:weekly-kpi` কমান্ডটি `OnOneRunner()` ও `WithoutOverlapping()` সহ শিডিউল করো এবং `OnSuccess` হুকে `result.Duration` লগ করো।

> **হিন্ট:** `s.Command("hub:weekly-kpi").Fridays().At("11:00").OnOneRunner().WithoutOverlapping().OnSuccess(...)` ব্যবহার করো।

## পরবর্তী ধাপ

এবার পার্সেলের ডেলিভারি প্রুফ ছবি (POD), প্রাইভেট KYC ডকুমেন্ট আর S3/R2 ফাইল স্টোরেজ শেখো: [File Storage and Uploads in Laravel Go](/tracks/laravel-go/file-storage-and-uploads-in-laravel-go)।
