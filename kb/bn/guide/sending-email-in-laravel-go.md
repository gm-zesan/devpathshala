---
id: "sending-email-in-laravel-go"
slug: "sending-email-in-laravel-go"
translation_key: "sending-email-in-laravel-go"
title_bn: "Laravel Go-তে ইমেইল পাঠানো: Mailables, Views, Queueing, Attachments ও mailtest"
title_en: "Sending Email in Laravel Go: Mailables, Views, Queueing, Attachments and mailtest"
summary_bn: "Laravel Go (v0.7.0)-এ mail.Message, Mailable স্ট্রাক্ট, রেসপন্সিভ mail::layout কম্পোনেন্ট, অ্যাটাচমেন্ট, ব্যাকগ্রাউন্ড কিউ রিট্রাই (MAIL_TRIES/MAIL_BACKOFF) এবং mailtest দিয়ে ইমেইল টেস্ট করা শেখো।"
content_type: "guide"
track: "laravel-go"
category: "mail"
tags: ["mail", "email", "queues", "mailtest", "laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["routing-and-handlers-in-laravel-go", "queues-and-jobs-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Mail"
    url: "https://laravel.com/go/docs/mail"
    kind: "official-docs"
locale: "bn"
---

## কী শিখবে

- `Build(ctx context.Context) mail.Message` মেথড দিয়ে টাইপ-সেফ Mailable স্ট্রাক্ট তৈরি করা।
- `mail::layout`, `mail::panel` এবং `mail::button` দিয়ে রেসপন্সিভ HTML + অটো-জেনারেটেড প্লেইন-টেক্সট ইমেইল টেমপ্লেট বানানো।
- `mail.To(...).Queue(r, m)`, `Delay`, `Tries`, `Backoff` এবং `mail.AttachData` দিয়ে প্রোডাকশন-রেডি ইমেইল ডেলিভারি।
- `mailtest.New(client)` দিয়ে আসল SMTP হিট না করেই `AssertSent` ও `AssertQueued` টেস্ট লেখা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| কাজের ধরন | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Mailable সংজ্ঞা | `class ParcelShipped extends Mailable` | স্ট্রাক্ট + `Build(ctx) mail.Message` |
| সরাসরি পাঠানো | `Mail::to($u)->send(new ParcelShipped($p))` | `mail.To(u).Send(r, mails.ParcelShipped{Parcel: p})` |
| কিউয়ে পাঠানো | `Mail::to($u)->queue(...)` | `mail.To(u).Queue(r, mails.ParcelShipped{Parcel: p})` |
| ইন-মেমোরি অ্যাটাচমেন্ট | `Attachment::fromData(...)` | `mail.AttachData(pdfBytes, "Invoice.pdf")` |
| রেসপন্সিভ লেআউট | Blade Markdown Mailables | `{{template "mail::layout" .}}` + `mail::button` |
| টেস্টে ফেক | `Mail::fake()` | `emails := mailtest.New(client)` |

## ইমেইল রেন্ডারিং ও কিউ ডেলিভারি ফ্লো

```mermaid
flowchart LR
    A["Handler: mail.To(merchant).Queue(r, m)"] --> B["m.Build(ctx) -> mail.Message"]
    B --> C["html/template রেন্ডার (HTML + Auto Plain Text)"]
    C --> D["Queue Job (MAIL_TRIES / MAIL_BACKOFF)"]
    D --> E{"SMTP / Resend / SES"}
    E -->|"সফল"| F["ইমেইল ডেলিভার্ড"]
    E -->|"ফেইল"| G["Backoff শেষে Retry -> Failed Jobs"]
```

## কখন ব্যবহার করবে, কখন করবে না

| পদ্ধতি | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `Send` (সিঙ্ক্রোনাস) | CLI কমান্ড, জব ওয়ার্কারের ভেতর, বা ইমিডিয়েট OTP | ওয়েব হ্যান্ডলারে যেখানে SMTP ল্যাটেন্সি রেসপন্স ধীর করবে |
| `Queue` (অ্যাসিঙ্ক) | শিপমেন্ট অ্যালার্ট, ইনভয়েস, ওয়েলকাম মেইল | যখন সেন্ড করার সময়ের লাইভ DB ডেটা দরকার (তখন নিজস্ব Job ব্যবহার করো) |
| নিজস্ব Job + `Send` | ২ ঘন্টা পরে পাঠাতে হবে এবং তখনকার লেটেস্ট পার্সেল স্ট্যাটাস দেখাতে হবে | সিম্পল স্ট্যাটিক নোটিফিকেশনে বাড়তি বয়লারপ্লেট এড়াতে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. মেইলার ও রিট্রাই কনফিগারেশন

`.env`-এ SMTP, Resend বা Amazon SES মেইলার বেছে নাও। প্রোডাকশনে মেইল প্রোভাইডার সাময়িকভাবে ডাউন থাকলে রিট্রাই বাড়াতে `MAIL_TRIES` ও `MAIL_BACKOFF` সেট করো:

```ini
MAIL_MAILER=resend
MAIL_FROM_ADDRESS=noreply@deshcourier.com
MAIL_FROM_NAME="DeshCourier"
MAIL_TRIES=8
MAIL_BACKOFF=10,60,600
```

### ২. DeshCourier-এর জন্য Mailable স্ট্রাক্ট লেখা

`mails/` প্যাকেজে প্রতিটি ইমেইলের জন্য একটি স্ট্রাক্ট বানাও যার `Build(ctx context.Context) mail.Message` মেথড থাকবে। ইনভয়েস PDF থাকলে `mail.AttachData` দিয়ে যোগ করা যায়:

```go
// mails/cod_settled.go
package mails

import (
	"context"
	"fmt"

	"go.laravel.com/mail"

	"app/models"
)

type CodSettled struct {
	Settlement models.CodSettlement
	Merchant   models.Merchant
	InvoicePDF []byte
}

func (m CodSettled) Build(ctx context.Context) mail.Message {
	msg := mail.Message{
		Subject: fmt.Sprintf("COD Settlement #%d Completed", m.Settlement.ID),
		View:    "mails.cod-settled",
		Data:    m,
	}
	if len(m.InvoicePDF) > 0 {
		msg.Attachments = []mail.Attachment{
			mail.AttachData(m.InvoicePDF, fmt.Sprintf("COD-Settlement-%d.pdf", m.Settlement.ID)),
		}
	}
	return msg
}
```

### ৩. `mail::layout` দিয়ে রেসপন্সিভ ইমেইল ভিউ

`resources/views/mails/cod-settled.html` ফাইলে Laravel Go-র বিল্ট-ইন `mail::layout`, `mail::panel` ও `mail::button` ব্যবহার করো। ফ্রেমওয়ার্ক নিজে থেকেই এর সমতুল্য প্লেইন-টেক্সট ভার্সন তৈরি করে:

```html
<!-- resources/views/mails/cod-settled.html -->
{{template "mail::layout" .}}

{{define "content"}}
<h1>COD Settlement Completed</h1>
<p>
    Hello {{.Merchant.Name}}, settlement #{{.Settlement.ID}} has been processed
    and disbursed to your payout account.
</p>

{{template "mail::panel" (render "summary" .)}}

{{template "mail::button" (dict
    "Label" "View Settlement"
    "URL" (route "settlements.show" "settlement" .Settlement.ID)
)}}
{{end}}

{{define "summary"}}<strong>Amount</strong><br>{{.Settlement.TotalAmount}} BDT{{end}}
```

> [!NOTE]
> মেইল ভিউ রিকোয়েস্ট ছাড়াই রেন্ডার হয় (কারণ কিউ ওয়ার্কার বা CLI থেকেও চলতে পারে)। তাই `route`, `url` ও `config` কাজ করবে, কিন্তু `old`, `csrfField` বা `session` ব্যবহার করলে রেন্ডার ফেইল হবে।

### ৪. হ্যান্ডলার থেকে কিউয়ে ইমেইল পাঠানো

```go
err := mail.To(mail.Addr(merchant.Email)).
	OnQueue("mail").
	Tries(5).
	Backoff(30*time.Second, 5*time.Minute).
	Queue(r, mails.CodSettled{
		Settlement: settlement,
		Merchant:   merchant,
		InvoicePDF: pdfBytes,
	})
if err != nil {
	return web.Fail(err)
}
```

### ৫. `mailtest` দিয়ে ইমেইল টেস্ট করা

```go
package feature_test

import (
	"testing"

	"go.laravel.com/mail"
	"go.laravel.com/mailtest"

	"app/mails"
	"app/tests"
)

func TestCodSettlementQueuesEmail(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)

	client.Post("/settlements/42/complete", nil).AssertOK()

	emails.AssertQueued(func(m mails.CodSettled, email mail.QueuedEmail) bool {
		return m.Settlement.ID == 42 &&
			email.HasTo("merchant@deshcourier.com") &&
			email.Queue == "mail"
	})
}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **Delayed মেইলে পুরনো ডেটা:** `Queue` কল করার মুহূর্তেই মেইলের কনটেন্ট ফিক্স হয়ে যায়। যদি ২ ঘন্টা পর পাঠানোর সময় লাইভ স্ট্যাটাস দেখাতে চাও, তবে নিজস্ব কিউ জব ডিসপ্যাচ করে তার ভেতর থেকে `mail.To(...).Send(ctx, ...)` কল করো।
- **`APP_URL` ভুল থাকা:** মেইল ভিউয়ের `route` ও `url` হেল্পার `APP_URL` থেকে লিংক বানায়। প্রোডাকশনে `APP_URL=http://localhost:8000` রয়ে গেলে ইমেইলের বাটন ভাঙা লিংকে যাবে।
- **লোকাল ডেভে আসল মেইল চলে যাওয়া:** লোকালে `.env`-এ `MAIL_MAILER=log` রাখো যাতে টেস্ট করতে গিয়ে আসল মার্চেন্টের কাছে ইমেইল না যায়।

> [!TIP]
> কাস্টম হেল্পার ছাড়াও এক লাইনের অপ্স অ্যালার্ট পাঠাতে সরাসরি `mail.To(mail.Addr("ops@deshcourier.com")).Send(ctx, mail.Message{Subject: "...", Text: "..."})` ব্যবহার করা যায়।

## নিজে চেষ্টা করো

DeshCourier-এর জন্য `mails.ParcelDelivered` Mailable বানাও যেটি `mails.parcel-delivered` ভিউ রেন্ডার করবে এবং `mail::button` দিয়ে ট্র্যাকিং লিংক দেখাবে। এরপর `mailtest.New(client)` দিয়ে `AssertQueued` টেস্ট লেখো যাতে সাবজেক্ট ও প্রাপক যাচাই হয়।

## পরবর্তী ধাপ

- ব্যাকগ্রাউন্ড ওয়ার্কার ও রিট্রাই স্ট্র্যাটেজি শিখতে পড়ো: [Laravel Go-তে কিউ ও জবস](/laravel-go/queues-and-jobs-in-laravel-go)
- পুরো অ্যাপ টেস্ট করার গাইড পড়ো: [Laravel Go-তে টেস্টিং, ফ্যাক্টরি ও সিডিং](/laravel-go/testing-in-laravel-go)
