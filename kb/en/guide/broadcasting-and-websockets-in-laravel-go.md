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
locale: "en"
summary_en: "Build real-time features in Laravel Go (v0.7.0) with go.laravel.com/broadcast (BroadcastOn, broadcast.Private), the built-in laravel reverb:start WebSocket server, and broadcasttest."
---

## What You Will Learn

- Implementing `BroadcastOn() []broadcast.Channel` on event structs to push real-time updates.
- Scoping live parcel updates to authorized merchants with `broadcast.Private`.
- Running and configuring the built-in `laravel reverb:start` WebSocket server locally and in production.
- Testing broadcasts cleanly with `go.laravel.com/broadcasttest` and `BROADCAST_CONNECTION=discard`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Real-Time Concept | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Broadcast event | `implements ShouldBroadcast` | `BroadcastOn() []broadcast.Channel` method |
| Private channel | `new PrivateChannel("parcels.$id")` | `broadcast.Private(fmt.Sprintf("parcels.%d", id))` |
| WebSocket server | `php artisan reverb:start` | `laravel reverb:start` |
| Disable in tests | `BROADCAST_CONNECTION=null` | `BROADCAST_CONNECTION=discard` + `broadcasttest` |

## Real-Time WebSocket Broadcast Flow

```mermaid
flowchart LR
    A["Rider scans Parcel"] --> B["Dispatch ParcelScanned Event"]
    B --> C["BroadcastOn() -> broadcast.Private(parcels.42)"]
    C --> D["Reverb WebSocket Server (laravel reverb:start)"]
    D --> E["Merchant Dashboard updates live"]
```

## When to Use, When to Avoid

| Tool | When to Use | When to Avoid |
| --- | --- | --- |
| Private Channel (`broadcast.Private`) | Merchant-specific parcel status or COD payout updates | Public homepage counters anyone can see |
| Built-in Reverb (`laravel reverb:start`) | Low-latency WebSockets on your own VPS or Laravel Cloud | Reports that only refresh every 5 minutes (plain polling is simpler) |

## Step-by-Step Implementation

### 1. Adding `BroadcastOn()` to an Event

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

### 2. Running the Built-In Reverb WebSocket Server

Start Reverb locally or behind Nginx/Caddy in production:

```bash
laravel reverb:start
laravel reverb:start --host=127.0.0.1 --port=9000 --path=/reverb
```

## Production Gotchas and Debugging

- **Leaking private data:** Never broadcast merchant-private data on public channels; always use `broadcast.Private`.
- **Missing reverse-proxy upgrade headers:** Ensure Nginx/Caddy forwards `Upgrade` and `Connection: upgrade` headers or WebSocket handshakes will fail.

> [!TIP]
> Pass `--debug` (`laravel reverb:start --debug`) during local development to inspect live WebSocket connections and channel subscriptions.

## Hands-On Mini Challenge

Add `BroadcastOn()` to DeshCourier's `RiderAssigned` event so the merchant's `merchants.{id}` private channel receives live rider assignment updates.

## Next Steps

- Orchestrate durable multi-day flows: [Durable Workflows in Laravel Go](/laravel-go/durable-workflows-in-laravel-go)
