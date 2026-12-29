---
id: "queues-and-jobs-in-laravel-go"
slug: "queues-and-jobs-in-laravel-go"
locale: "bn"
translation_key: "queues-and-jobs-in-laravel-go"
title_bn: "Laravel Go-তে Queues ও Jobs: রিট্রাই, চেইন, ইউনিক লক ও ওয়ার্কার"
title_en: "Queues and Jobs in Laravel Go: Retries, Chains, Unique Locks and Workers"
summary_bn: "Laravel Go (v0.7.0)-এ স্ট্রাক্ট-ভিত্তিক ব্যাকগ্রাউন্ড জব, ট্রানজ্যাকশন-সেফ ডিসপ্যাচ, Backoff ও রিট্রাই, v0.7.0 Chain Catch মেথড, Unique Job লক, Redis/Database ওয়ার্কার এবং queuetest দিয়ে টেস্টিং শেখো।"
content_type: "guide"
track: "laravel-go"
category: "queues"
tags: ["queues", "jobs", "workers", "redis", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 12
prerequisites: ["getting-started-with-laravel-go", "models-and-relationships-in-laravel-go"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Queues"
    url: "https://laravel.com/go/docs/queues"
    kind: "official-docs"
  - label: "Laravel Go Framework Source Docs - queues.md"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/queues.md"
    kind: "official-docs"
  - label: "Laravel Go Official Upgrade Guide (v0.6.0 & v0.7.0)"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Laravel Go-তে Queues ও Jobs: রিট্রাই, চেইন, ইউনিক লক ও ওয়ার্কার

একটা বাস্তব কুরিয়ার প্ল্যাটফর্মের কথা ভাবো। **DeshCourier**-এ যখন কোনো মার্চেন্ট নতুন পার্সেল বুক করে, তখন সেই HTTP রিকোয়েস্টের ভেতরেই মার্চেন্টের ওয়েবহুক কল করা, COD ইনভয়েস PDF বানানো আর SMS পাঠানো শুরু করলে রেসপন্স আসতে ৩-৪ সেকেন্ড লেগে যাবে। আর থার্ড-পার্টি SMS গেটওয়ে ডাউন থাকলে পুরো বুকিংই ফেল করবে!

Laravel Go-এর **Queue সিস্টেম** ঠিক এই কাজটাই সমাধান করে। ভারী ও সময়সাপেক্ষ কাজগুলোকে টাইপড Go struct হিসেবে কিউতে পাঠিয়ে দিয়ে HTTP রিকোয়েস্ট কয়েক মিলিসেকেন্ডেই শেষ করা যায়, আর ব্যাকগ্রাউন্ড ওয়ার্কার আলাদা করে সেগুলো প্রসেস করে।

## কী শিখবে

- `laravel make:job` দিয়ে টাইপড জব তৈরি করা এবং `jobs.All`-এ রেজিস্টার করার নিয়ম।
- `queue.Dispatch`, `queue.OnQueue`, `queue.Delay` এবং `db.Transaction`-এর ভেতর অটোমেটিক commit-এর পর ডিসপ্যাচ।
- `JobOptions()` দিয়ে `Tries`, `Backoff`, `Timeout`, এবং `Unique: true` (v0.6.0-এর empty `JobID` আচরণসহ)।
- `queue.NewChain(...).Catch(...)` পাইপলাইন ও `v0.7.0`-এর বাধ্যতামূলক `Catch(ctx, err)` মেথড।
- `database`, `redis` (`BlockFor`), `sqs`, `cloud` ড্রাইভার, `queue:work` / `queue:failed` / `queue:retry` এবং `queuetest.New` দিয়ে টেস্টিং।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- |
| `php artisan make:job GenerateCodInvoice` | `laravel make:job GenerateCodInvoice` (`jobs.All`-এ অটো অ্যাড হয়) |
| `class ... implements ShouldQueue` | সাধারণ Go struct + `Handle(ctx context.Context) error` |
| `GenerateCodInvoice::dispatch($id)` | `queue.Dispatch(r, jobs.GenerateCodInvoice{ParcelID: id})` |
| `$tries = 3; $backoff = [10, 60];` | `JobOptions() queue.Options{Tries: 3, Backoff: []time.Duration{...}}` |
| `Bus::chain([...])->catch(...)` | `queue.NewChain(...).Catch(cb).Dispatch(r)` |
| `implements ShouldBeUnique` | `queue.Options{Unique: true}` + অপশনাল `UniqueID() string` |
| `php artisan queue:work --queue=high,default` | `laravel queue:work --queue=high,default` (বা `./app queue:work`) |
| `Queue::fake()` | `queued := queuetest.New(client)` + `queued.AssertPushed[T]()` |

পাশাপাশি একটি জব ক্লাস বনাম Go জব স্ট্রাক্ট দেখো:

```php
// Laravel PHP: app/Jobs/GenerateCodInvoice.php
class GenerateCodInvoice implements ShouldQueue
{
    use Queueable;
    public int $tries = 3;
    public array $backoff = [10, 60];

    public function __construct(public int $parcelId) {}

    public function handle(): void
    {
        $parcel = Parcel::findOrFail($this->parcelId);
        // Generate COD PDF invoice...
    }
}
```

```go
// Laravel Go (v0.7.0): jobs/generate_cod_invoice.go
package jobs

import (
	"context"
	"time"

	"go.laravel.com/model"
	"go.laravel.com/queue"

	"app/models"
	"app/store"
)

type GenerateCodInvoice struct {
	ParcelID int64
}

func (GenerateCodInvoice) JobOptions() queue.Options {
	return queue.Options{
		Queue:   "billing",
		Tries:   3,
		Backoff: []time.Duration{10 * time.Second, time.Minute},
		Timeout: 2 * time.Minute,
	}
}

func (j GenerateCodInvoice) Handle(ctx context.Context) error {
	parcel, err := model.Find[models.Parcel](ctx, j.ParcelID)
	if err != nil {
		return err
	}

	return store.BuildCodInvoice(ctx, parcel)
}
```

## কিউ লাইফসাইকেল (Mermaid ডায়াগ্রাম)

```mermaid
flowchart LR
    A[HTTP Request: Parcel Booked] --> B[db.Transaction Commit]
    B -->|Commit হলেই পুশ হয়| C[(Queue Driver: DB / Redis / Cloud)]
    C --> D[Worker: ./app queue:work]
    D --> E{Handle err == nil?}
    E -->|হ্যাঁ| F[Job Complete / Lock Released]
    E -->|না এবং Tries বাকি| G[Backoff Delay ও Retry]
    G --> D
    E -->|Tries শেষ| H[Chain Catch Callback + failed_jobs]
```

## কখন ব্যবহার করবে, কখন করবে না

| ক্ষেত্র | Laravel PHP (+ Horizon) | Laravel Go (`v0.7.0`) | Laravel Rust (`v0.7.0`) |
| --- | --- | --- | --- |
| ভারী ওয়েবহুক / SMS ফ্যান-আউট | ভালো, তবে PHP worker-প্রতি মেমরি বেশি | **সেরা ব্যালেন্স**: হালকা বাইনারি, দ্রুত কনকারেন্ট ওয়ার্কার | অতি-কম মেমরি ও CPU-bound কাজে সেরা |
| PHP ইকোসিস্টেম (Horizon ড্যাশবোর্ড) | রেডিমেড UI ও বিশাল কমিউনিটি | CLI-ভিত্তিক (`queue:failed`, `queue:retry`) বা Laravel Cloud UI | CLI-ভিত্তিক বা Laravel Cloud UI |
| অতি ছোট ফায়ার-অ্যান্ড-ফরগেট কাজ | `defer(fn () => ...)` | কিউ লাগবে না: `r.Background(ctx)` ব্যবহার করো | ব্যাকগ্রাউন্ড টাস্ক বা কিউ |

> [!TIP]
> যে কাজটা সার্ভার রিস্টার্ট হলে হারালেও বড় ক্ষতি নেই (যেমন হালকা অ্যানালিটিক্স কাউন্টার আপডেট), তার জন্য পুরো Queue না বসিয়ে `r.Background(func(ctx context.Context) error { ... })` ব্যবহার করতে পারো। আর যেটা কোনোভাবেই মিস করা যাবে না (পেমেন্ট, COD ইনভয়েস, মার্চেন্ট ওয়েবহুক), সেটার জন্য অবশ্যই **Queue** ব্যবহার করো।

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. জব তৈরি ও `jobs.All`-এ রেজিস্ট্রেশন

নতুন জব বানাতে CLI চালাও:

```bash
laravel make:job GenerateCodInvoice
```

এটা `jobs/generate_cod_invoice.go` তৈরি করে এবং `jobs/jobs.go`-এর `jobs.All` স্লাইসে অটোমেটিক যুক্ত করে। হাতে জব লিখলে অবশ্যই `jobs.All`-এ যোগ করবে, না হলে ওয়ার্কার জবটির টাইপ চিনতে পারবে না:

```go
// jobs/jobs.go
package jobs

var All = []any{
	GenerateCodInvoice{},
	DispatchMerchantWebhook{},
	SyncHubManifest{},
	NotifySettlementFailed{},
}
```

### ২. ডিসপ্যাচ, কাস্টম কিউ ও ট্রানজ্যাকশন সেফটি

হ্যান্ডলার থেকে `queue.Dispatch` কল করলে ডিফল্ট কানেকশনে (`QUEUE_CONNECTION`, ডিফল্ট `database`) জব পুশ হয়। কাস্টম কিউ বা ডিলে দিতে চাইলে `queue.OnQueue` ও `queue.Delay` চেইন করো:

```go
// handlers/parcels/parcels.go
err := db.Transaction(r, func(ctx context.Context) error {
	if err := model.Create(ctx, &parcel); err != nil {
		return err
	}

	_, err := queue.OnQueue("high").
		Delay(15 * time.Second).
		Dispatch(ctx, jobs.DispatchMerchantWebhook{ParcelID: parcel.ID})
	return err
})
```

> [!NOTE]
> `db.Transaction`-এর ভেতরে `queue.Dispatch` কল করলে বাইরের ট্রানজ্যাকশন commit হওয়ার আগ পর্যন্ত জব কিউতে যায় না। কোনো এরর হয়ে রোলব্যাক হলে জবটি স্বয়ংক্রিয়ভাবে বাতিল হয়ে যায়, ফলে ওয়ার্কার কখনো অস্তিত্বহীন পার্সেল ID পড়ে ফেল করবে না!

### ৩. Job Chain এবং `v0.7.0`-এর বাধ্যতামূলক `Catch` মেথড

ধরো **DeshCourier**-এ একটি COD সেটেলমেন্ট শেষে ধাপে ধাপে দুটি জব চলবে: প্রথমে ইনভয়েস তৈরি (`GenerateCodInvoice`), তারপর মার্চেন্টকে ওয়েবহুক পাঠানো (`DispatchMerchantWebhook`)। কোনো ধাপ স্থায়ীভাবে ফেল করলে `NotifySettlementFailed` কলব্যাক চলবে:

```go
// jobs/notify_settlement_failed.go
package jobs

import (
	"context"
	"log/slog"

	"go.laravel.com/db"
)

type NotifySettlementFailed struct {
	ParcelID int64
}

// v0.7.0-এ Chain Catch কলব্যাকের এই মেথডটি থাকা বাধ্যতামূলক!
func (c NotifySettlementFailed) Catch(ctx context.Context, err error) error {
	slog.ErrorContext(ctx, "COD settlement chain failed", "parcel_id", c.ParcelID, "error", err)

	_, updateErr := db.Table("parcels").
		WhereEq("id", c.ParcelID).
		Update(ctx, db.Values{"settlement_status": "failed"})
	return updateErr
}
```

এবার হ্যান্ডলার থেকে চেইনটি ডিসপ্যাচ করো:

```go
_, err := queue.NewChain(
	jobs.GenerateCodInvoice{ParcelID: parcel.ID},
	jobs.DispatchMerchantWebhook{ParcelID: parcel.ID},
).
	Catch(jobs.NotifySettlementFailed{ParcelID: parcel.ID}).
	Dispatch(r)
```

### ৪. Unique Jobs ও `v0.6.0`-এর খালি `JobID` চেক

একই ঢাকার হাবের ম্যানিফেস্ট সিঙ্ক জব যেন একসাথে দুবার না চলে, সেজন্য `Unique: true` ও `UniqueID()` দাও:

```go
// jobs/sync_hub_manifest.go
package jobs

import (
	"context"
	"strconv"
	"time"

	"go.laravel.com/queue"
)

type SyncHubManifest struct {
	HubID int64
}

func (SyncHubManifest) JobOptions() queue.Options {
	return queue.Options{
		Unique:    true,
		UniqueFor: 10 * time.Minute,
	}
}

func (j SyncHubManifest) UniqueID() string {
	return "hub-manifest-" + strconv.FormatInt(j.HubID, 10)
}

func (j SyncHubManifest) Handle(ctx context.Context) error {
	// Sync hub manifest rows...
	return nil
}
```

> [!WARNING]
> **v0.6.0+ আচরণ:** ইউনিক জব আগে থেকেই কিউতে বা রানিং অবস্থায় থাকলে নতুন `queue.Dispatch` খালি `queue.JobID` (`""`) রিটার্ন করে। তুমি যদি জব ID ডেটাবেসে সেভ করো, অবশ্যই আগে `if jobID != ""` চেক করে নেবে! আর ইউনিক লক ক্যাশে থাকে, তাই প্রোডাকশনে সব ওয়ার্কারকে একই শেয়ার্ড ক্যাশ (`database` বা `redis`) ব্যবহার করতে হবে।

### ৫. Redis Blocking, ওয়ার্কার ও Failed Jobs পরিচালনা

Redis ড্রাইভারে (`QUEUE_CONNECTION=redis`) পোলিং স্লিপ বাদ দিয়ে তাৎক্ষণিক জব ধরতে `bootstrap/app.go`-এ `BlockFor` সেট করো:

```go
redisQueue := cfg.Queue.Connections["redis"]
redisQueue.BlockFor = 5 * time.Second
cfg.Queue.Connections["redis"] = redisQueue
```

ওয়ার্কার চালানো ও ফেল করা জব ম্যানেজ করার কমান্ডগুলো:

```bash
# প্রায়োরিটি অনুযায়ী ওয়ার্কার চালানো
laravel queue:work --queue=high,billing,default

# ফেল করা জব দেখা ও রিট্রাই করা
laravel queue:failed
laravel queue:retry all
laravel queue:flush --hours=48

# ডিপ্লয়ের পর গ্রেসফুল রিস্টার্ট
./app queue:restart
```

### ৬. `queuetest` দিয়ে ফিচার টেস্ট

টেস্টে বাই ডিফল্ট সব জব `sync` কানেকশনে সাথে সাথে রান হয়। ডিসপ্যাচ ভেরিফাই করতে `queuetest.New(client)` দিয়ে ফেক করো:

```go
package feature_test

import (
	"testing"

	"go.laravel.com/queuetest"

	"app/jobs"
	"app/tests"
)

func TestBookingParcelQueuesInvoiceJob(t *testing.T) {
	client := tests.New(t)
	queued := queuetest.New(client)

	client.PostJSON("/api/v1/parcels", map[string]any{
		"recipient_phone": "01711000000",
		"cod_amount":      1500,
	}).AssertCreated()

	queued.AssertPushed[jobs.GenerateCodInvoice]()
	queued.AssertPushedTimes[jobs.GenerateCodInvoice](1)
	queued.AssertPushed(func(j queuetest.Job[jobs.GenerateCodInvoice]) bool {
		return j.Job.ParcelID > 0
	})
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

1. **ডিফল্ট `Tries` হলো `1`:** PHP-র মতোই, `JobOptions()`-এ `Tries` না দিলে জব প্রথম এররেই `failed_jobs`-এ চলে যাবে। নেটওয়ার্ক কল করা জবে সবসময় `Tries` ও `Backoff` দাও।
2. **v0.6.0-এ ভুল সিগনেচারের অপশনাল মেথড অ্যাপ স্টার্ট আটকে দেয়:** যদি `jobs.All`-এ ভ্যালু (`GenerateCodInvoice{}`) রেজিস্টার করো কিন্তু `func (j *GenerateCodInvoice) JobOptions()` পয়েন্টার রিসিভার দাও, তাহলে `v0.6.0+` স্টার্টআপে পরিষ্কার এরর দেখিয়ে অ্যাপ থামিয়ে দেয়। সবসময় ভ্যালু রিসিভার ব্যবহার করো।
3. **v0.7.0 Chain `Catch` এরর:** `queue.NewChain(...).Catch(x)`-এ পাঠানো স্ট্রাক্টে `Catch(ctx context.Context, err error) error` মেথড না থাকলে বা `jobs.All`-এ রেজিস্টার না থাকলে `Dispatch` এরর রিটার্ন করবে এবং একটিও জব কিউ হবে না।
4. **Go-এর সার্কুলার ইমপোর্ট:** `jobs` প্যাকেজ যদি `store` ইমপোর্ট করে, তবে `store` আবার `jobs` ইমপোর্ট করতে পারবে না। এমন হলে জবটিকে সরাসরি `store` প্যাকেজেই রাখো এবং `bootstrap/app.go`-এ রেজিস্টার করো।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ:** **DeshCourier**-এর জন্য একটি `SendDeliverySms` জব বানাও যার `Tries: 4`, `Backoff: []time.Duration{5 * time.Second, 30 * time.Second, 2 * time.Minute}`, এবং কিউ হবে `notifications`। তারপর একটি ফিচার টেস্ট লেখো যেটা `queuetest.New(client)` দিয়ে যাচাই করবে পার্সেল ডেলিভারি মার্ক করলে জবটি ঠিক ১ বার পুশ হয়।

> **হিন্ট:** `jobs/send_delivery_sms.go` তৈরি করে `jobs.All`-এ `SendDeliverySms{}` যোগ করো এবং টেস্টে `queued.AssertPushedTimes[jobs.SendDeliverySms](1)` কল করো।

## পরবর্তী ধাপ

জব আর ব্যাকগ্রাউন্ড ওয়ার্কারের পর এবার শিখো কীভাবে ডোমেইন ইভেন্ট ও লিসেনার দিয়ে সাইড-ইফেক্ট ডিকাপল করবে: [Events and Listeners in Laravel Go](/tracks/laravel-go/events-and-listeners-in-laravel-go)।
