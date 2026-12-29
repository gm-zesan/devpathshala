---
id: "events-and-listeners-in-laravel-go"
slug: "events-and-listeners-in-laravel-go"
locale: "en"
translation_key: "events-and-listeners-in-laravel-go"
title_bn: "Laravel Go-তে Events ও Listeners: স্ট্রাক্ট, ফাংশন, কিউ ও ট্রানজ্যাকশন"
title_en: "Events and Listeners in Laravel Go: Structs, Functions, Queued Listeners and Transactions"
summary_bn: "Laravel Go (v0.7.0)-এ প্লেইন স্ট্রাক্ট ইভেন্ট, ফাংশন লিসেনার, ইন্টারফেস-ভিত্তিক মাল্টি-ইভেন্ট অডিট লগ, laravel.ListenQueued, Debouncing, ট্রানজ্যাকশন-সেফ ডিসপ্যাচ এবং eventtest দিয়ে টেস্টিং শেখো।"
summary_en: "Learn how to use plain struct events, function listeners, interface-based multi-event audit logs, laravel.ListenQueued, debouncing, transaction-safe dispatching, and testing with eventtest in Laravel Go (v0.7.0)."
content_type: "guide"
track: "laravel-go"
category: "events"
tags: ["events", "listeners", "architecture", "queues", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 10
prerequisites: ["queues-and-jobs-in-laravel-go", "models-and-relationships-in-laravel-go"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Events"
    url: "https://laravel.com/go/docs/events"
    kind: "official-docs"
  - label: "Laravel Go Framework Source Docs - events.md"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/events.md"
    kind: "official-docs"
  - label: "Laravel Go Official Upgrade Guide"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Events and Listeners in Laravel Go: Structs, Functions, Queued Listeners and Transactions

In **DeshCourier**, when a rider marks a parcel as "Delivered", several things need to happen simultaneously: sending an email/SMS receipt to the customer, updating the COD balance on the merchant's dashboard, and writing a security audit log. If you write all of this inside a single handler, your code will quickly become a tangled mess.

In Laravel Go, **Events** are simple Go structs (no extra methods or tags required), and **Listeners** are standard Go functions. The biggest advantage is that if you dispatch an event inside a database transaction, no listeners will execute until the transaction is successfully committed!

## What You Will Learn

- Creating clean Go struct events in the `events/` package and dispatching them with `event.Dispatch(ctx, ...)`.
- Registering synchronous and queued listeners in `listeners.All` using `laravel.Listen` and `laravel.ListenQueued`.
- Using Go interfaces to create a single listener that handles audit logs for multiple event types.
- Debouncing frequently fired events using `DebounceFor` and `DebounceID()`.
- Understanding event behavior with `db.Transaction` and performing feature testing with `eventtest.New`.

## A Simple Comparison (Laravel PHP vs. Laravel Go)

| Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- |
| `php artisan make:event ParcelDelivered` | `events/parcel_delivered.go` (Plain Go struct) |
| `class SendReceipt { public function handle($e) }` | `func SendReceipt(ctx context.Context, e events.ParcelDelivered) error` |
| `EventServiceProvider` / auto-discovery | `listeners.All = []laravel.Listener{ laravel.Listen(fn) }` |
| `implements ShouldQueue` Listener | Job struct + Builder function + `laravel.ListenQueued(QueueFn)` |
| `ParcelDelivered::dispatch($parcel)` | `event.Dispatch(ctx, events.ParcelDelivered{...})` |
| `Event::fake()` | `dispatched := eventtest.New(client)` + `dispatched.AssertDispatched[T]()` |

Compare the dispatching side-by-side:

```php
// Laravel PHP
event(new ParcelDelivered($parcel->id, $parcel->merchant_email, $parcel->cod_amount));
```

```go
// Laravel Go (v0.7.0)
err := event.Dispatch(ctx, events.ParcelDelivered{
	ParcelID:      parcel.ID,
	MerchantEmail: merchant.Email,
	CodAmount:     parcel.CodAmount,
})
```

## Event and Transaction Flow (Mermaid Diagram)

```mermaid
flowchart TD
    A[store.MarkDelivered inside db.Transaction] --> B[event.Dispatch: ParcelDelivered]
    B --> C{Transaction Commit?}
    C -->|Rollback| D[Pending Events Discarded - Zero Side Effects]
    C -->|Commit| E[Sync Listeners run in order]
    C -->|Commit| F[Queued Listeners pushed via laravel.ListenQueued]
    F --> G[Optional DebounceFor + DebounceID]
    G --> H[Queue Worker executes Handle]
```

## When to Use (and When Not To)

| Pattern | When to Choose | When to Avoid |
| --- | --- | --- |
| **Direct Function Call** | Core business logic that must cause a transaction rollback if it fails. | When there are many independent side effects. |
| **Sync Event Listener** | Lightweight in-memory tasks or fast audit logs that must finish before the response. | Email/SMS/Third-party API calls (these will slow down the response). |
| **Queued Listener (`ListenQueued`)** | Emails, webhooks, analytics, debounced notifications. | When generating data required for an immediate UI response. |

## Step-by-Step Implementation

### 1. Defining the Event Struct

Never store a `*web.Request` in an event; only copy the necessary IDs and values so it can be dispatched from CLI commands, workers, or tests:

```go
// events/parcel_delivered.go
package events

type ParcelDelivered struct {
	ParcelID      int64
	TrackingCode  string
	MerchantEmail string
	CodAmount     int64
}
```

### 2. Sync Listeners and Interface-based Multi-event Auditing

A simple function acts as a listener:

```go
// listeners/record_audit.go
package listeners

import (
	"context"
	"log/slog"

	"app/events"
)

type Auditable interface {
	AuditSummary() string
}

func RecordDeliveryMetric(ctx context.Context, e events.ParcelDelivered) error {
	slog.InfoContext(ctx, "Parcel delivered", "parcel_id", e.ParcelID, "code", e.TrackingCode)
	return nil
}

// Any event that implements the Auditable interface will be handled here!
func RecordAuditEntry(ctx context.Context, e Auditable) error {
	slog.InfoContext(ctx, "Audit log", "summary", e.AuditSummary())
	return nil
}
```

### 3. Queued Listeners and Debouncing

Suppose a merchant edits their profile or pickup address 5 times within a minute. Instead of sending 5 emails, use `DebounceFor` and `DebounceID()` to send just one confirmation email:

```go
// listeners/send_delivery_receipt.go
package listeners

import (
	"context"
	"strconv"
	"time"

	"go.laravel.com/mail"
	"go.laravel.com/queue"

	"app/events"
	"app/mails"
)

type SendDeliveryReceipt struct {
	ParcelID      int64
	MerchantEmail string
}

func QueueDeliveryReceipt(e events.ParcelDelivered) SendDeliveryReceipt {
	return SendDeliveryReceipt{
		ParcelID:      e.ParcelID,
		MerchantEmail: e.MerchantEmail,
	}
}

func (SendDeliveryReceipt) JobOptions() queue.Options {
	return queue.Options{
		Queue:       "mail",
		Tries:       3,
		DebounceFor: time.Minute,
	}
}

func (j SendDeliveryReceipt) DebounceID() string {
	return strconv.FormatInt(j.ParcelID, 10)
}

func (j SendDeliveryReceipt) Handle(ctx context.Context) error {
	return mail.To(mail.Addr(j.MerchantEmail)).Send(ctx, mails.DeliveryReceipt{ParcelID: j.ParcelID})
}
```

### 4. Registering in `listeners.All`

```go
// listeners/listeners.go
package listeners

import laravel "go.laravel.com"

var All = []laravel.Listener{
	laravel.Listen(RecordDeliveryMetric),
	laravel.Listen(RecordAuditEntry),
	laravel.ListenQueued(QueueDeliveryReceipt),
}
```

> [!TIP]
> If you need to perform a heavy database query just for a listener before dispatching an event, check `if event.HasListeners[events.ParcelDelivered](ctx)` first. If there are no listeners, the query won't run unnecessarily!

### 5. Safe Dispatching Inside Transactions

```go
// store/parcels.go
func MarkDelivered(ctx context.Context, parcel *models.Parcel, merchantEmail string) error {
	return db.Transaction(ctx, func(ctx context.Context) error {
		parcel.Status = "delivered"
		if err := model.Save(ctx, parcel); err != nil {
			return err
		}

		// Listeners will only run if the commit is successful
		return event.Dispatch(ctx, events.ParcelDelivered{
			ParcelID:      parcel.ID,
			TrackingCode:  parcel.TrackingCode,
			MerchantEmail: merchantEmail,
			CodAmount:     parcel.CodAmount,
		})
	})
}
```

### 6. Feature Testing with `eventtest.New`

```go
package feature_test

import (
	"testing"

	"go.laravel.com/eventtest"

	"app/events"
	"app/tests"
)

func TestDeliveringParcelDispatchesEvent(t *testing.T) {
	client := tests.New(t)
	dispatched := eventtest.New(client)

	client.PostJSON("/api/v1/parcels/1/deliver", nil).AssertOK()

	dispatched.AssertDispatched[events.ParcelDelivered]()
	dispatched.AssertDispatchedTimes[events.ParcelDelivered](1)
	dispatched.AssertDispatched(func(e events.ParcelDelivered) bool {
		return e.ParcelID == 1 && e.CodAmount > 0
	})
}
```

## Production Gotchas and Debugging

1. **Sync listener errors stop subsequent listeners:** Listeners execute one after another based on their order in `listeners.All`. If a synchronous listener returns an error, `event.Dispatch` stops there and returns that error. Always send non-critical side effects to the queue using `laravel.ListenQueued`.
2. **Forgetting to register listeners:** Unlike PHP, there is no auto-discovery. If you don't add `laravel.Listen(...)` or `laravel.ListenQueued(...)` to `listeners.All`, the event will finish silently without triggering any listeners.
3. **v0.5.0+ Mailable `Build(ctx)` signature:** When sending emails from a listener, remember that from `v0.5.0+` onwards, every Mailable's `Build(ctx context.Context) mail.Message` method requires a `ctx`.

## Try it Yourself

**Mini Challenge:** Create a `ParcelReturned` event in **DeshCourier** and make it implement the `Auditable` interface so that the existing `RecordAuditEntry` listener automatically logs return events as well. Then, write a test using `eventtest.New(client)`.

> **Hint:** Adding the `func (e ParcelReturned) AuditSummary() string` method will allow `laravel.Listen(RecordAuditEntry)` to receive this event automatically.

## Next Steps

Now that you have mastered events and queues, see how to automate recurring tasks (like COD reconciliation every night at 11 PM): [Task Scheduling in Laravel Go](/tracks/laravel-go/task-scheduling-in-laravel-go).
