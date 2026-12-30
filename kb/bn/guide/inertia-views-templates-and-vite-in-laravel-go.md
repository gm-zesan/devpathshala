---
id: "inertia-views-templates-and-vite-in-laravel-go"
slug: "inertia-views-templates-and-vite-in-laravel-go"
translation_key: "inertia-views-templates-and-vite-in-laravel-go"
title_bn: "Laravel Go ফ্রন্টএন্ড: Inertia, Views, Templates, Head Metadata ও Vite"
title_en: "Frontend in Laravel Go: Inertia, Views, Templates, Head Metadata and Vite"
summary_bn: "Laravel Go (v0.7.0)-এ inertia.Render দিয়ে React/Vue/Svelte SPA, web.View ও html/template লেআউট, head প্যাকেজ দিয়ে SEO/Open Graph মেটাডাটা এবং Vite অ্যাসেট বান্ডলিং শেখো।"
content_type: "guide"
track: "laravel-go"
category: "frontend"
tags: ["inertia", "views", "templates", "head", "vite", "frontend", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 11
prerequisites: ["routing-and-handlers-in-laravel-go", "sessions-cookies-csrf-and-urls-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Inertia"
    url: "https://laravel.com/go/docs/inertia"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Views"
    url: "https://laravel.com/go/docs/views"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Templates"
    url: "https://laravel.com/go/docs/templates"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Head Metadata"
    url: "https://laravel.com/go/docs/head"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Asset Bundling (Vite)"
    url: "https://laravel.com/go/docs/vite"
    kind: "official-docs"
locale: "bn"
---

## কী শিখবে

- `inertia.Render("Parcels/Show", inertia.Props{...})` দিয়ে API বানানো ছাড়াই React/Vue/Svelte ফ্রন্টএন্ড সার্ভ করা।
- সার্ভার-সাইড `web.View` এবং Go-র `html/template` লেআউট (`{{template "layout" .}}`, `{{define "content"}}`) ব্যবহার করা।
- `go.laravel.com/head` ও `head/jsonld` দিয়ে প্রতিটি পেজে SEO টাইটেল, Open Graph ও স্ট্রাকচার্ড ডেটা যুক্ত করা।
- `{{vite "resources/css/app.css" "resources/js/app.tsx"}}` ও `VITE_` ভ্যারিয়েবল দিয়ে নিরাপদ অ্যাসেট বান্ডলিং।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| ফ্রন্টএন্ড অংশ | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Inertia রেন্ডার | `Inertia::render('Parcels/Show', [...])` | `inertia.Render("Parcels/Show", inertia.Props{...})` |
| সার্ভার ভিউ | `view('parcels.show', [...])` | `web.View("parcels.show", data)` |
| টেমপ্লেট ইঞ্জিন | Blade (`@extends`, `@section`) | Go `html/template` (`{{template}}`, `{{define}}`) |
| Vite ডিরেক্টিভ | `@vite(['resources/js/app.tsx'])` | `{{vite "resources/css/app.css" "resources/js/app.tsx"}}` |
| SEO Head মেটা | Blade/Inertia `<Head>` | `go.laravel.com/head` + `{{head ...}}` |

## ফ্রন্টএন্ড রেন্ডারিং আর্কিটেকচার

```mermaid
flowchart LR
    A["Browser Request"] --> B{"Inertia নাকি Server View?"}
    B -->|"Inertia SPA"| C["inertia.Render -> JSON Props বা Initial HTML"]
    B -->|"Server HTML"| D["web.View -> html/template Layout"]
    C --> E["Vite Manifest / Dev Server Assets"]
    D --> E
    E --> F["head প্যাকেজ -> Title / OG / JSON-LD"]
```

## কখন ব্যবহার করবে, কখন করবে না

| অ্যাপ্রোচ | কখন ব্যবহার করবে | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| Inertia (React/Vue/Svelte) | DeshCourier মার্চেন্ট ড্যাশবোর্ড, ফিল্টার, ফর্ম ও রিচ ইন্টারঅ্যাক্টিভিটি | সিম্পল ইমেইল টেমপ্লেট বা এক পেজের স্ট্যাটিক মার্কেটিং পেজে |
| `web.View` + `html/template` | পাবলিক ট্র্যাকিং পেজ, ইনভয়েস প্রিন্ট ভিউ, হালকা সার্ভার-রেন্ডার্ড সাইট | কমপ্লেক্স ড্র্যাগ-অ্যান্ড-ড্রপ বা রিয়েল-টাইম ক্লায়েন্ট স্টেট ম্যানেজমেন্টে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. Inertia পেজ রেন্ডার করা

```go
package parcels

import (
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Show(r *web.Request) *web.Response {
	parcel, err := model.FromRoute[models.Parcel](r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Parcels/Show", inertia.Props{
		"parcel": parcel,
	})
}
```

### ২. সার্ভার ভিউ, লেআউট টেমপ্লেট ও Vite ট্যাগ

`resources/views/`-এ `.html` ফাইল রেখে হ্যান্ডলারে `web.View("tracking.show", parcel)` রিটার্ন করো। লেআউটে `{{vite ...}}` এবং পেজ টেমপ্লেটে `{{define "head"}}` ও `{{define "content"}}` ব্যবহার হয়:

```html
<!-- resources/views/tracking/show.html -->
{{template "layout" .}}

{{define "head"}}{{head (print "Track Parcel " .TrackingCode)}}{{end}}

{{define "content"}}
<h1>Parcel #{{.TrackingCode}}</h1>
<p>Current status: {{.Status}}</p>
{{end}}
```

লেআউট ফাইলে Vite অ্যাসেট লোড করা:

```html
{{vite "resources/css/app.css" "resources/js/app.tsx"}}
```

## প্রোডাকশন গটচা ও ডিবাগিং

- **`VITE_` ভ্যারিয়েবলে সিক্রেট রাখা:** `VITE_` প্রিফিক্সওয়ালা প্রতিটি ভ্যারিয়েবল ব্রাউজারের JavaScript বান্ডেলে চলে যায়। কখনোই API সিক্রেট বা প্রাইভেট কী `VITE_` দিয়ে রেখো না।
- **Inertia প্রপসে সেন্সিটিভ কলাম:** মডেল পাস করার আগে `Password` বা `TwoFactor` ফিল্ডে `json:"-"` ট্যাগ আছে কিনা নিশ্চিত করো।
- **প্রোডাকশন বিল্ড ভুলে যাওয়া:** ডিপ্লয়ের আগে Vite অ্যাসেট বিল্ড করে তবেই Go বাইনারি বিল্ড করো।

> [!TIP]
> ডেভেলপমেন্টে `laravel dev` একসাথে Go সার্ভার ও Vite HMR চালায়, আলাদা দুটি টার্মিনাল খোলার দরকার পড়ে না।

## নিজে চেষ্টা করো

DeshCourier-এর পাবলিক ট্র্যাকিং পেজের জন্য `web.View("tracking.show", parcel)` হ্যান্ডলার ও লেআউট টেমপ্লেট বানাও যেখানে `{{define "head"}}` দিয়ে ডায়নামিক পেজ টাইটেল সেট হবে।

## পরবর্তী ধাপ

- এক্সটার্নাল API কল ও কনকারেন্সি শিখতে পড়ো: [Laravel Go-তে HTTP Client, Structured Concurrency ও Processes](/laravel-go/http-client-concurrency-and-processes-in-laravel-go)
