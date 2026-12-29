---
id: "durable-workflows-explained"
slug: "durable-workflows-explained"
locale: "en"
translation_key: "durable-workflows-explained"
title_bn: "Laravel Rust-এ Durable Workflows: স্লিপ, হিউম্যান অ্যাপ্রুভাল, ইনবক্স ও রিপ্লে আর্কিটেকচার"
title_en: "Durable Workflows Explained in Laravel Rust"
summary_bn: "Laravel Rust v0.7.0-এর বিল্ট-ইন Durable Workflows দিয়ে সার্ভার রিস্টার্ট ও ডিপ্লয়ের পরেও টিকে থাকা মাল্টি-ডে বিজনেস ফ্লো, run.step, run.sleep, wait_for, inbox_for ও workflow CLI শেখো।"
summary_en: "Learn how to build multi-day business flows that survive server restarts and deployments using Laravel Rust v0.7.0's built-in Durable Workflows, including run.step, run.sleep, wait_for, inbox_for, and the workflow CLI."
content_type: "guide"
track: "laravel-rust"
category: "workflows"
tags: ["workflows", "durable-execution", "queues", "laravel-rust", "php-to-rust"]
difficulty: "advanced"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 13
prerequisites: ["queues-and-jobs-in-laravel-rust", "migrations-and-the-database-in-laravel-rust"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Official Docs - Workflows"
    url: "https://laravel.com/rust/docs/workflows"
    kind: "official-docs"
  - label: "Laravel Rust GitHub - workflows.md (0.x)"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/workflows.md"
    kind: "github"
  - label: "Laravel Rust Official Upgrade Guide"
    url: "https://github.com/laravel/rust-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Durable Workflows Explained in Laravel Rust: Sleep, Human Approval, Inbox, and Replay Architecture

At **DeshCourier**, when a discrepancy is found in a merchant's Cash-on-Delivery (COD) payout, the process doesn't finish in a single second. First, a notification must be sent to the hub manager, then we wait for their approval. Once approved, we wait for a 48-hour grace period before performing the bank transfer. If there is no response, the issue must be escalated to the finance team.

In Laravel PHP, building such a flow requires status columns, 3-4 separate cron jobs, and scattered queue jobs. In Laravel Rust (v0.7.0), **Durable Workflows** come built-in: you write standard linear `async` Rust code, and the framework automatically saves each step's output to the database. Whether the server restarts or a new version is deployed, the workflow resumes exactly where it left off.

## What You Will Learn

- The Durable Execution and Replay mental model: How `run.step` skips previously completed tasks.
- `#[workflow(name = "...")]`, `run: &Run`, `run.sleep`, `run.sleep_until`, `run.wait_for`, and `run.inbox_for`.
- Rules for keeping names consistent before deployment and writing deterministic `handle` methods.
- Production operation CLI (`workflow:list`, `show`, `retry`, `cancel`, `recover`, `prune`).
- Fast testing using `workflow::fake()` and the in-memory store.

## Quick Comparison (Laravel PHP vs. Laravel Rust)

| Task | Laravel PHP (Common Pattern) | Laravel Rust Workflows (v0.7.0) |
| --- | --- | --- |
| Multi-day wait | `status` column + daily cron | `run.sleep(2.days()).await?` |
| Human approval | Pending table + webhook handler | `run.wait_for::<Decision>(token).await?` + `workflow::resume` |
| Multiple approver votes | Custom vote table + polling | `run.inbox_for::<Vote>(token)` |
| Duplicate prevention | Manual unique constraints | `.start().unique("cod-dispute-42").await?` |
| Failed step recovery | Manual scripts or reruns | `laravel workflow:retry {id}` (preserving previous steps) |

```php
// Laravel PHP: Logic scattered across multiple crons and status columns
class CheckPendingDisputesCommand extends Command {
    public function handle(): void {
        CodDispute::where('status', 'awaiting_grace')
            ->where('grace_ends_at', '<=', now())
            ->each(fn ($d) => SettleDisputeJob::dispatch($d));
    }
}
```

```rust
// Laravel Rust (v0.7.0): Complete durable flow in a single file
use laravel::queue::Queueable;
use laravel::time::ToSpan;
use laravel::workflow::{Run, workflow};

#[derive(Queueable)]
pub struct CodDisputeWorkflow {
    pub dispute_id: i64,
}

#[workflow(name = "deshcourier.cod-dispute")]
impl CodDisputeWorkflow {
    async fn handle(self, run: &Run) -> laravel::Result<()> {
        run.step("notify hub manager", self.notify_manager()).await?;
        run.sleep(48.hours()).named("dispute grace period").await?;
        run.step("settle payout", self.settle_payout()).await?;
        Ok(())
    }
}
```

### Workflow Replay and Suspension Flow

```mermaid
flowchart LR
    A[start: CodDisputeWorkflow] --> B[Step 1: notify hub manager]
    B -->|Result saved in DB| C[wait_for: hub decision]
    C -->|Suspended - Worker Free| D[Signal received via workflow::resume]
    D --> E[Worker restarts handle]
    E -->|Step 1 cached: skip| F[Step 2: sleep 48h]
    F -->|Delayed Queue Job| G[Step 3: settle payout]
    G --> H[Completed]
```

## When to Use vs. When Not to Use

| Criteria | Use Durable Workflows | Use Standard Queue Jobs |
| --- | --- | --- |
| Duration | Processes spanning hours, days, or weeks | Single tasks taking seconds or minutes |
| External Input | Manager approvals, payment webhooks, multiple votes | No intermediate input required |
| Partial Recovery | If step 3 fails, steps 1 and 2 should not run again | The entire job retries from the beginning |
| High-volume Fire-and-Forget | Unnecessary database storage overhead | Best choice (webhooks, logs, emails) |

## Step-by-Step Implementation

### 1. Workflow Table Migration

```rust
// database/migrations/0001_01_01_000003_create_workflow_tables.rs
laravel::workflow::tables!();
```

### 2. Complete Workflow with Wait, Resume, and Failed Hooks

```rust
// src/workflows/cod_dispute.rs
use laravel::container::Inject;
use laravel::queue::Queueable;
use laravel::time::ToSpan;
use laravel::workflow::{Run, workflow};
use serde::{Deserialize, Serialize};

use crate::services::{PayoutService, SlackNotifier};

#[derive(Serialize, Deserialize)]
pub enum DisputeDecision {
    Approved { adjusted_amount: i64 },
    Rejected { reason: String },
}

#[derive(Queueable)]
pub struct CodDisputeWorkflow {
    pub dispute_id: i64,
    pub merchant_id: i64,
}

#[workflow(name = "deshcourier.cod-dispute")]
impl CodDisputeWorkflow {
    async fn handle(
        self,
        run: &Run,
        payouts: Inject<PayoutService>,
    ) -> laravel::Result<String> {
        run.step("alert hub manager", payouts.notify_hub(self.dispute_id))
            .await?;

        let token = format!("disputes.{}.decision", self.dispute_id);
        let decision = run.wait_for::<DisputeDecision>(token).await?;

        match decision {
            DisputeDecision::Approved { adjusted_amount } => {
                run.sleep(24.hours()).named("audit hold").await?;
                run.step(
                    "release adjusted cod",
                    payouts.release_cod(self.merchant_id, adjusted_amount),
                )
                .await?;
                Ok("settled".to_string())
            }
            DisputeDecision::Rejected { reason } => {
                run.step(
                    "email rejection",
                    payouts.notify_rejection(self.merchant_id, &reason),
                )
                .await?;
                Ok("rejected".to_string())
            }
        }
    }

    async fn failed(self, error: &laravel::Error, slack: Inject<SlackNotifier>) {
        slack
            .alert(format!("COD dispute {} failed: {error}", self.dispute_id))
            .await;
    }
}
```

### 3. Starting (Unique and Transaction-Safe) and Resuming Workflows

```rust
use laravel::prelude::*;
use laravel::workflow;

use crate::workflows::{CodDisputeWorkflow, DisputeDecision};

// Start workflow from handler (use .unique to prevent duplicate submissions)
pub async fn open_dispute(dispute_id: i64, merchant_id: i64) -> laravel::Result<String> {
    let run_id = CodDisputeWorkflow { dispute_id, merchant_id }
        .start()
        .on_connection("redis")
        .on_queue("workflows")
        .unique(format!("cod-dispute:{dispute_id}"))
        .await?;

    Ok(format!("Workflow started: {run_id}"))
}

// Send resume token when hub manager approves
pub async fn approve_dispute(dispute_id: i64, adjusted_amount: i64) -> laravel::Result<()> {
    workflow::resume(
        format!("disputes.{dispute_id}.decision"),
        DisputeDecision::Approved { adjusted_amount },
    )
    .await?;
    Ok(())
}
```

When you need votes from multiple people or a sequence of events (e.g., two managers approving a large COD refund), you can use `run.inbox_for::<Vote>(token)` to process signals one after another.

### 4. Production Operation CLI Commands

| Command | Description |
| --- | --- |
| `laravel workflow:list --status=failed` | List failed or active runs (supports `--name`, `--attribute`, `--json`) |
| `laravel workflow:show {id}` | View input, output, timing, and errors for every step |
| `laravel workflow:retry {id}` | Resume from the failed step while keeping previous successful steps intact |
| `laravel workflow:cancel {id} --reason="..."` | Cancel an active run |
| `laravel workflow:recover` | Re-queue sleep or resume tasks stuck for 15+ minutes |
| `laravel workflow:prune --hours=72` | Clean up completed runs older than 72 hours |

> [!WARNING]
> **Delayed-supported queues are mandatory for sleep:** `run.sleep` and `run.sleep_until` work via delayed queue jobs. `database`, `redis`, and standard `sqs` support this, but **SQS FIFO** does not support delays, and the `sync` connection will stop the run at the first sleep.

### 5. Testing (`workflow::fake()`)

In test environments, the `memory` workflow store and `sync` queue are used by default, so tests run without needing a separate worker. Use `workflow::fake()` just to verify if a workflow was started:

```rust
use laravel::testing::prelude::*;
use laravel::workflow;

use crate::workflows::CodDisputeWorkflow;

#[laravel::test]
async fn opening_a_dispute_starts_workflow(app: Application) {
    let workflows = workflow::fake();

    app.post("/disputes")
        .json(json!({ "dispute_id": 91, "merchant_id": 7 }))
        .await
        .assert_ok();

    workflows.assert_started::<CodDisputeWorkflow>();
}
```

## Production Gotchas and Debugging

1. **Not providing `#[workflow(name = "...")]` before deployment:** The default name is the Rust module path. If you move the file while workflows are running or sleeping, the worker won't find the code.
2. **Writing side effects or non-deterministic code outside `run.step`:** The `handle` method replays from the beginning on every advancement. Therefore, never call `laravel::now()`, random numbers, or HTTP/DB calls directly outside of `run.step(...)`.
3. **Changing step order in in-flight workflows:** Inserting a new step before an old one in a running instance can cause a replay mismatch. For major changes, use a new version name (e.g., `deshcourier.cod-dispute.v2`).

## Try It Yourself

Design a `MerchantKycWorkflow` for DeshCourier's new merchant onboarding:
- `#[workflow(name = "deshcourier.merchant-kyc")]`
- Step 1: Send a welcome email.
- `run.sleep(3.days()).named("kyc reminder wait").await?`
- Step 2: Check if the NID has been uploaded; if not, send a reminder.

<details>
<summary>Hint</summary>

Inside `handle(self, run: &Run)`, write `let uploaded = run.step("check nid upload", self.has_uploaded_nid()).await?;`. If `!uploaded`, then run `run.step("send kyc reminder", self.send_reminder()).await?;`.

</details>

## Next Steps

To reduce database load under high traffic and learn about distributed locks, read the next guide: [Caching in Laravel Rust](/tracks/laravel-rust/caching-in-laravel-rust).
