---
id: "broadcasting-and-websockets-in-laravel-go"
slug: "broadcasting-and-websockets-in-laravel-go"
translation_key: "broadcasting-and-websockets-in-laravel-go"
title_bn: "Laravel Go-তে Broadcasting ও WebSockets (Reverb): রিয়েল-টাইম ট্র্যাকিং গাইড"
title_en: "Broadcasting and WebSockets (Reverb) in Laravel Go: Real-Time Tracking Guide"
summary_bn: "Laravel Go (v0.7.0)-এ go.laravel.com/broadcast দিয়ে ইভেন্ট ব্রডকাস্টিং (BroadcastOn, broadcast.Private), বিল্ট-ইন laravel reverb:start WebSocket সার্ভার এবং broadcasttest দিয়ে টেস্টিং শেখো।"
content_type: "guide"
track: "laravel-go"
category: "events"
tags: ["broadcasting", "websockets", "reverb", "realtime", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["events-and-listeners-in-laravel-go", "authentication-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Broadcasting"
    url: "https://laravel.com/go/docs/broadcasting"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - WebSockets"
    url: "https://laravel.com/go/docs/websockets"
    kind: "official-docs"
locale: "bn"
---

## কী শিখবে

- ইভেন্ট স্ট্রাক্টে `BroadcastOn() []broadcast.Channel` ইমপ্লিমেন্ট করে রিয়েল-টাইম ইভেন্ট ব্রডকাস্ট করা।
- `broadcast.Private` চ্যানেল দিয়ে শুধু অনুমোদিত মার্চেন্ট বা রাইডারকে লাইভ পার্সেল আপডেট পাঠানো।
- বিল্ট-ইন `laravel reverb:start` WebSocket সার্ভার লোকাল ও প্রোডাকশনে কনফিগার ও রান করা।
- `go.laravel.com/broadcasttest` ও `BROADCAST_CONNECTION=discard` দিয়ে টেস্টে ব্রডকাস্ট যাচাই করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| রিয়েল-টাইম কনসেপ্ট | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| ব্রডকাস্ট ইভেন্ট | `implements ShouldBroadcast` | `BroadcastOn() []broadcast.Channel` মেথড |
| প্রাইভেট চ্যানেল | `new PrivateChannel("parcels.$id")` | `broadcast.Private(fmt.Sprintf("parcels.%d", id))` |
| WebSocket সার্ভার | `php artisan reverb:start` | `laravel reverb:start` |
| টেস্টে ব্রডকাস্ট বন্ধ | `BROADCAST_CONNECTION=null` | `BROADCAST_CONNECTION=discard` + `broadcasttest` |

## রিয়েল-টাইম WebSocket ব্রডকাস্ট ফ্লো

```mermaid
flowchart LR
    A["Rider স্ক্যান করে Parcel"] --> B["ParcelScanned Event Dispatch"]
    B --> C["BroadcastOn() -> broadcast.Private(parcels.42)"]
    C --> D["Reverb WebSocket Server (laravel reverb:start)"]
    D --> E["Merchant Dashboard লাইভ আপডেট পায়"]
```

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| Private Channel (`broadcast.Private`) | মার্চেন্টের নিজস্ব পার্সেল স্ট্যাটাস বা COD পেআউট আপডেট | পাবলিক হোমপেজের সাধারণ কাউন্টারে |
| Built-in Reverb (`laravel reverb:start`) | নিজস্ব সার্ভার বা Laravel Cloud-এ কম ল্যাটেন্সির WebSocket | সিম্পল ৫ মিনিট পরপর আপডেট হওয়া রিপোর্টে (ওখানে সাধারণ পোলিং যথেষ্ট) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. ইভেন্টে `BroadcastOn()` যোগ করা

```go
package events

import (
	"fmt"

	"go.laravel.com/broadcast"
)

type ParcelScanned struct {
	ParcelID   int64  `json:"parcel_id"`
	MerchantID int64  `json:"merchant_id"`
	HubName    string `json:"hub_name"`
}

func (e ParcelScanned) BroadcastOn() []broadcast.Channel {
	return []broadcast.Channel{
		broadcast.Private(fmt.Sprintf("parcels.%d", e.ParcelID)),
		broadcast.Private(fmt.Sprintf("merchants.%d", e.MerchantID)),
	}
}
```

### ২. বিল্ট-ইন Reverb WebSocket সার্ভার চালানো

লোকাল বা প্রোডাকশনে রিভার্স প্রক্সির (Nginx/Caddy) পেছনে Reverb চালানোর কমান্ড:

```bash
laravel reverb:start
laravel reverb:start --host=127.0.0.1 --port=9000 --path=/reverb
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **প্রাইভেট চ্যানেলে ডেটা লিক:** চ্যানেল অথরাইজেশন ছাড়া প্রাইভেট ডেটা পাবলিক চ্যানেলে ব্রডকাস্ট কোরো না।
- **রিভার্স প্রক্সি আপগ্রেড হেডার:** Nginx বা Caddy-তে `Upgrade` ও `Connection: upgrade` হেডার ফরওয়ার্ড না করলে WebSocket হ্যান্ডশেক 400/502 দিয়ে ফেইল হবে।

> [!TIP]
> ডেভেলপমেন্টে কানেকশন ও সাবস্ক্রিপশন ফ্রেম দেখতে `laravel reverb:start --debug` চালাও।

## নিজে চেষ্টা করো

DeshCourier-এর `RiderAssigned` ইভেন্টে `BroadcastOn()` যোগ করো যাতে `merchants.{id}` প্রাইভেট চ্যানেলে রাইডারের নাম ও ফোন নম্বর রিয়েল-টাইমে ব্রডকাস্ট হয়।

## পরবর্তী ধাপ

- দীর্ঘমেয়াদী মাল্টি-স্টেপ অর্কেস্ট্রেশন শিখতে পড়ো: [Laravel Go-তে Durable Workflows](/laravel-go/durable-workflows-in-laravel-go)
