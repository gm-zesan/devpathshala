---
id: "events-and-listeners-in-laravel-go"
slug: "events-and-listeners-in-laravel-go"
locale: "bn"
translation_key: "events-and-listeners-in-laravel-go"
title_bn: "Laravel Go-তে Events ও Listeners: স্ট্রাক্ট, ফাংশন, কিউ ও ট্রানজ্যাকশন"
title_en: "Events and Listeners in Laravel Go: Structs, Functions, Queued Listeners and Transactions"
summary_bn: "Laravel Go (v0.7.0)-এ প্লেইন স্ট্রাক্ট ইভেন্ট, ফাংশন লিসেনার, ইন্টারফেস-ভিত্তিক মাল্টি-ইভেন্ট অডিট লগ, laravel.ListenQueued, Debouncing, ট্রানজ্যাকশন-সেফ ডিসপ্যাচ এবং eventtest দিয়ে টেস্টিং শেখো।"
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

# Laravel Go-তে Events ও Listeners: স্ট্রাক্ট, ফাংশন, কিউ ও ট্রানজ্যাকশন

**DeshCourier**-এ একজন রাইডার যখন কাস্টমারের হাতে পার্সেল তুলে দিয়ে "Delivered" বাটনে চাপ দেয়, তখন একসাথে অনেক কাজ হতে হয়: কাস্টমারকে ইমেইল/SMS রিসিপ্ট পাঠানো, মার্চেন্টের ড্যাশবোর্ডে COD ব্যালেন্স আপডেট করা, আর সিকিউরিটি অডিট লগ লেখা। সব কিছু একই হ্যান্ডলারে লিখলে কোড দ্রুত জট পাকিয়ে যায়।

Laravel Go-তে **Events** হলো সাধারণ Go struct (কোনো এক্সট্রা মেথড বা ট্যাগ লাগে না), আর **Listeners** হলো সাধারণ Go ফাংশন। সবচেয়ে বড় সুবিধা হলো, ডেটাবেস ট্রানজ্যাকশনের ভেতর ইভেন্ট ডিসপ্যাচ করলে ট্রানজ্যাকশন commit হওয়ার আগ পর্যন্ত কোনো লিসেনার চলে না!

## কী শিখবে

- `events/` প্যাকেজে ক্লিন Go struct ইভেন্ট তৈরি ও `event.Dispatch(ctx, ...)` দিয়ে ডিসপ্যাচ।
- `listeners.All`-এ `laravel.Listen` ও `laravel.ListenQueued` দিয়ে সিঙ্ক ও কিউড লিসেনার রেজিস্ট্রেশন।
- Go ইন্টারফেস ব্যবহার করে একটি লিসেনার দিয়ে একাধিক ইভেন্টের অডিট লগ তৈরি করা।
- `DebounceFor` + `DebounceID()` দিয়ে বারবার ফায়ার হওয়া ইভেন্ট ডিবউন্স করা।
- `db.Transaction`-এর সাথে ইভেন্টের আচরণ এবং `eventtest.New` দিয়ে ফিচার টেস্টিং।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| Laravel PHP | Laravel Go (`v0.7.0`) |
| --- | --- |
| `php artisan make:event ParcelDelivered` | `events/parcel_delivered.go` (সাধারণ Go struct) |
| `class SendReceipt { public function handle($e) }` | `func SendReceipt(ctx context.Context, e events.ParcelDelivered) error` |
| `EventServiceProvider` / auto-discovery | `listeners.All = []laravel.Listener{ laravel.Listen(fn) }` |
| `implements ShouldQueue` লিসেনার | জব স্ট্রাক্ট + বিল্ডার ফাংশন + `laravel.ListenQueued(QueueFn)` |
| `ParcelDelivered::dispatch($parcel)` | `event.Dispatch(ctx, events.ParcelDelivered{...})` |
| `Event::fake()` | `dispatched := eventtest.New(client)` + `dispatched.AssertDispatched[T]()` |

পাশাপাশি ডিসপ্যাচ দেখো:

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

## ইভেন্ট ও ট্রানজ্যাকশন ফ্লো (Mermaid ডায়াগ্রাম)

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

## কখন ব্যবহার করবে, কখন করবে না

| প্যাটার্ন | কখন বেছে নেবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| **Direct Function Call** | কোর বিজনেস লজিক, যেটা ফেল করলে ট্রানজ্যাকশনই রোলব্যাক হতে হবে | অনেকগুলো স্বাধীন সাইড-ইফেক্ট থাকলে |
| **Sync Event Listener** | হালকা ইন-মেমরি বা ফাস্ট অডিট লগ, যা রেসপন্সের আগেই শেষ হওয়া দরকার | ইমেইল/SMS/থার্ড-পার্টি API কল (এগুলো রেসপন্স ধীর করবে) |
| **Queued Listener (`ListenQueued`)** | ইমেইল, ওয়েবহুক, অ্যানালিটিক্স, ডিবউন্সড নোটিফিকেশন | তাৎক্ষণিক UI রেসপন্সের জন্য প্রয়োজনীয় ডেটা তৈরিতে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. ইভেন্ট স্ট্রাক্ট ডিফাইন করা

ইভেন্টে কখনো `*web.Request` রাখবে না; শুধু দরকারি ID আর ভ্যালু কপি করে রাখো, যাতে CLI কমান্ড, ওয়ার্কার বা টেস্ট যেকোনো জায়গা থেকে ডিসপ্যাচ করা যায়:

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

### ২. সিঙ্ক লিসেনার ও ইন্টারফেস-ভিত্তিক মাল্টি-ইভেন্ট অডিট

একটি সাধারণ ফাংশনই লিসেনার হিসেবে কাজ করে:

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

// যেকোনো ইভেন্ট যেটা Auditable ইন্টারফেস ইমপ্লিমেন্ট করে, সেটাই এখানে আসবে!
func RecordAuditEntry(ctx context.Context, e Auditable) error {
	slog.InfoContext(ctx, "Audit log", "summary", e.AuditSummary())
	return nil
}
```

### ৩. কিউড লিসেনার ও Debouncing

ধরো কোনো মার্চেন্ট ১ মিনিটের ভেতর নিজের প্রোফাইল বা পিকআপ ঠিকানা ৫ বার এডিট করল। তাকে ৫টা ইমেইল না পাঠিয়ে মাত্র ১টা কনফার্মেশন ইমেইল পাঠাতে `DebounceFor` এবং `DebounceID()` ব্যবহার করো:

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

### ৪. `listeners.All`-এ রেজিস্টার করা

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
> ইভেন্ট ডিসপ্যাচ করার আগে যদি ভারী ডেটাবেস কোয়েরি করতে হয় শুধু লিসেনারের জন্য, তবে আগে `if event.HasListeners[events.ParcelDelivered](ctx)` চেক করে নাও। লিসেনার না থাকলে অযথা কোয়েরিই চলবে না!

### ৫. ট্রানজ্যাকশনের ভেতর নিরাপদ ডিসপ্যাচ

```go
// store/parcels.go
func MarkDelivered(ctx context.Context, parcel *models.Parcel, merchantEmail string) error {
	return db.Transaction(ctx, func(ctx context.Context) error {
		parcel.Status = "delivered"
		if err := model.Save(ctx, parcel); err != nil {
			return err
		}

		// Commit সফল হলেই কেবল লিসেনারগুলো চলবে
		return event.Dispatch(ctx, events.ParcelDelivered{
			ParcelID:      parcel.ID,
			TrackingCode:  parcel.TrackingCode,
			MerchantEmail: merchantEmail,
			CodAmount:     parcel.CodAmount,
		})
	})
}
```

### ৬. `eventtest.New` দিয়ে ফিচার টেস্ট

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

## প্রোডাকশন গটচা ও ডিবাগিং

1. **সিঙ্ক লিসেনারের এরর পরের লিসেনার থামিয়ে দেয়:** লিসেনারগুলো `listeners.All`-এর ক্রম অনুযায়ী একটার পর একটা চলে। কোনো সিঙ্ক লিসেনার এরর রিটার্ন করলে `event.Dispatch` সেখানেই থেমে ওই এরর ফেরত দেয়। নন-ক্রিটিক্যাল সাইড-ইফেক্ট সবসময় `laravel.ListenQueued` দিয়ে কিউতে পাঠাও।
2. **লিসেনার রেজিস্টার করতে ভুলে যাওয়া:** PHP-র মতো অটো-ডিসকভারি নেই; `listeners.All`-এ `laravel.Listen(...)` বা `laravel.ListenQueued(...)` না দিলে ইভেন্ট নীরবে কোনো লিসেনার ছাড়াই শেষ হবে।
3. **v0.5.0+ Mailable `Build(ctx)` সিগনেচার:** লিসেনার থেকে ইমেইল পাঠাতে গেলে মনে রাখবে `v0.5.0+` থেকে প্রতিটি Mailable-এর `Build(ctx context.Context) mail.Message` মেথড `ctx` নেয়।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ:** **DeshCourier**-এ `ParcelReturned` ইভেন্ট তৈরি করো এবং সেটিকে `Auditable` ইন্টারফেস ইমপ্লিমেন্ট করাও যাতে বিদ্যমান `RecordAuditEntry` লিসেনার নিজে থেকেই রিটার্ন ইভেন্টও লগ করে। তারপর `eventtest.New(client)` দিয়ে টেস্ট লেখো।

> **হিন্ট:** `func (e ParcelReturned) AuditSummary() string` মেথড যোগ করলেই `laravel.Listen(RecordAuditEntry)` অটোমেটিক এই ইভেন্ট রিসিভ করবে।

## পরবর্তী ধাপ

ইভেন্ট ও কিউ শেখা শেষ, এবার রিকারিং কাজগুলো (যেমন প্রতি রাত ১১টায় COD রিকনসিলিয়েশন) কীভাবে অটোমেট করবে তা দেখো: [Task Scheduling in Laravel Go](/tracks/laravel-go/task-scheduling-in-laravel-go)।
