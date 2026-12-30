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
locale: "bn"
---

## কী শিখবে

- সাধারণ কিউ জবের সীমাবদ্ধতা ছাড়িয়ে `go.laravel.com/workflow` কীভাবে কয়েক দিন বা সপ্তাহব্যাপী ডুরেবল ফ্লো চালায়।
- `Handle(run *workflow.Run) error`, `run.Step("name", fn)` এবং `run.Sleep(3 * 24 * time.Hour)` দিয়ে রিস্টার্ট-সেফ ওয়ার্কফ্লো লেখা।
- `workflow.Start` বনাম `workflow.StartOnce` (আইডেমপটেন্ট কী দিয়ে ডুপ্লিকেট রান আটকানো)।
- Replay-এর সময় `Handle` ফাংশনকে ডিটারমিনিস্টিক রাখার নিয়ম।

## সহজ তুলনা (Laravel PHP / Queue Jobs বনাম Laravel Go Workflows)

| কাজের ধরন | সাধারণ Queue Job | Laravel Go Workflows (v0.7.0) |
| --- | --- | --- |
| ধাপগুলোর স্টেট | প্রতিটি জবে ম্যানুয়ালি DB-তে সেভ করতে হয় | `run.Step` প্রতিটি রেজাল্ট অটো পার্সিস্ট করে |
| ৩ দিন অপেক্ষা | Delayed job চেইন বা cron পোলিং | `run.Sleep(3 * 24 * time.Hour)` (কোনো ওয়ার্কার ব্লক হয় না) |
| সার্ভার রিস্টার্ট | মাঝপথে ক্র্যাশ করলে পুরো জব রি-রান হয় | সম্পন্ন `run.Step` স্কিপ করে পরের ধাপ থেকে চালু হয় |
| ডুপ্লিকেট প্রতিরোধ | ম্যানুয়াল ইউনিক লক | `workflow.StartOnce(r, key, wf)` |

## ডুরেবল ওয়ার্কফ্লো এক্সিকিউশন ও Replay ফ্লো

```mermaid
flowchart LR
    A["workflow.StartOnce(r, key, OnboardMerchant)"] --> B["Step 1: Send Welcome Mail (Saved)"]
    B --> C["run.Sleep(72h) (Worker Free)"]
    C --> D["3 দিন পর Resume -> Step 1 Skip"]
    D --> E["Step 2: Count First Parcels (Saved)"]
    E --> F["Step 3: Send Nudge or Bonus"]
```

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| Durable Workflow | মার্চেন্ট অনবোর্ডিং, মাল্টি-ডে COD ডিসপুট, অ্যাপ্রুভাল ফ্লো, রিফান্ড পাইপলাইন | এক ধাপের সিম্পল ইমেইল বা থাম্বনেইল জেনারেট করতে (ওখানে সাধারণ Queue Job যথেষ্ট) |
| `workflow.StartOnce` | একই `merchant_id` বা `settlement_id`-র জন্য ডুপ্লিকেট ওয়ার্কফ্লো আটকাতে | যেখানে প্রতিবার নতুন ইন্ডিপেনডেন্ট রান দরকার |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. DeshCourier মার্চেন্ট অনবোর্ডিং ওয়ার্কফ্লো লেখা

প্রতিটি সাইড-ইফেক্ট (DB রিড/রাইট, ইমেইল, API কল) অবশ্যই `run.Step`-এর ভেতর রাখো যাতে Replay-এর সময় সেটি দ্বিতীয়বার না চলে:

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

	// ৩ দিন ঘুমিয়ে থাকবে, কোনো goroutine বা ওয়ার্কার আটকে রাখবে না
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

### ২. `workflow.StartOnce` দিয়ে আইডেমপটেন্ট স্টার্ট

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
	// আগেই চালু আছে, ডুপ্লিকেট রান হয়নি
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`Handle`-এর ভেতর সরাসরি `time.Now()` বা DB কল করা:** Replay হলে `Handle` আবার শুরু থেকে চলে। `run.Step`-এর বাইরে কোনো নন-ডিটারমিনিস্টিক কাজ (DB, HTTP, `time.Now`, র‍্যান্ডম) করলে Replay-এ ডেটা অসামঞ্জস্যপূর্ণ হবে।
- **Step-এর নাম বদলে ফেলা:** চলমান ওয়ার্কফ্লোর মাঝখানে `run.Step`-এর নাম বদলালে আগে সেভ হওয়া স্টেপের সাথে মিলবে না।
- **টেস্টে `WORKFLOW_STORE=memory`:** `tests/tests.go`-এ `WORKFLOW_STORE=memory` রাখলে টেস্ট দ্রুত ও আইসোলেটেড চলে।

> [!WARNING]
> কখনোই `run.Sleep`-এর বদলে `time.Sleep` ব্যবহার কোরো না; `time.Sleep` ওয়ার্কার থ্রেড আটকে রাখে এবং রিস্টার্টে হারিয়ে যায়।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য `CodDisputeWorkflow` লেখো: Step 1-এ মার্চেন্ট ও অপ্স টিমকে নোটিফাই করো, `run.Sleep(48 * time.Hour)` অপেক্ষা করো, এবং Step 2-এ ডিসপুট তখনো `open` থাকলে অটো-এস্কেলেট করো।

## পরবর্তী ধাপ

- Laravel Go-র বিল্ট-ইন AI SDK শিখতে পড়ো: [Laravel Go-তে AI SDK](/laravel-go/ai-sdk-in-laravel-go)
