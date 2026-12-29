---
id: "queues-and-jobs-in-laravel-go"
slug: "queues-and-jobs-in-laravel-go"
locale: "en"
translation_key: "queues-and-jobs-in-laravel-go"
title_bn: "Laravel Go-তে Queues ও Jobs: রিট্রাই, চেইন, ইউনিক লক ও ওয়ার্কার"
title_en: "Queues and Jobs in Laravel Go: Retries, Chains, Unique Locks and Workers"
summary_bn: "Laravel Go (v0.7.0)-এ স্ট্রাক্ট-ভিত্তিক ব্যাকগ্রাউন্ড জব, ট্রানজ্যাকশন-সেফ ডিসপ্যাচ, Backoff ও রিট্রাই, v0.7.0 Chain Catch মেথড, Unique Job লক, Redis/Database ওয়ার্কার এবং queuetest দিয়ে টেস্টিং শেখো।"
summary_en: "Learn about struct-based background jobs in Laravel Go (v0.7.0), transaction-safe dispatching, backoff and retries, the v0.7.0 Chain Catch method, unique job locks, Redis/Database workers, and testing with queuetest."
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

# Queues and Jobs in Laravel Go: Retries, Chains, Unique Locks and Workers

Imagine a real-world courier platform. In **DeshCourier**, when a merchant books a new parcel, performing tasks like calling merchant webhooks, generating COD invoice PDFs, and sending SMS notifications within the same HTTP request would add 3-4 seconds of latency. Plus, if the third-party SMS gateway is down, the entire booking process would fail.

The Laravel Go **Queue system** solves this. By offloading heavy, time-consuming tasks into typed Go structs and pushing them to a queue, your HTTP requests finish in milliseconds, while background workers process the tasks independently.

## What You Will Learn

- Creating typed jobs using `laravel make:job` and registering them in `jobs.All`.
- Using `queue.Dispatch`, `queue.OnQueue`, `queue.Delay`, and dispatching automatically after a `db.Transaction` commit.
- Configuring `JobOptions()` for `Tries`, `Backoff`, `Timeout`, and `Unique: true` (including the v0.6.0 empty `JobID` behavior).
- Building pipelines with `queue.NewChain(...).Catch(...)` and the mandatory v0.7.0 `Catch(ctx, err)` method.
- Using `database`, `redis` (`BlockFor`), `sqs`, and `cloud` drivers, managing `queue:work` / `queue:failed` / `queue:retry`, and testing with `queuetest.New`.

## Quick Comparison (Laravel PHP vs. Laravel Go)

| Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- |
| `php artisan make:job GenerateCodInvoice` | `laravel make:job GenerateCodInvoice` (auto-added to `jobs.All`) |
| `class ... implements ShouldQueue` | Standard Go struct + `Handle(ctx context.Context) error` |
| `GenerateCodInvoice::dispatch($id)` | `queue.Dispatch(r, jobs.GenerateCodInvoice{ParcelID: id})` |
| `$tries = 3; $backoff = [10, 60];` | `JobOptions() queue.Options{Tries: 3, Backoff: []time.Duration{...}}` |
| `Bus::chain([...])->catch(...)` | `queue.NewChain(...).Catch(cb).Dispatch(r)` |
| `implements ShouldBeUnique` | `queue.Options{Unique: true}` + optional `UniqueID() string` |
| `php artisan queue:work --queue=high,default` | `laravel queue:work --queue=high,default` (or `./app queue:work`) |
| `Queue::fake()` | `queued := queuetest.New(client)` + `queued.AssertPushed[T]()` |

Compare a job class to a Go job struct:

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

## Queue Lifecycle (Mermaid Diagram)

```mermaid
flowchart LR
    A[HTTP Request: Parcel Booked] --> B[db.Transaction Commit]
    B -->|Pushed after commit| C[(Queue Driver: DB / Redis / Cloud)]
    C --> D[Worker: ./app queue:work]
    D --> E{Handle err == nil?}
    E -->|Yes| F[Job Complete / Lock Released]
    E -->|No and Tries remain| G[Backoff Delay and Retry]
    G --> D
    E -->|Tries exhausted| H[Chain Catch Callback + failed_jobs]
```

## When to Use (and When Not To)

| Scenario | Laravel PHP (+ Horizon) | Laravel Go (`v0.7.0`) | Laravel Rust (`v0.7.0`) |
| --- | --- | --- | --- |
| Heavy webhooks / SMS fan-out | Good, but higher memory per PHP worker | **Best balance**: lightweight binary, fast concurrent workers | Best for ultra-low memory or CPU-bound tasks |
| PHP ecosystem (Horizon dashboard) | Ready-made UI and huge community | CLI-based (`queue:failed`, `queue:retry`) or Laravel Cloud UI | CLI-based or Laravel Cloud UI |
| Tiny fire-and-forget tasks | `defer(fn () => ...)` | No queue needed: use `r.Background(ctx)` | Background task or queue |

> [!TIP]
> For tasks where losing data on a server restart isn't critical (like updating minor analytics counters), you don't need a full Queue. Use `r.Background(func(ctx context.Context) error { ... })` instead. However, for critical tasks (payments, COD invoices, merchant webhooks), always use **Queue**.

## Step-by-Step Implementation

### 1. Creating Jobs and Registering in `jobs.All`

Run the CLI command to create a new job:

```bash
laravel make:job GenerateCodInvoice
```

This creates `jobs/generate_cod_invoice.go` and automatically adds it to the `jobs.All` slice in `jobs/jobs.go`. If you write a job manually, ensure you add it to `jobs.All`, otherwise the worker won't recognize the job type:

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

### 2. Dispatching, Custom Queues, and Transaction Safety

Calling `queue.Dispatch` from a handler pushes the job to the default connection (`QUEUE_CONNECTION`, defaults to `database`). To use a custom queue or add a delay, chain `queue.OnQueue` and `queue.Delay`:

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
> When you call `queue.Dispatch` inside a `db.Transaction`, the job is only pushed to the queue after the outer transaction commits. If an error occurs and the transaction rolls back, the job is automatically discarded, ensuring workers never try to process a non-existent parcel ID!

### 3. Job Chains and the v0.7.0 Mandatory `Catch` Method

Suppose in **DeshCourier**, a COD settlement triggers a sequence: first generate the invoice (`GenerateCodInvoice`), then send a webhook to the merchant (`DispatchMerchantWebhook`). If any step fails permanently, the `NotifySettlementFailed` callback runs:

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

// In v0.7.0, this method is mandatory for Chain Catch callbacks!
func (c NotifySettlementFailed) Catch(ctx context.Context, err error) error {
	slog.ErrorContext(ctx, "COD settlement chain failed", "parcel_id", c.ParcelID, "error", err)

	_, updateErr := db.Table("parcels").
		WhereEq("id", c.ParcelID).
		Update(ctx, db.Values{"settlement_status": "failed"})
	return updateErr
}
```

Now, dispatch the chain from your handler:

```go
_, err := queue.NewChain(
	jobs.GenerateCodInvoice{ParcelID: parcel.ID},
	jobs.DispatchMerchantWebhook{ParcelID: parcel.ID},
).
	Catch(jobs.NotifySettlementFailed{ParcelID: parcel.ID}).
	Dispatch(r)
```

### 4. Unique Jobs and v0.6.0 Empty `JobID` Check

To prevent duplicate hub manifest sync jobs from running simultaneously, use `Unique: true` and `UniqueID()`:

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
> **v0.6.0+ behavior:** If a unique job is already in the queue or running, a new `queue.Dispatch` returns an empty `queue.JobID` (`""`). If you save the job ID to your database, always check `if jobID != ""` first! Also, unique locks reside in the cache, so in production, all workers must use the same shared cache (`database` or `redis`).

### 5. Redis Blocking, Workers, and Failed Jobs Management

For the Redis driver (`QUEUE_CONNECTION=redis`), set `BlockFor` in `bootstrap/app.go` to avoid polling sleep and pick up jobs instantly:

```go
redisQueue := cfg.Queue.Connections["redis"]
redisQueue.BlockFor = 5 * time.Second
cfg.Queue.Connections["redis"] = redisQueue
```

Commands for running workers and managing failed jobs:

```bash
# Run workers based on priority
laravel queue:work --queue=high,billing,default

# View and retry failed jobs
laravel queue:failed
laravel queue:retry all
laravel queue:flush --hours=48

# Graceful restart after deployment
./app queue:restart
```

### 6. Feature Testing with `queuetest`

In tests, all jobs run immediately via the `sync` connection by default. To verify dispatching, use `queuetest.New(client)` to fake the queue:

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

## Production Gotchas and Debugging

1. **Default `Tries` is `1`:** Just like in PHP, if you don't specify `Tries` in `JobOptions()`, the job will move to `failed_jobs` on the first error. Always set `Tries` and `Backoff` for jobs involving network calls.
2. **v0.6.0 optional method signature errors block app startup:** If you register a value (`GenerateCodInvoice{}`) in `jobs.All` but define `func (j *GenerateCodInvoice) JobOptions()` with a pointer receiver, `v0.6.0+` will stop the app with a clear error. Always use value receivers.
3. **v0.7.0 Chain `Catch` errors:** If the struct passed to `queue.NewChain(...).Catch(x)` lacks the `Catch(ctx context.Context, err error) error` method, or isn't registered in `jobs.All`, `Dispatch` will return an error and no jobs will be queued.
4. **Go circular imports:** If the `jobs` package imports `store`, then `store` cannot import `jobs`. If this happens, move the job directly into the `store` package and register it in `bootstrap/app.go`.

## Try It Yourself

**Mini Challenge:** Create a `SendDeliverySms` job for **DeshCourier** with `Tries: 4`, `Backoff: []time.Duration{5 * time.Second, 30 * time.Second, 2 * time.Minute}`, and the queue set to `notifications`. Then, write a feature test using `queuetest.New(client)` to verify that marking a parcel as delivered pushes the job exactly once.

> **Hint:** Create `jobs/send_delivery_sms.go`, add `SendDeliverySms{}` to `jobs.All`, and call `queued.AssertPushedTimes[jobs.SendDeliverySms](1)` in your test.

## Next Steps

After mastering jobs and background workers, learn how to decouple side effects using domain events and listeners: [Events and Listeners in Laravel Go](/tracks/laravel-go/events-and-listeners-in-laravel-go).
