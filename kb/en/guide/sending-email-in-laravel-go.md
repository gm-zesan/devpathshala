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
locale: "en"
summary_en: "Learn how to send and queue emails in Laravel Go (v0.7.0) with typed mailables, responsive mail::layout components, attachments, MAIL_TRIES/MAIL_BACKOFF retries, and mailtest assertions."
---

## What You Will Learn

- Building type-safe Mailable structs with `Build(ctx context.Context) mail.Message`.
- Creating responsive HTML emails with auto-generated plain text using `mail::layout`, `mail::panel`, and `mail::button`.
- Production-ready queued delivery with `mail.To(...).Queue(r, m)`, `Delay`, `Tries`, `Backoff`, and `mail.AttachData`.
- Testing emails without hitting SMTP using `mailtest.New(client)`, `AssertSent`, and `AssertQueued`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Task | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Mailable definition | `class ParcelShipped extends Mailable` | Struct + `Build(ctx) mail.Message` |
| Send immediately | `Mail::to($u)->send(new ParcelShipped($p))` | `mail.To(u).Send(r, mails.ParcelShipped{Parcel: p})` |
| Queue email | `Mail::to($u)->queue(...)` | `mail.To(u).Queue(r, mails.ParcelShipped{Parcel: p})` |
| In-memory attachment | `Attachment::fromData(...)` | `mail.AttachData(pdfBytes, "Invoice.pdf")` |
| Responsive layout | Blade Markdown Mailables | `{{template "mail::layout" .}}` + `mail::button` |
| Test fake | `Mail::fake()` | `emails := mailtest.New(client)` |

## Email Rendering and Queue Delivery Flow

```mermaid
flowchart LR
    A["Handler: mail.To(merchant).Queue(r, m)"] --> B["m.Build(ctx) -> mail.Message"]
    B --> C["Render html/template (HTML + Auto Plain Text)"]
    C --> D["Queue Job (MAIL_TRIES / MAIL_BACKOFF)"]
    D --> E{"SMTP / Resend / SES"}
    E -->|"Success"| F["Email Delivered"]
    E -->|"Failure"| G["Retry after Backoff -> Failed Jobs"]
```

## When to Use, When to Avoid

| Approach | When to Use | When to Avoid |
| --- | --- | --- |
| `Send` (synchronous) | CLI commands, inside queue workers, or immediate OTPs | Web handlers where SMTP latency slows down responses |
| `Queue` (async) | Shipment alerts, invoices, welcome emails | When you need fresh DB state at send time (use a custom Job instead) |
| Custom Job + `Send` | Delayed emails that must show the latest parcel status at send time | Simple static notifications where extra boilerplate is unnecessary |

## Step-by-Step Implementation

### 1. Configuring Mailers and Retries

Choose SMTP, Resend, or Amazon SES in `.env`. Set `MAIL_TRIES` and `MAIL_BACKOFF` so temporary provider outages retry gracefully:

```ini
MAIL_MAILER=resend
MAIL_FROM_ADDRESS=noreply@deshcourier.com
MAIL_FROM_NAME="DeshCourier"
MAIL_TRIES=8
MAIL_BACKOFF=10,60,600
```

### 2. Writing a Mailable Struct for DeshCourier

Define each email type in your `mails/` package with a `Build(ctx context.Context) mail.Message` method. Attach generated PDFs using `mail.AttachData`:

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

### 3. Responsive Email View with `mail::layout`

Use Laravel Go's built-in `mail::layout`, `mail::panel`, and `mail::button` in `resources/views/mails/cod-settled.html`. The framework automatically generates a matching plain-text version:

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
> Mail views render without an HTTP request (because they can run from workers or CLI commands). `route`, `url`, and `config` work using `APP_URL`, but request-bound helpers like `old`, `csrfField`, or `session` fail the render.

### 4. Queueing Email from a Handler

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

### 5. Testing Email with `mailtest`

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

## Production Gotchas and Debugging

- **Stale data in delayed emails:** Content is frozen at the moment you call `Queue`. If a delayed email must reflect live database state at send time, dispatch a custom queue job that loads fresh models and calls `mail.To(...).Send(ctx, ...)`.
- **Wrong `APP_URL`:** `route` and `url` inside mail views prepend `APP_URL`. Leaving `http://localhost:8000` in production breaks every email CTA button.
- **Accidental real sends in local dev:** Keep `MAIL_MAILER=log` in local `.env` so testing never emails real merchants.

> [!TIP]
> For quick operational alerts without defining a mailable struct, call `mail.To(mail.Addr("ops@deshcourier.com")).Send(ctx, mail.Message{Subject: "...", Text: "..."})` directly.

## Hands-On Mini Challenge

Create a `mails.ParcelDelivered` mailable for DeshCourier that renders `mails.parcel-delivered` with a `mail::button` tracking link. Then write a `mailtest.New(client)` test using `AssertQueued` to verify the subject and recipient.

## Next Steps

- Learn background workers and retry strategies: [Queues and Jobs in Laravel Go](/laravel-go/queues-and-jobs-in-laravel-go)
- Master full application testing: [Testing, Factories and Seeding in Laravel Go](/laravel-go/testing-in-laravel-go)
