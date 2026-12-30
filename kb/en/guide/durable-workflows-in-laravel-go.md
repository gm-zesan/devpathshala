---
id: "durable-workflows-in-laravel-go"
slug: "durable-workflows-in-laravel-go"
translation_key: "durable-workflows-in-laravel-go"
title_bn: "Laravel Go-তে Durable Workflows: Steps, Sleep, Idempotent StartOnce ও Replay"
title_en: "Durable Workflows in Laravel Go: Steps, Sleep, Idempotent StartOnce and Replay"
summary_bn: "Laravel Go (v0.7.0)-এ go.laravel.com/workflow দিয়ে সার্ভার রিস্টার্ট-প্রুফ মাল্টি-স্টেপ ওয়ার্কফ্লো: Handle(run *workflow.Run), run.Step, run.Sleep, workflow.Start ও StartOnce শেখো।"
content_type: "guide"
track: "laravel-go"
category: "workflows"
tags: ["workflows", "durable", "queues", "idempotency", "laravel-go"]
difficulty: "advanced"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["queues-and-jobs-in-laravel-go", "sending-email-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Workflows"
    url: "https://laravel.com/go/docs/workflows"
    kind: "official-docs"
locale: "en"
summary_en: "Build crash-resilient multi-step flows in Laravel Go (v0.7.0) with go.laravel.com/workflow: Handle(run *workflow.Run), run.Step, run.Sleep, workflow.Start, idempotent StartOnce, and replay rules."
---

## What You Will Learn

- How `go.laravel.com/workflow` goes beyond plain queue jobs to run multi-day durable orchestrations.
- Writing restart-safe workflows with `Handle(run *workflow.Run) error`, `run.Step("name", fn)`, and `run.Sleep(3 * 24 * time.Hour)`.
- Preventing duplicate runs with `workflow.StartOnce` and `workflow.StartedExisting`.
- Keeping `Handle` deterministic so replay never duplicates side effects.

## Side-by-Side Comparison (Plain Queue Jobs vs Laravel Go Workflows)

| Capability | Plain Queue Job | Laravel Go Workflows (v0.7.0) |
| --- | --- | --- |
| Step state | Manually persisted in custom DB tables | `run.Step` automatically persists each step's result |
| Waiting 3 days | Delayed job chains or cron polling | `run.Sleep(3 * 24 * time.Hour)` (blocks zero workers) |
| Server restart | Crashed job restarts from scratch | Completed `run.Step` calls replay from store |
| Deduplication | Manual unique lock keys | `workflow.StartOnce(r, key, wf)` |

## Durable Workflow Execution and Replay Flow

```mermaid
flowchart LR
    A["workflow.StartOnce(r, key, OnboardMerchant)"] --> B["Step 1: Send Welcome Mail (Saved)"]
    B --> C["run.Sleep(72h) (Worker Free)"]
    C --> D["Resume after 3d -> Skip Step 1"]
    D --> E["Step 2: Count First Parcels (Saved)"]
    E --> F["Step 3: Send Nudge or Bonus"]
```

## When to Use, When to Avoid

| Tool | When to Use | When to Avoid |
| --- | --- | --- |
| Durable Workflow | Merchant onboarding, multi-day COD disputes, approval flows, refund pipelines | Single-step emails or thumbnail generation (use a plain Queue Job) |
| `workflow.StartOnce` | Enforcing one active workflow per `merchant_id` or `settlement_id` | Independent runs that should execute every time |

## Step-by-Step Implementation

### 1. Writing a DeshCourier Merchant Onboarding Workflow

Wrap every side effect (DB reads/writes, emails, API calls) inside `run.Step` so replay never repeats work:

```go
// workflows/onboard_merchant.go
package workflows

import (
	"context"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/mail"
	"go.laravel.com/workflow"

	"app/mails"
)

type OnboardMerchant struct {
	MerchantID int64
	Email      string
}

func (w OnboardMerchant) Handle(run *workflow.Run) error {
	if _, err := run.Step("send welcome", func(ctx context.Context) (struct{}, error) {
		return struct{}{}, mail.To(mail.Addr(w.Email)).Send(ctx, mails.MerchantWelcome{})
	}); err != nil {
		return err
	}

	// Sleeps for 3 days without holding any goroutine or worker
	if err := run.Sleep(3 * 24 * time.Hour); err != nil {
		return err
	}

	parcels, err := run.Step("count parcels", func(ctx context.Context) (int, error) {
		return db.Table("parcels").WhereEq("merchant_id", w.MerchantID).Count(ctx)
	})
	if err != nil {
		return err
	}

	if parcels == 0 {
		_, err = run.Step("send first-parcel nudge", func(ctx context.Context) (struct{}, error) {
			return struct{}{}, mail.To(mail.Addr(w.Email)).Send(ctx, mails.FirstParcelTip{})
		})
		return err
	}
	return nil
}
```

### 2. Idempotent Launch with `workflow.StartOnce`

```go
key := fmt.Sprintf("onboard-merchant:%d", merchant.ID)
started, err := workflow.StartOnce(r, key, workflows.OnboardMerchant{
	MerchantID: merchant.ID,
	Email:      merchant.Email,
})
if err != nil {
	return web.Fail(err)
}
if started.Outcome == workflow.StartedExisting {
	// Already running; no duplicate workflow was started
}
```

## Production Gotchas and Debugging

- **Calling `time.Now()` or DB queries directly in `Handle`:** Replay re-executes `Handle` from the top. Any non-deterministic work outside `run.Step` breaks replay consistency.
- **Renaming steps on live runs:** Changing a `run.Step` name while runs are in flight prevents matching previously persisted step results.
- **Testing with `WORKFLOW_STORE=memory`:** Keep `WORKFLOW_STORE=memory` in `tests/tests.go` for fast, isolated workflow tests.

> [!WARNING]
> Never use `time.Sleep` instead of `run.Sleep`; `time.Sleep` blocks a worker and loses progress on restart.

## Hands-On Mini Challenge

Write a `CodDisputeWorkflow` for DeshCourier: Step 1 notifies the merchant and ops team, `run.Sleep(48 * time.Hour)` waits two days, and Step 2 auto-escalates if the dispute is still `open`.

## Next Steps

- Build AI-powered features with the built-in SDK: [AI SDK in Laravel Go](/laravel-go/ai-sdk-in-laravel-go)
