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
locale: "bn"
---

## কী শিখবে

- একটি নোটিফিকেশন স্ট্রাক্টে `Messages(ctx, user) (notification.Messages, error)` লিখে একসাথে Mail, Slack ও SMS পাঠানো।
- `go.laravel.com/slack` দিয়ে স্ট্রাকচার্ড Slack Block Kit (`slack.Header`, `slack.Section`, `slack.Markdownf`) অ্যালার্ট বানানো।
- `go.laravel.com/sms` দিয়ে `sms.Normalize`, `sms.To(...).Send(...)`, `sms.Use("alerts")` ও `smstest` দিয়ে SMS পাঠানো ও টেস্ট করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| চ্যানেল / ফিচার | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| নোটিফিকেশন সংজ্ঞা | `via()` + `toMail()` + `toSlack()` | `Messages(ctx, recipient) (notification.Messages, error)` |
| Slack Block Kit | `SlackMessage` | `slack.Message{Blocks: []slack.Block{...}}` |
| সরাসরি SMS | থার্ড-পার্টি চ্যানেল | `sms.To(phone).Send(r, text)` |
| নির্দিষ্ট SMS সেন্ডার | কাস্টম ড্রাইভার | `sms.Use("alerts").To(phone).Send(ctx, text)` |
| ফোন নম্বর নরমালাইজ | ম্যানুয়াল পার্সিং | `sms.Normalize(form.Phone)` |

## মাল্টি-চ্যানেল নোটিফিকেশন ফ্লো

```mermaid
flowchart LR
    A["COD Settlement Completed"] --> B["notification.Messages"]
    B --> C["Mail Channel (Merchant Email)"]
    B --> D["Slack Channel (Ops Block Kit)"]
    B --> E["SMS Channel (Rider / Customer OTP)"]
```

## কখন ব্যবহার করবে, কখন করবে না

| চ্যানেল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| Email | ইনভয়েস, রসিদ, লম্বা সামারি | জরুরি ১০ সেকেন্ডের OTP বা হাব অ্যালার্টে |
| Slack (`slack.Message`) | ইন্টারনাল অপ্স টিম, বড় COD পেআউট অ্যালার্ট, ফেইল্ড ওয়েবহুক | সাধারণ কাস্টমার নোটিফিকেশনে |
| SMS (`sms.To`) | ডেলিভারি OTP, রাইডার পিকআপ অ্যালার্ট | মার্কেটিং বা দীর্ঘ মেসেজে (খরচ বেশি) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. মাল্টি-চ্যানেল নোটিফিকেশন (`notification.Messages`)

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

### ২. SMS নরমালাইজেশন ও সেন্ডিং (`go.laravel.com/sms`)

ডেলিভারি OTP পাঠানোর আগে `sms.Normalize` দিয়ে ফোন নম্বর ফরম্যাট ঠিক করে নাও, এবং হাই-প্রায়োরিটি অ্যালার্টের জন্য `sms.Use("alerts")` ব্যবহার করো:

```go
phone, err := sms.Normalize(form.Phone)
if err != nil {
	return web.Fail(err)
}

if err := sms.Use("alerts").To(phone).Send(r, "Your DeshCourier parcel is out for delivery."); err != nil {
	return web.Fail(err)
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **টেস্টে আসল SMS চলে যাওয়া:** `tests/tests.go`-এ `SMS_SENDER=log` সেট রাখো এবং `smstest` ব্যবহার করো।
- **নরমালাইজ না করে নম্বর পাঠানো:** বাংলাদেশের নম্বরে `017...` আর `+88017...` মিক্সড থাকলে প্রোভাইডার রিজেক্ট করতে পারে; সবসময় `sms.Normalize` ব্যবহার করো।

> [!TIP]
> কলার আইডি বা আলাদা সেন্ডার নম্বর দিতে চাইলে `sms.To(phone).From("+880...").Send(r, text)` চেইন করা যায়।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য `HighValueParcelAlert` নোটিফিকেশন লেখো যেটি ৫,০০০ টাকার বেশি COD পার্সেল ডেলিভারি হলে Slack-এ `slack.Header` ও `slack.Section` পাঠাবে এবং কাস্টমারকে `sms.To` দিয়ে কনফার্মেশন SMS দেবে।

## পরবর্তী ধাপ

- রিয়েল-টাইম ব্রাউজার আপডেট পাঠাতে পড়ো: [Laravel Go-তে Broadcasting ও WebSockets](/laravel-go/broadcasting-and-websockets-in-laravel-go)
