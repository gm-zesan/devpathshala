---
id: "http-client-concurrency-and-processes-in-laravel-go"
slug: "http-client-concurrency-and-processes-in-laravel-go"
translation_key: "http-client-concurrency-and-processes-in-laravel-go"
title_bn: "Laravel Go-তে HTTP Client, Structured Concurrency (task) ও Processes"
title_en: "HTTP Client, Structured Concurrency (task) and Processes in Laravel Go"
summary_bn: "Laravel Go (v0.7.0)-এ httpclient.Get ও httpclienttest ফেকিং, task.Run/task.NewGroup/task.Each দিয়ে নিরাপদ প্যারালাল কনকারেন্সি, এবং process.Run ও processtest দিয়ে এক্সটার্নাল CLI কমান্ড চালানো শেখো।"
content_type: "guide"
track: "laravel-go"
category: "api"
tags: ["http-client", "concurrency", "tasks", "processes", "testing", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: ["routing-and-handlers-in-laravel-go", "testing-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - HTTP Client"
    url: "https://laravel.com/go/docs/http-client"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Concurrency and Tasks"
    url: "https://laravel.com/go/docs/tasks"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Processes"
    url: "https://laravel.com/go/docs/processes"
    kind: "official-docs"
locale: "bn"
---

## কী শিখবে

- `go.laravel.com/httpclient` দিয়ে এক্সটার্নাল API (যেমন bKash/SSLCommerz বা ম্যাপ সার্ভিস) কল করা এবং `httpclienttest.New(client)` দিয়ে টেস্টে ফেক করা।
- কাঁচা `sync.WaitGroup` ও `go func()`-এর বদলে `task.Run`, `task.NewGroup` ও `task.Each` দিয়ে সীমিত কনকারেন্সিতে প্যারালাল কাজ চালানো।
- `process.Run(r, ...)` দিয়ে নিরাপদে OS কমান্ড (যেমন `pdfinfo`, `git`, `ffmpeg`) চালানো এবং `processtest.New(client)` দিয়ে টেস্ট করা।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| কাজের ধরন | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| আউটবাউন্ড HTTP GET | `Http::get('https://...')` | `httpclient.Get(r, "https://...")` |
| HTTP টেস্ট ফেক | `Http::fake([...])` | `httpclienttest.New(client).Respond(...)` |
| প্যারালাল টাস্ক | `Concurrency::run([...])` | `task.Run(r, ...)` / `task.NewGroup(r)` |
| বাউন্ডেড ব্যাচ কনকারেন্সি | ম্যানুয়াল পুল | `task.Each(r, items, 5, fn)` |
| এক্সটার্নাল প্রসেস | `Process::run('git log -1')` | `process.Run(r, "git", "log", "-1")` |
| প্রসেস টেস্ট ফেক | `Process::fake([...])` | `processtest.New(client)` |

## স্ট্রাকচার্ড কনকারেন্সি ও টেস্ট ফেকিং ফ্লো

```mermaid
flowchart LR
    A["Handler / Job"] --> B["task.Each(r, parcels, 5, fn)"]
    B --> C["সর্বোচ্চ ৫টি goroutine একসাথে চলে"]
    C --> D["httpclient.Get / process.Run (App ctx সহ)"]
    D -->|"Production"| E["আসল HTTP API / OS Process"]
    D -->|"Test"| F["httpclienttest / processtest Fake"]
```

## কখন ব্যবহার করবে, কখন করবে না

| টুল | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| `httpclient` | পেমেন্ট গেটওয়ে, কুরিয়ার পার্টনার API, ওয়েবহুক ডেলিভারি | একদম লো-লেভেল কাস্টম TCP/gRPC প্রোটোকলে |
| `task.Each(r, items, 5, fn)` | ১০০টি পার্সেলের স্ট্যাটাস বা নোটিফিকেশন সর্বোচ্চ ৫টি করে প্যারালাল প্রসেস করতে | আনবাউন্ডেড হাজারো goroutine ছাড়ার বদলে (কনকারেন্সি লিমিট দাও) |
| `process.Run` | সিস্টেম বাইনারি (`ffmpeg`, `pdftoppm`, `git`) চালাতে | শেল স্ট্রিং জোড়া দিয়ে ইউজার ইনপুট চালানো (আর্গুমেন্ট আলাদা পাস করো) |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. `httpclient` ও `httpclienttest` দিয়ে এক্সটার্নাল API

```go
// হ্যান্ডলার বা সার্ভিসে আউটবাউন্ড কল
res, err := httpclient.Get(r, "https://api.partner-courier.example/rates/dhaka")
if err != nil {
	return web.Fail(err)
}

// টেস্টে httpclienttest দিয়ে ফেক করা
partner := httpclienttest.New(client).
	Respond("api.partner-courier.example/rates/*", httpclienttest.JSON(map[string]int{
		"dhaka": 60,
	}))
_ = partner
```

### ২. `task.Each` দিয়ে বাউন্ডেড কনকারেন্সি

একসাথে ৫০টি মার্চেন্টের কাছে রেট-চেক বা নোটিফিকেশন পাঠাতে আনবাউন্ডেড goroutine না ছেড়ে `task.Each` দিয়ে সর্বোচ্চ ৫টি প্যারালাল ওয়ার্কার সীমাবদ্ধ করো:

```go
err := task.Each(r, merchantEmails, 5, func(ctx context.Context, email string) error {
	// প্রতি goroutine নিরাপদ ctx পায়; কোনো একটি ফেইল করলে বাকিগুলো ক্যানসেল হয়
	return notifyMerchant(ctx, email)
})
if err != nil {
	return web.Fail(err)
}
```

### ৩. `process.Run` ও `processtest` দিয়ে OS কমান্ড

`process.Run` কমান্ড ও আর্গুমেন্ট আলাদা প্যারামিটার হিসেবে নেয়, তাই শেল ইনজেকশনের ঝুঁকি থাকে না:

```go
res, err := process.Run(r, "git", "log", "-1", "--format=%h %s")
if err != nil {
	return web.Fail(err)
}

// টেস্টে ফেক করা:
processes := processtest.New(client)
_ = processes
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`httpclient.New` সরাসরি বানানো:** কাস্টম ক্লায়েন্ট বানাতে হলে ফ্রেমওয়ার্কের দেওয়া ক্লায়েন্ট থেকে বিল্ড করো, সরাসরি `httpclient.New` বানালে `httpclienttest` সেটি ফেক করতে পারবে না।
- **শেল ইনজেকশন:** `process.Run(r, "sh", "-c", userInput)` কখনোই কোরো না; সরাসরি বাইনারি নাম ও আলাদা আর্গুমেন্ট দাও।
- **কনকারেন্সি লিমিট না দেওয়া:** এক্সটার্নাল API-তে `task.Each`-এ খুব বড় লিমিট (যেমন 500) দিলে পার্টনার সার্ভার 429 দিয়ে ব্লক করবে।

> [!TIP]
> টেস্টে সিকোয়েনশিয়াল প্রসেস রেজাল্ট (যেমন প্রথমবার ফেইল, দ্বিতীয়বার পাস) ফেক করতে `processtest.NewSequence` বা ডায়নামিক লজিকের জন্য `processtest.AnswerFunc` ব্যবহার করো।

## নিজে চেষ্টা করো

DeshCourier-এর ১০টি হাবের হেলথ-চেক URL-এ `task.Each(r, urls, 4, ...)` ও `httpclient.Get` দিয়ে প্যারালাল চেক চালাও এবং `httpclienttest.New(client)` দিয়ে একটি টেস্ট লেখো।

## পরবর্তী ধাপ

- মাল্টি-চ্যানেল নোটিফিকেশন শিখতে পড়ো: [Laravel Go-তে নোটিফিকেশন, Slack ও SMS](/laravel-go/notifications-slack-and-sms-in-laravel-go)
