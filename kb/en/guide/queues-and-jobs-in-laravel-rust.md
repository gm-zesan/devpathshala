---
id: "queues-and-jobs-in-laravel-rust"
slug: "queues-and-jobs-in-laravel-rust"
locale: "en"
translation_key: "queues-and-jobs-in-laravel-rust"
title_bn: "Laravel Rust-এ Queues ও Background Jobs: টাইপড পে-লোড, রিট্রাই, চেইন ও ব্যাচ প্রসেসিং"
title_en: "Queues and Background Jobs in Laravel Rust"
summary_bn: "Laravel Rust v0.7.0-এ #[derive(Queueable)] ও #[job] দিয়ে হাই-থ্রুপুট ব্যাকগ্রাউন্ড জব, ট্রানজ্যাকশন-সেফ ডিসপ্যাচ, Option<JobId>, unique/debounce লক, চেইন, ব্যাচ ও queue::fake() টেস্টিং শেখো।"
summary_en: "Learn how to build high-throughput background jobs in Laravel Rust v0.7.0 using #[derive(Queueable)] and #[job], covering transaction-safe dispatching, Option<JobId>, unique/debounce locks, chains, batches, and queue::fake() testing."
content_type: "guide"
track: "laravel-rust"
category: "queues"
tags: ["queues", "jobs", "batches", "chains", "laravel-rust", "php-to-rust"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 12
prerequisites: ["getting-started-with-laravel-rust", "typed-models-for-eloquent-developers", "migrations-and-the-database-in-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Queues"
    url: "https://laravel.com/rust/docs/queues"
    kind: "official-docs"
  - label: "Laravel Rust GitHub - queues.md (0.x)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/queues.md"
    kind: "github"
  - label: "Laravel Rust Official Upgrade Guide (v0.5.0 - v0.7.0)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Queues and Background Jobs in Laravel Rust: Typed Payloads, Retries, Chains, and Batch Processing

Imagine that on our **DeshCourier** platform, hundreds of merchants are booking parcels simultaneously right before Eid. If you generate waybill PDFs, call merchant webhooks, and hit SMS gateways directly inside the booking handler, your response time will climb to 5-10 seconds. If any third-party API slows down, the entire checkout process will hang.

In Laravel PHP, we offload these heavy tasks to `ShouldQueue` jobs. Laravel Rust (v0.7.0) provides the exact same developer experience, but with the added benefit that jobs run within your native compiled binary without needing separate PHP-FPM or Horizon processes. They are auto-discovered, and payloads are type-checked at compile time.

## What You Will Learn

- Creating jobs with `#[derive(Queueable)]` and `#[job]`, auto-discovery, and model serialization
- `Option<JobId>` return type (v0.5.0+ breaking change), transaction-safe dispatch, and `unique` and `debounce_for` locks
- Configuring `tries`, `backoff`, `retry_for`, `timeout`, and `fail_when_missing_models`
- Multi-step and parallel bulk processing with `queue::chain` and `queue::batch`
- Writing reliable feature tests with `queue::fake()` including serialization checks

## A Quick Comparison (Laravel PHP vs. Laravel Rust)

| Feature | Laravel PHP | Laravel Rust (v0.7.0) |
| --- | --- | --- |
| Job Class/Struct | `implements ShouldQueue` + `Dispatchable` | `#[derive(Queueable)]` + `#[job] impl` |
| Dispatch Return | `PendingDispatch` | `Option<JobId>` (`None` if unique lock exists) |
| Retry Default | `$tries = 1` | `tries = 1` (does not retry automatically on error) |
| Backoff and Timeout | `public $backoff = [10, 60];` | `#[job(tries = 3, backoff = [10.seconds(), 1.minutes()])]` |
| Missing Model Behavior | `$deleteWhenMissingModels = false` | Deletes job by default; use `fail_when_missing_models` to fail |
| Chain and Batch | `Bus::chain(...)`, `Bus::batch(...)` | `queue::chain((...))`, `queue::batch([...])` |
| Worker Command | `php artisan queue:work --queue=high,default` | `laravel queue:work --queue=high,default` (on server: `./app queue:work`) |
| Testing Fake | `Queue::fake()` | `let queue = queue::fake();` |

See how the same webhook job looks in both languages below.

```php
// Laravel PHP
class DispatchMerchantWebhook implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 4;
    public array $backoff = [10, 60, 300];
    public bool $deleteWhenMissingModels = true;

    public function __construct(public Parcel $parcel) {}

    public function handle(WebhookClient $client): void
    {
        $client->sendParcelEvent($this->parcel);
    }
}
```

```rust
// Laravel Rust (v0.7.0) - src/jobs/dispatch_merchant_webhook.rs
use laravel::container::Inject;
use laravel::prelude::*;
use laravel::queue::{Queueable, job};

use crate::models::Parcel;
use crate::services::WebhookClient;

#[derive(Queueable)]
pub struct DispatchMerchantWebhook {
    pub parcel: Parcel,
}

#[job(
    name = "deshcourier.dispatch-merchant-webhook",
    queue = "webhooks",
    tries = 4,
    backoff = [10.seconds(), 1.minutes(), 5.minutes()],
    timeout = 30.seconds(),
)]
impl DispatchMerchantWebhook {
    async fn handle(self, client: Inject<WebhookClient>) -> laravel::Result<()> {
        client.send_parcel_event(&self.parcel).await?;
        Ok(())
    }
}
```

### Queue Request and Worker Lifecycle

```mermaid
sequenceDiagram
    participant M as Merchant API
    participant H as Rust Handler
    participant DB as PostgreSQL (Transaction)
    participant Q as Queue Store (Redis/DB)
    participant W as Queue Worker (./deshcourier queue:work)

    M->>H: POST /parcels (Booking Request)
    H->>DB: BEGIN + INSERT parcel
    H->>H: DispatchMerchantWebhook.dispatch().await?
    Note over H,DB: Job is not pushed until the transaction commits
    H->>DB: COMMIT
    DB-->>Q: Job Payload Push (JSON + Model ID)
    H-->>M: 201 Created (Fast response)
    W->>Q: Pull next job (high -> default)
    W->>DB: Reload Parcel by ID
    alt Parcel found and webhook successful
        W-->>Q: Mark completed
    else API timeout (tries remaining)
        W-->>Q: Release with backoff (10s -> 1m -> 5m)
    else All retries exhausted
        W-->>DB: Insert into failed_jobs
    end
```

## When to Use (and When Not To)

| Scenario | Laravel Rust Queues | Laravel Rust Durable Workflows | Synchronous Handler |
| --- | --- | --- | --- |
| Sending Waybill PDF / Webhook / SMS | Best choice | Unnecessary overhead | Will block HTTP |
| Bulk CSV Import (300-5,000 parcels) | `queue::batch` works great | Not needed | Will timeout |
| Multi-day COD dispute or KYC | Manual state management is complex | Best choice (sleep + replay) | Not possible |
| 20ms database insert | Unnecessary complexity | Unnecessary | Best choice |

## Step-by-Step Implementation

### 1. Setting Up Queue and Batch Table Migrations

In Laravel Rust, a single macro is enough to use the database queue driver or job batches.

```rust
// database/migrations/0001_01_01_000002_create_jobs_tables.rs
laravel::queue::tables!();
laravel::queue::batch_tables!();
```

You can set the driver to `sync`, `database`, `redis`, or `sqs` in your `.env` file:

```env
QUEUE_CONNECTION=redis
REDIS_URL=redis://127.0.0.1:6379
```

> [!NOTE]
> Starting from Laravel Rust v0.3.0+, `DB_STICKY=true` is enabled by default. This means if a job writes to a database that has read-replicas, all subsequent reads for that job will automatically use the writer connection.

### 2. Creating Jobs with Models and Permanent Names

You can directly store `Parcel`, `Option<Parcel>`, or `Vec<Parcel>` in the job struct. The framework serializes only the primary key, not the entire row, and reloads a fresh row from the database when the worker runs. However, relationships are not serialized, so you must call `self.parcel.load(Parcel::merchant).await?` inside the `handle` method.

```rust
// src/jobs/generate_waybill.rs
use laravel::prelude::*;
use laravel::queue::{Attempt, Queueable, job};

use crate::models::Parcel;

#[derive(Queueable)]
pub struct GenerateWaybill {
    pub parcel: Parcel,
}

#[job(
    name = "deshcourier.generate-waybill",
    queue = "labels",
    tries = 3,
    backoff = [5.seconds(), 30.seconds()],
    timeout = 45.seconds(),
)]
impl GenerateWaybill {
    async fn handle(mut self, attempt: &Attempt) -> laravel::Result<()> {
        self.parcel.load(Parcel::merchant).await?;
        laravel::log::info!(
            job_id = %attempt.id(),
            parcel_id = self.parcel.id,
            "Generating DeshCourier waybill PDF"
        );
        // Waybill PDF generation and storage upload...
        Ok(())
    }
}
```

> [!TIP]
> Use `#[job(name = "...")]` for every production job. The default name is the Rust module path (`app::jobs::GenerateWaybill`). If you rename the file or module later, you won't be able to resolve old jobs already sitting in the queue.

### 3. Dispatching, Transaction Safety, and Unique / Debounced Jobs

```rust
use laravel::db;
use laravel::prelude::*;
use laravel::queue;

use crate::jobs::{DispatchMerchantWebhook, GenerateWaybill, SyncHubManifest};
use crate::models::Parcel;

pub async fn book_parcel(parcel: Parcel) -> laravel::Result<String> {
    let job_id = db::transaction(async || {
        // Parcel save or update...
        GenerateWaybill { parcel: parcel.clone() }
            .dispatch()
            .on_connection("redis")
            .on_queue("labels")
            .delay(10.seconds())
            .await
    })
    .await?;

    // From v0.5.0+, dispatch() returns Option<JobId>
    match job_id {
        Some(id) => Ok(format!("Waybill queued: {id}")),
        None => Ok("Duplicate unique job skipped".to_string()),
    }
}
```

To prevent a hub's manifest from being recalculated repeatedly, use `unique` or `debounce_for` to keep only the latest dispatch:

```rust
#[derive(Queueable)]
pub struct SyncHubManifest {
    pub hub_id: i64,
}

#[job(
    name = "deshcourier.sync-hub-manifest",
    unique,
    unique_for = 10.minutes(),
)]
impl SyncHubManifest {
    fn unique_id(&self) -> String {
        format!("hub-manifest:{}", self.hub_id)
    }

    async fn handle(self) -> laravel::Result<()> {
        // Update manifest for all active parcels in the hub...
        Ok(())
    }
}
```

> [!WARNING]
> `unique` and `debounce_for` jobs rely on distributed atomic cache locks. Therefore, all web servers and workers must use the same shared cache store (`CACHE_STORE=redis` or `database`), not `memory`.

### 4. Job Chains and Job Batches

Use `queue::chain` (which returns `Option<ChainDispatched>`) for sequential tasks and `queue::batch` for parallel bulk tasks:

```rust
use laravel::queue;

// 1. Sequential chain: Waybill first, then Webhook
queue::chain((
    GenerateWaybill { parcel: parcel.clone() },
    DispatchMerchantWebhook { parcel },
))
.await?;

// 2. Parallel batch: Process merchant COD settlement CSV by splitting into 100-row chunks
let batch_id = queue::batch([
    ImportCodChunk { settlement_id, rows: 1..=100 },
    ImportCodChunk { settlement_id, rows: 101..=200 },
    ImportCodChunk { settlement_id, rows: 201..=300 },
])
.name("DeshCourier COD Settlement Import")
.then(FinalizeSettlement { settlement_id })
.catch(AlertSettlementFailure { settlement_id })
.await?;
```

### 5. Running Workers and Testing with `queue::fake()`

In local development, `npm run dev` runs the web server, queue worker, and Vite together. To run them separately:

```bash
laravel queue:work --queue=labels,webhooks,default
```

Using `queue::fake()` in feature tests allows you to verify JSON serialization and transaction commits without sending jobs to the actual queue:

```rust
use laravel::queue;
use laravel::testing::prelude::*;

use crate::jobs::GenerateWaybill;

#[laravel::test]
async fn booking_a_parcel_queues_waybill_generation(app: Application) {
    let queue = queue::fake();

    app.post("/parcels")
        .json(json!({ "recipient": "Rahim", "hub_id": 1, "cod_amount": 1250 }))
        .await
        .assert_created();

    queue.assert_pushed::<GenerateWaybill>();
    queue.assert_pushed_times::<GenerateWaybill>(1);
    queue.assert_pushed_where::<GenerateWaybill>(|job| {
        job.queue() == "labels" && job.delay() == 10.seconds()
    });
}
```

## Production Gotchas and Debugging

1. **v0.5.0+ `Option<JobId>` Compile Error:** Older guides might show `let id: JobId = job.dispatch().await?;`. From v0.5.0, `dispatch()` returns `Option<JobId>`, `queue::bulk()` returns `Vec<Option<JobId>>`, and `queue::chain()` returns `Option<ChainDispatched>`. These return `None` if a unique job lock is held.
2. **Job stops after failing once:** The default is `tries = 1`. Always provide `tries` or `retry_for` and `backoff` for any external API or webhook jobs.
3. **`failed` hook does not run on missing models:** If a `Parcel` is deleted before the job runs, the job is deleted by default. If you add `fail_when_missing_models`, the job will go to `failed_jobs`, but the `failed` method will not run because the model could not be loaded.
4. **Adding new model fields to a job struct:** To maintain backward compatibility with in-flight jobs, use `#[serde(default)]` for new fields, and use `Option<Model>` or `Vec<Model>` for model fields.

## Try It Yourself

Create a job named `NotifyRiderPickup` for DeshCourier that:
- Takes `hub_id: i64` and `parcel_ids: Vec<i64>`
- Sets `name = "deshcourier.notify-rider-pickup"`, `queue = "notifications"`, `tries = 3`, and `backoff = [15.seconds(), 1.minutes()]`
- Write a `#[laravel::test]` using `queue::fake()` to prove that the job was pushed to the `notifications` queue exactly once.

<details>
<summary>Hint</summary>

In the `#[derive(Queueable)]` struct, include `pub hub_id: i64` and `pub parcel_ids: Vec<i64>`. Add `#[job(name = "deshcourier.notify-rider-pickup", queue = "notifications", tries = 3, backoff = [15.seconds(), 1.minutes()])]`. In the test, use `let queue = queue::fake();` and verify with `queue.assert_pushed_where::<NotifyRiderPickup>(|j| j.queue() == "notifications" && j.hub_id == 1);`.

</details>

## Next Steps

To reliably run long-running processes like multi-day COD disputes or merchant KYC, read the next guide: [Durable Workflows in Laravel Rust](/tracks/laravel-rust/durable-workflows-explained).
