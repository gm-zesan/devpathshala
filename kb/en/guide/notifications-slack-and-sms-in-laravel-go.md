---
id: "notifications-slack-and-sms-in-laravel-go"
slug: "notifications-slack-and-sms-in-laravel-go"
translation_key: "notifications-slack-and-sms-in-laravel-go"
title_bn: "Laravel Go-তে নোটিফিকেশন, Slack ও SMS: মাল্টি-চ্যানেল অ্যালার্ট গাইড"
title_en: "Notifications, Slack and SMS in Laravel Go: Multi-Channel Alerts Guide"
summary_bn: "Laravel Go (v0.7.0)-এ notification.Messages দিয়ে ইমেইল, Slack Block Kit (slack.Message/Header/Section) এবং SMS (sms.To/sms.Use/sms.Normalize) নোটিফিকেশন ও smstest টেস্টিং শেখো।"
content_type: "guide"
track: "laravel-go"
category: "notifications"
tags: ["notifications", "slack", "sms", "communication", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["sending-email-in-laravel-go", "queues-and-jobs-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Notifications"
    url: "https://laravel.com/go/docs/notifications"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Slack"
    url: "https://laravel.com/go/docs/slack"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - SMS"
    url: "https://laravel.com/go/docs/sms"
    kind: "official-docs"
locale: "en"
summary_en: "Send multi-channel alerts in Laravel Go (v0.7.0) with notification.Messages, Slack Block Kit (slack.Message, Header, Section), SMS delivery (sms.To, sms.Use, sms.Normalize), and smstest."
---

## What You Will Learn

- Writing a single notification struct with `Messages(ctx, user) (notification.Messages, error)` to fan out across Mail, Slack, and SMS.
- Formatting rich Slack Block Kit alerts with `slack.Header`, `slack.Section`, and `slack.Markdownf`.
- Normalizing phone numbers and sending SMS with `sms.Normalize`, `sms.To(...).Send(...)`, `sms.Use("alerts")`, and `smstest`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Channel / Feature | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Notification definition | `via()` + `toMail()` + `toSlack()` | `Messages(ctx, recipient) (notification.Messages, error)` |
| Slack Block Kit | `SlackMessage` | `slack.Message{Blocks: []slack.Block{...}}` |
| Direct SMS | Third-party channel | `sms.To(phone).Send(r, text)` |
| Named SMS sender | Custom driver | `sms.Use("alerts").To(phone).Send(ctx, text)` |
| Normalize phone | Manual parsing | `sms.Normalize(form.Phone)` |

## Multi-Channel Notification Flow

```mermaid
flowchart LR
    A["COD Settlement Completed"] --> B["notification.Messages"]
    B --> C["Mail Channel (Merchant Email)"]
    B --> D["Slack Channel (Ops Block Kit)"]
    B --> E["SMS Channel (Rider / Customer OTP)"]
```

## When to Use, When to Avoid

| Channel | When to Use | When to Avoid |
| --- | --- | --- |
| Email | Invoices, receipts, detailed summaries | Urgent 10-second OTPs or hub outage alerts |
| Slack (`slack.Message`) | Internal ops team, large COD payouts, failed webhook alerts | End-customer notifications |
| SMS (`sms.To`) | Delivery OTPs, rider pickup alerts | Marketing blasts or long messages (higher cost) |

## Step-by-Step Implementation

### 1. Multi-Channel Notification (`notification.Messages`)

```go
package notifications

import (
	"context"

	"go.laravel.com/notification"
	"go.laravel.com/slack"

	"app/models"
)

type CodDisbursed struct {
	Settlement models.CodSettlement
	HubName    string
}

func (n CodDisbursed) Messages(ctx context.Context, user *models.User) (notification.Messages, error) {
	return notification.Messages{
		Channels: []any{
			slack.Message{
				Text: slack.Markdownf("COD Settlement #%d disbursed for %s", n.Settlement.ID, n.HubName),
				Blocks: []slack.Block{
					slack.Header{Text: "COD Settlement Completed"},
					slack.Section{
						Text: slack.Markdownf("Disbursed settlement #%d at *%s*.", n.Settlement.ID, n.HubName),
					},
				},
			},
		},
	}, nil
}
```

### 2. SMS Normalization and Sending (`go.laravel.com/sms`)

Normalize phone numbers with `sms.Normalize` before sending, and select a dedicated sender with `sms.Use("alerts")`:

```go
phone, err := sms.Normalize(form.Phone)
if err != nil {
	return web.Fail(err)
}

if err := sms.Use("alerts").To(phone).Send(r, "Your DeshCourier parcel is out for delivery."); err != nil {
	return web.Fail(err)
}
```

## Production Gotchas and Debugging

- **Real SMS sent during tests:** Keep `SMS_SENDER=log` in `tests/tests.go` and assert with `smstest`.
- **Unnormalized phone numbers:** Mixing local `017...` and E.164 `+88017...` formats causes provider rejections; always call `sms.Normalize`.

> [!TIP]
> Override the caller ID per message by chaining `sms.To(phone).From("+880...").Send(r, text)`.

## Hands-On Mini Challenge

Build a `HighValueParcelAlert` notification for DeshCourier that posts a Slack Block Kit `slack.Header` + `slack.Section` whenever a COD parcel above 5,000 BDT is delivered, and sends a confirmation SMS via `sms.To`.

## Next Steps

- Push live updates to browser clients: [Broadcasting and WebSockets in Laravel Go](/laravel-go/broadcasting-and-websockets-in-laravel-go)
