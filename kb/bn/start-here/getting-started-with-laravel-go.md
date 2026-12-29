---
id: "getting-started-with-laravel-go"
slug: "getting-started-with-laravel-go"
locale: "bn"
translation_key: "getting-started-with-laravel-go"
title_bn: "Laravel Go শুরু করা: ইনস্টলেশন, প্রজেক্ট স্ট্রাকচার এবং প্রথম DeshCourier অ্যাপ"
title_en: "Getting Started with Laravel Go: Install and Build Your First App"
summary_bn: "Go 1.27+ ও Laravel CLI দিয়ে Laravel Go (v0.7.0) ইনস্টল করে DeshCourier পার্সেল ট্র্যাকার অ্যাপের প্রথম মাইগ্রেশন, মডেল, হ্যান্ডলার, রাউট ও টেস্ট বানানো শেখো।"
content_type: "start-here"
track: "laravel-go"
category: "getting-started"
tags: ["getting-started", "installation", "laravel-go", "go-1.27", "cli"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 10
prerequisites: []
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Installation"
    url: "https://laravel.com/go/docs/installation"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Directory Structure"
    url: "https://laravel.com/go/docs/structure"
    kind: "official-docs"
  - label: "laravel/go-framework v0.7.0 Release & go.mod"
    url: "https://github.com/laravel/go-framework/releases/tag/v0.7.0"
    kind: "release-notes"
---

# Laravel Go শুরু করা: ইনস্টলেশন, প্রজেক্ট স্ট্রাকচার এবং প্রথম DeshCourier অ্যাপ

তুমি যদি আগে থেকেই Laravel PHP-তে কাজ করে থাকো, তাহলে **Laravel Go** (`go.laravel.com`) তোমার কাছে অনেকটাই চেনা মনে হবে। রাউটিং, মাইগ্রেশন, মডেল, ভ্যালিডেশন, কিউ আর Inertia সবই এখানে আছে, তবে পুরো অ্যাপটা কম্পাইল হয়ে একটা মাত্র Go বাইনারি হয়ে যায়।

সবচেয়ে দারুণ ব্যাপার হলো, Laravel Go সরাসরি Go-এর স্ট্যান্ডার্ড `net/http` প্যাকেজের ওপর তৈরি। তোমার পুরো অ্যাপটাই একটা `http.Handler`, আর প্রতিটি `*web.Request` ভেতরে স্ট্যান্ডার্ড `*http.Request` এম্বেড করে রাখে।

> [!WARNING]
> **বেটা রিলিজ নোট (`v0.7.0`):** Laravel for Go এখনো বেটা পর্যায়ে আছে। `1.0` রিলিজের আগে API বা কনফিগারেশনে ব্রেকিং চেঞ্জ আসতে পারে। এই গাইডের প্রতিটি কমান্ড ও API অফিসিয়াল `laravel/go-framework v0.7.0` (২৭ ডিসেম্বর ২০২৬) এবং `Go 1.27+` অনুযায়ী যাচাই করা।

## কী শিখবে

- **Go 1.27+ ও নতুন Laravel CLI** ইনস্টল করা এবং Herd বা পুরনো Composer ইনস্টলারের `PATH` কনফ্লিক্ট ঠিক করা।
- `laravel new desh-courier --go` দিয়ে প্রজেক্ট তৈরি করে ফোল্ডার স্ট্রাকচার বোঝা।
- আমাদের রিয়েল-ওয়ার্ল্ড **DeshCourier** ডোমেইনে প্রথম `parcels` মাইগ্রেশন, `Parcel` মডেল, হ্যান্ডলার ও রাউট লেখা।
- ডেভেলপমেন্টে `laravel dev`, টেস্টে `go test ./...` এবং প্রোডাকশনে সিঙ্গেল বাইনারি `./app` চালানো।

## সহজ তুলনা (Laravel PHP বনাম Laravel Go)

| বিষয় | Laravel PHP (12/13) | Laravel Go (`v0.7.0`) |
| --- | --- | --- |
| রানটাইম ও প্যাকেজ | PHP 8.4+ ও Composer | Go 1.27+ ও `go.mod` (`go.laravel.com`) |
| নতুন প্রজেক্ট | `laravel new desh-courier` | `laravel new desh-courier --go` |
| ডেভ সার্ভার | `php artisan serve` | `laravel dev` (শুধু HTTP সার্ভারের জন্য `laravel serve`) |
| কন্ট্রোলার / হ্যান্ডলার | `app/Http/Controllers/*.php` ক্লাস | `handlers/<feature>/*.go` প্লেইন ফাংশন |
| মডেল | `Eloquent` ক্লাস (`app/Models/`) | `model.Model` এম্বেড করা Go `struct` (`models/`) |
| প্রোডাকশন ডিপ্লয় | PHP-FPM + Nginx + `vendor/` | একটিমাত্র কম্পাইলড বাইনারি (`./app`) |

নিচের দুটো কোড ব্লকে একই পার্সেল দেখানোর লজিক PHP আর Go-তে পাশাপাশি দেখো:

```php
// Laravel PHP: app/Http/Controllers/ParcelController.php
public function show(Parcel $parcel)
{
    return Inertia::render('Parcels/Show', [
        'parcel' => $parcel,
    ]);
}
```

```go
// Laravel Go (v0.7.0): handlers/parcels/parcels.go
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

	return inertia.Render("Parcels/Show", inertia.Props{"parcel": parcel})
}
```

> [!NOTE]
> **ভার্সন আপডেট (`v0.4.0+`):** পুরনো গাইড বা `rustlaravel.com`-এ `model.FromRoute[models.Parcel](r, "parcel")` লেখা দেখতে পারো। `v0.4.0` থেকে রাউট প্যারামিটারের নাম মডেলের নামের সাথে মিলে গেলে দ্বিতীয় আর্গুমেন্ট বাদ দিয়ে সরাসরি `model.FromRoute[models.Parcel](r)` লেখা যায়।

## ডেভেলপমেন্ট থেকে প্রোডাকশন ফ্লো

```mermaid
flowchart LR
    A[laravel new desh-courier --go] --> B[go.mod + routes/ + handlers/ + models/]
    B --> C[laravel make:migration & laravel migrate]
    C --> D[laravel dev: App + Queue + Vite]
    C --> E[go test ./...: Fast Go Tests]
    D --> F[go build -o app .]
    F --> G[Single Binary ./app in Production]
    G --> H[Built-in /up Health Route + ./app migrate --force]
```

## কখন ব্যবহার করবে, কখন করবে না

| প্ল্যাটফর্ম | কখন সেরা পছন্দ | কখন এড়িয়ে চলবে |
| --- | --- | --- |
| **Laravel PHP** | দ্রুত SaaS MVP, Filament অ্যাডমিন প্যানেল, স্প্যাটি/ক্যাশিয়ার প্যাকেজ ইকোসিস্টেম দরকার হলে | অতি কম মেমোরি বা হাজারো কনকারেন্ট ওয়েবসকেট/ওয়েবহুক হ্যান্ডেল করতে চাইলে |
| **Laravel Go** | সহজ শেখার কার্ভ, ১-২ সেকেন্ডে বিল্ড, কম RAM, সিঙ্গেল বাইনারি আর হাই-থ্রুপুট API/কুরিয়ার ট্র্যাকিংয়ের জন্য | যদি PHP-এর বিশাল থার্ড-পার্টি প্যাকেজ ইকোসিস্টেম ছাড়া চলা অসম্ভব হয় |
| **Laravel Rust** | জিরো-GC প্রেডিক্টেবল টেইল-ল্যাটেন্সি, মেমোরি-ক্রিটিক্যাল ফিনটেক লেজার বা কম্পাইল-টাইম স্ট্রিক্ট সেফটি চাইলে | টিমে Rust অভিজ্ঞতা না থাকলে এবং দ্রুত ডেলিভারি প্রধান লক্ষ্য হলে |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. প্রিরিকুইজিট ও Laravel CLI ইনস্টল

প্রথমে নিশ্চিত করো তোমার মেশিনে **Go 1.27 বা তার পরের ভার্সন**, **Node.js (LTS)** এবং **Git** ইনস্টল করা আছে:

```bash
go version
node -v
```

এবার অফিসিয়াল নতুন Laravel CLI ইনস্টল করো (এটা PHP বা Composer ছাড়াই চলে):

```bash
# macOS / Linux
curl -fsSL https://laravel.com/install.sh | sh
```

Windows PowerShell-এ হলে:

```powershell
powershell -ExecutionPolicy Bypass -c "irm https://laravel.com/install.ps1 | iex"
```

নতুন টার্মিনাল খুলে চেক করো সঠিক `laravel` বাইনারি চলছে কি না:

```bash
laravel --version
```

আউটপুট অবশ্যই `Laravel CLI` দিয়ে শুরু হতে হবে।

> [!TIP]
> **Herd বা পুরনো Composer ইনস্টলারের সাথে PATH কনফ্লিক্ট:** যদি `laravel --version` পুরনো ইনস্টলার দেখায়, তবে `which -a laravel` (Windows-এ `Get-Command laravel -All`) চালিয়ে দেখো কোনটা আগে আছে। তারপর `~/.zshrc` বা `~/.bashrc`-এ `~/.laravel/bin`-কে `PATH`-এর শুরুতে নিয়ে এসো।

### ২. DeshCourier প্রজেক্ট তৈরি ও ডাটাবেস সেটআপ

```bash
laravel new desh-courier --go
cd desh-courier
```

প্রজেক্টের গুরুত্বপূর্ণ ফোল্ডারগুলো এক নজরে:
- `main.go` ও `bootstrap/app.go`: অ্যাপ বুট, মিডলওয়্যার, রাউট ও সার্ভিস রেজিস্ট্রেশন।
- `routes/`: `web.go`, `api.go` ইত্যাদি।
- `handlers/`: ফিচার অনুযায়ী হ্যান্ডলার প্যাকেজ (যেমন `handlers/parcels/`)।
- `models/`: ডাটাবেস মডেল স্ট্রাক্ট।
- `database/migrations/`, `database/seeders/`, `database/factories/`: স্কিমা ও ডেটা টুলস।
- `resources/`: ফ্রন্টএন্ড (Inertia / Vite / টেমপ্লেট)।

এবার `.env` ফাইলে ডাটাবেস কানেকশন সেট করো (PostgreSQL, MySQL বা SQLite সবই সাপোর্ট করে):

```ini
DATABASE_URL=postgres://postgres@127.0.0.1/desh_courier
```

### ৩. প্রথম মাইগ্রেশন তৈরি ও রান করা

```bash
laravel make:migration create_parcels_table
```

এই কমান্ড `database/migrations/`-এ নতুন ফাইল তৈরি করবে এবং অটোমেটিক `database/migrations/migrations.go`-এর `All` স্লাইসে রেজিস্টার করে দেবে। ফাইলটি খুলে নিচের মতো লেখো:

```go
package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createParcelsTable(ctx context.Context) error {
	return schema.Create(ctx, "parcels", func(table *schema.Blueprint) {
		table.ID()
		table.String("tracking_code").Unique()
		table.String("recipient_name")
		table.String("destination_hub").Index()
		table.Integer("cod_bdt").Default(0)
		table.String("status").Default("pending")
		table.Timestamps()
	})
}
```

এবার মাইগ্রেশন চালাও:

```bash
laravel migrate
```

### ৪. `Parcel` মডেল ও রাউট-হ্যান্ডলার লেখা

Laravel Go-তে `make:model` বা `make:controller` নেই, কারণ Go-তে এগুলো একেবারে হালকা স্ট্রাক্ট ও ফাংশন। `models/parcel.go` তৈরি করো:

```go
package models

import (
	"time"

	"go.laravel.com/model"
)

type Parcel struct {
	model.Model

	ID             int64     `json:"id"`
	TrackingCode   string    `json:"tracking_code"`
	RecipientName  string    `json:"recipient_name"`
	DestinationHub string    `json:"destination_hub"`
	CodBDT         int64     `json:"cod_bdt" db:",default"`
	Status         string    `json:"status" db:",default"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
}

func (Parcel) RouteKeyName() string {
	return "tracking_code"
}
```

এবার `handlers/parcels/parcels.go` তৈরি করো:

```go
package parcels

import (
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

func Index(r *web.Request) *web.Response {
	parcels, err := model.Query[models.Parcel]().Latest().Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(parcels)
}

func Show(r *web.Request) *web.Response {
	parcel, err := model.FromRoute[models.Parcel](r)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(parcel)
}
```

এবং `routes/web.go`-এ রাউট যুক্ত করো:

```go
package routes

import (
	"go.laravel.com/config"
	"go.laravel.com/routing"

	"app/handlers/parcels"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/parcels", parcels.Index).Name("parcels.index")
	route.Get("/parcels/{parcel}", parcels.Show).Name("parcels.show")
}
```

### ৫. রান, টেস্ট ও প্রোডাকশন বিল্ড

ডেভ সার্ভার চালাতে:

```bash
laravel dev
```

টেস্ট চালাতে (PHPUnit নয়, স্ট্যান্ডার্ড Go টেস্ট রানার):

```bash
go test ./...
```

প্রোডাকশনের জন্য সিঙ্গেল বাইনারি বানাতে ও চালাতে:

```bash
go build -o app .
./app migrate --force
./app
```

ডিফল্টভাবে `/up` হেলথ-চেক রাউট চালু থাকে, যেটা লোড ব্যালেন্সার বা Docker হেলথচেকের জন্য সরাসরি ব্যবহার করা যায়।

## প্রোডাকশন গটচা ও ডিবাগিং

1. **`go: go.mod requires go >= 1.27`**: তোমার মেশিনে Go 1.25 বা 1.26 থাকলে `laravel/go-framework v0.7.0` কম্পাইল হবে না। `go.dev/dl/` থেকে Go 1.27+ আপডেট করো।
2. **`laravel new --go` ফ্ল্যাগ অচেনা দেখাচ্ছে**: এর মানে তোমার টার্মিনাল পুরনো Composer-ভিত্তিক `laravel` বাইনারি চালাচ্ছে। `which -a laravel` দেখে `~/.laravel/bin` আগে সেট করো।
3. **মাইগ্রেশন ফাইল রান হচ্ছে না**: ম্যানুয়ালি মাইগ্রেশন ফাইল বানালে সেটা `database/migrations/migrations.go`-এর `All` লিস্টে যোগ না করলে `laravel migrate` সেটা চিনবে না। সবসময় `laravel make:migration` ব্যবহার করো।
4. **প্রোডাকশনে `.env` ছাড়া `APP_KEY` মিসিং**: বাইনারিতে `.env` ঢোকে না। সার্ভারে এনভায়রনমেন্ট ভেরিয়েবল হিসেবে `APP_KEY` ও `DATABASE_URL` সেট রাখতে হবে।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ (৫-১০ মিনিট):**
DeshCourier-এর জন্য একটি `hubs` টেবিলের মাইগ্রেশন (`code`, `name`, `district`) বানাও, `models/hub.go` স্ট্রাক্ট লেখো, আর `GET /hubs` রাউট দিয়ে সব হাবের JSON তালিকা রিটার্ন করো।

> [!TIP]
> **সমাধানের ইঙ্গিত:** `laravel make:migration create_hubs_table` চালাও, `table.String("code").Unique()` যোগ করো, তারপর `handlers/hubs/hubs.go`-এ `model.Query[models.Hub]().OrderBy("name").Get(r)` কল করে `web.JSON(hubs)` রিটার্ন করো।

## পরবর্তী ধাপ

ইনস্টল আর প্রথম অ্যাপ তো হয়ে গেল! এখন PHP আর Go-এর মানসিক মডেলের আসল পার্থক্য বুঝতে পড়ো: [Laravel Go বনাম Laravel PHP: কী বদলায় আর কখন সুইচ করবে](/laravel-go/laravel-go-vs-laravel-php)।
