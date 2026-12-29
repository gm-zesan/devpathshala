---
id: "task-scheduling-in-laravel-go"
slug: "task-scheduling-in-laravel-go"
locale: "en"
translation_key: "task-scheduling-in-laravel-go"
title_bn: "Laravel Go-তে Task Scheduling: UTC, কনকারেন্সি, OnOneRunner ও No-Overlap"
title_en: "Task Scheduling in Laravel Go: UTC, Concurrency, OnOneRunner and No-Overlap"
summary_bn: "Laravel Go (v0.7.0)-এ commands/schedule.go, বাংলাদেশ সময় (UTC+6) থেকে UTC কনভার্সন, কনকারেন্ট ও Blocking টাস্ক, WithoutOverlapping + OnOneRunner শেয়ার্ড ক্যাশ লক, হুক, v0.7.0 --no-interaction চেক এবং টেস্টিং শেখো।"
summary_en: "Learn how to use commands/schedule.go in Laravel Go (v0.7.0), handle UTC conversion from Bangladesh time (UTC+6), manage concurrent and blocking tasks, implement shared cache locks with WithoutOverlapping and OnOneRunner, use hooks, handle v0.7.0 --no-interaction checks, and write tests."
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

# Task Scheduling in Laravel Go: UTC, Concurrency, OnOneRunner and No-Overlap

Production applications often require repetitive background tasks. For example, at **DeshCourier**, you might need to calculate merchant COD settlements every night at 11:00 PM, prune expired tracking tokens hourly, or clean up `failed_jobs` older than 48 hours. Managing individual cron entries on a server for every single task is a maintenance nightmare.

In Laravel Go, your entire schedule is version-controlled within the `commands/schedule.go` file, and you only need to set up **one** cron entry on your server (or simply toggle a setting if you are using Laravel Cloud).

## What You Will Learn

- Scheduling tasks using `s.Call`, `s.Command`, and `s.Job` in `commands/schedule.go`.
- Why all schedules run in **UTC** and how to convert from Bangladesh Standard Time (BST / UTC+6).
- Default concurrent execution versus using `Blocking()` to maintain task order.
- Handling multi-server environments with `s.UseCache(cache.Use("database"))`, `WithoutOverlapping()`, and `OnOneRunner()`.
- Using `Before`, `OnSuccess`, and `OnFailure` hooks, handling `v0.7.0` `--no-interaction` prompt validation, and testing named functions.

## Quick Comparison (Laravel PHP vs. Laravel Go)

| Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- |
| `routes/console.php` (`Schedule::...`) | `commands/schedule.go` (`func Schedule(ctx, s *schedule.Schedule)`) |
| `Schedule::call(fn () => ...)->daily()` | `s.Call("name", NamedFunc).Daily()` |
| `Schedule::command('cod:reconcile')->hourly()` | `s.Command("cod:reconcile").Hourly()` |
| `Schedule::job(new SendDigest)->daily()` | `s.Job(jobs.SendDigest{}).Name("digest").Daily()` |
| `->withoutOverlapping()` | `.WithoutOverlapping()` / `.WithoutOverlappingFor(30 * time.Minute)` |
| `->onOneServer()` | `.OnOneRunner()` |
| `php artisan schedule:work` | `laravel schedule:work` (local) / `./app schedule:run` (server) |

Compare the schedule definitions below:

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

### Bangladesh Time (UTC+6) to UTC Conversion Cheat Sheet

The Laravel Go scheduler always uses **UTC** to ensure tasks run consistently regardless of server timezones or daylight saving changes. To schedule based on Dhaka time, subtract 6 hours:

| Dhaka Time (BST, UTC+6) | Write in Laravel Go Schedule (UTC) |
| --- | --- |
| 9:00 AM (Office Start) | `.DailyAt("03:00")` |
| 2:00 PM (Hub Dispatch Check) | `.DailyAt("08:00")` |
| 11:00 PM (COD Settlement) | `.DailyAt("17:00")` |
| 12:00 AM (Nightly Cleanup) | `.DailyAt("18:00")` |

## Multi-Server Scheduler Lock Architecture (Mermaid)

```mermaid
flowchart TD
    S1[Server 1: ./app schedule:run] --> L[(Shared Cache: Database / Redis)]
    S2[Server 2: ./app schedule:run] --> L
    L -->|Lock Acquired| R1[Server 1 runs cod:reconcile]
    L -->|Lock Exists| R2[Server 2 skips task safely]
    R1 -->|Finish / Error| H[OnSuccess / OnFailure Hooks]
    H --> U[Release WithoutOverlapping Lock]
```

## When to Use Which Method

| Task Type | Best Approach | Why |
| --- | --- | --- |
| Small cleanup (1-5 seconds) | `s.Call("prune-...", NamedFunc)` | No separate command file needed, easy to unit test |
| Large reports / Reusable tools | `s.Command("cod:reconcile")` | Can be triggered manually via CLI |
| Heavy tasks requiring retry/backoff | `s.Job(jobs.SyncLedger{})` | Scheduler pushes to queue and exits; worker handles retries |

## Step-by-Step Implementation

### 1. Scheduling and Shared Cache Locks in `commands/schedule.go`

The `bootstrap/app.go` file passes `commands.Schedule` to the application. To enable multi-server locking, configure a shared store (like `database` or `redis`) using `s.UseCache`:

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
	// Keep all locks (OnOneRunner and WithoutOverlapping) in the shared DB cache
	s.UseCache(cache.Use("database"))

	// 1. Named function (12:00 AM Dhaka = 18:00 UTC)
	s.Call("prune-expired-tracking-tokens", PruneExpiredTrackingTokens).
		DailyAt("18:00").
		OnOneRunner()

	// 2. Order-dependent tasks: Reconcile COD first, then send statements
	s.Command("cod:reconcile").
		DailyAt("17:00"). // 11:00 PM Dhaka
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

	// 3. If scheduling the same job type multiple times, use a unique Name()!
	s.Job(jobs.SendMerchantDigest{Tier: "enterprise"}).
		Name("enterprise-digest").
		DailyAt("03:00").
		OnOneRunner()

	s.Job(jobs.SendMerchantDigest{Tier: "standard"}).
		Name("standard-digest").
		DailyAt("03:00").
		OnOneRunner()

	// 4. Flush failed_jobs older than 48 hours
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
> By default, `schedule:run` executes all tasks due in the same minute **concurrently**. By adding `.Blocking()` to `cod:reconcile`, the subsequent `cod:send-statements` task will wait until the reconciliation process finishes.

### 2. Local Development and Production Cron

To test locally:

```bash
# View all scheduled tasks and their next UTC run time
laravel schedule:list -v

# Run automatically every minute locally
laravel schedule:work
```

On your production VPS, use a single cron entry:

```cron
* * * * * cd /var/www/deshcourier && ./app schedule:run >> /dev/null 2>&1
```

If you have sub-minute tasks, stop old processes after each deployment:

```bash
./app schedule:interrupt
```

### 3. Testing Scheduled Functions

The framework handles the scheduling logic; your tests should verify the logic of the function or command itself. Avoid inline closures and use named functions like `PruneExpiredTrackingTokens`:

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

## Production Gotchas and Debugging

1. **`WithoutOverlapping` does not work with `memory` cache!** Every `./app schedule:run` is a separate OS process, so the `memory` cache lock is not visible to the next minute's process. Running `laravel schedule:list` will flag this warning; always use `database` or `redis` cache.
2. **v0.7.0 Unattended Prompt Validation:** If any scheduled command uses console prompts and fails to pass `console.Required` or `console.Validate` with default values, the unattended run will fail in `v0.7.0`. Test all scheduled commands with `./app your:command --no-interaction` before deploying.
3. **Scheduling the same job type twice:** If you do not provide a unique `Name("...")`, `OnOneRunner` will treat them as the same task and only execute one of them.

## Try It Yourself

**Mini Challenge:** For **DeshCourier**, schedule the `hub:weekly-kpi` command to run every Friday at 5:00 PM (Dhaka time, which is `11:00` UTC). Ensure it uses `OnOneRunner()` and `WithoutOverlapping()`, and log the `result.Duration` in the `OnSuccess` hook.

> **Hint:** Use `s.Command("hub:weekly-kpi").Fridays().At("11:00").OnOneRunner().WithoutOverlapping().OnSuccess(...)`.

## Next Steps

Now, learn about parcel delivery proof (POD) images, private KYC documents, and S3/R2 file storage: [File Storage and Uploads in Laravel Go](/tracks/laravel-go/file-storage-and-uploads-in-laravel-go).
