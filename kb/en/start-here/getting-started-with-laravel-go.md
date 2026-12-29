---
id: "getting-started-with-laravel-go"
slug: "getting-started-with-laravel-go"
locale: "en"
translation_key: "getting-started-with-laravel-go"
title_bn: "Laravel Go শুরু করা: ইনস্টলেশন, প্রজেক্ট স্ট্রাকচার এবং প্রথম DeshCourier অ্যাপ"
title_en: "Getting Started with Laravel Go: Install and Build Your First App"
summary_bn: "Go 1.27+ ও Laravel CLI দিয়ে Laravel Go (v0.7.0) ইনস্টল করে DeshCourier পার্সেল ট্র্যাকার অ্যাপের প্রথম মাইগ্রেশন, মডেল, হ্যান্ডলার, রাউট ও টেস্ট বানানো শেখো।"
summary_en: "Learn how to install Laravel Go (v0.7.0) using Go 1.27+ and the Laravel CLI, and build your first migrations, models, handlers, routes, and tests for a DeshCourier parcel tracker app."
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

# Getting Started with Laravel Go: Install and Build Your First App

If you have worked with Laravel PHP before, **Laravel Go** (`go.laravel.com`) will feel very familiar. Routing, migrations, models, validation, queues, and Inertia are all here, but the entire application compiles into a single Go binary.

The best part is that Laravel Go is built directly on top of Go's standard `net/http` package. Your entire application is essentially an `http.Handler`, and every `*web.Request` embeds the standard `*http.Request` inside it.

> [!WARNING]
> **Beta Release Notes (`v0.7.0`):** Laravel for Go is still in beta. Breaking changes to the API or configuration may occur before the `1.0` release. Every command and API in this guide is verified against the official `laravel/go-framework v0.7.0` (December 27, 2026) and `Go 1.27+`.

## What You Will Learn

- Installing **Go 1.27+** and the new **Laravel CLI**, and resolving `PATH` conflicts with Herd or legacy Composer installers.
- Creating a project with `laravel new desh-courier --go` and understanding the folder structure.
- Writing your first `parcels` migration, `Parcel` model, handler, and route for our real-world **DeshCourier** domain.
- Using `laravel dev` for development, `go test ./...` for testing, and running the single binary `./app` in production.

## Quick Comparison (Laravel PHP vs. Laravel Go)

| Feature | Laravel PHP (12/13) | Laravel Go (`v0.7.0`) |
| --- | --- | --- |
| Runtime & Packages | PHP 8.4+ and Composer | Go 1.27+ and `go.mod` (`go.laravel.com`) |
| New Project | `laravel new desh-courier` | `laravel new desh-courier --go` |
| Dev Server | `php artisan serve` | `laravel dev` (`laravel serve` for HTTP only) |
| Controller / Handler | `app/Http/Controllers/*.php` class | `handlers/<feature>/*.go` plain function |
| Model | `Eloquent` class (`app/Models/`) | Go `struct` embedding `model.Model` (`models/`) |
| Production Deploy | PHP-FPM + Nginx + `vendor/` | Single compiled binary (`./app`) |

Check out the code below to see how the same parcel logic looks in PHP versus Go:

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
> **Version Update (`v0.4.0+`):** You might see `model.FromRoute[models.Parcel](r, "parcel")` in older guides or on `rustlaravel.com`. Since `v0.4.0`, if the route parameter name matches the model name, you can omit the second argument and simply use `model.FromRoute[models.Parcel](r)`.

## Development to Production Flow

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

## When to Use (and When Not To)

| Platform | Best For | Avoid If |
| --- | --- | --- |
| **Laravel PHP** | Rapid SaaS MVP, Filament admin panels, or needing the Spatie/Cashier ecosystem | You need extremely low memory usage or handle thousands of concurrent WebSockets/webhooks |
| **Laravel Go** | Easy learning curve, 1-2 second builds, low RAM, single binary, and high-throughput API/courier tracking | You cannot function without the massive PHP third-party package ecosystem |
| **Laravel Rust** | Zero-GC predictable tail-latency, memory-critical fintech ledgers, or compile-time strict safety | Your team lacks Rust experience and rapid delivery is the primary goal |

## Step-by-Step Implementation

### 1. Prerequisites and Laravel CLI Installation

First, ensure you have **Go 1.27 or later**, **Node.js (LTS)**, and **Git** installed:

```bash
go version
node -v
```

Now, install the new official Laravel CLI (it runs without PHP or Composer):

```bash
# macOS / Linux
curl -fsSL https://laravel.com/install.sh | sh
```

For Windows PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -c "irm https://laravel.com/install.ps1 | iex"
```

Open a new terminal and verify the `laravel` binary is running correctly:

```bash
laravel --version
```

The output must start with `Laravel CLI`.

> [!TIP]
> **PATH Conflicts with Herd or Composer:** If `laravel --version` shows the old installer, run `which -a laravel` (or `Get-Command laravel -All` on Windows) to see which one comes first. Then, move `~/.laravel/bin` to the start of your `PATH` in your `~/.zshrc` or `~/.bashrc`.

### 2. Create DeshCourier Project and Database Setup

```bash
laravel new desh-courier --go
cd desh-courier
```

Key folders in your project:
- `main.go` and `bootstrap/app.go`: App boot, middleware, routes, and service registration.
- `routes/`: `web.go`, `api.go`, etc.
- `handlers/`: Feature-based handler packages (e.g., `handlers/parcels/`).
- `models/`: Database model structs.
- `database/migrations/`, `database/seeders/`, `database/factories/`: Schema and data tools.
- `resources/`: Frontend (Inertia / Vite / Templates).

Now, set your database connection in the `.env` file (PostgreSQL, MySQL, and SQLite are supported):

```ini
DATABASE_URL=postgres://postgres@127.0.0.1/desh_courier
```

### 3. Create and Run Your First Migration

```bash
laravel make:migration create_parcels_table
```

This command creates a new file in `database/migrations/` and automatically registers it in the `All` slice within `database/migrations/migrations.go`. Open the file and write the following:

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

Now, run the migration:

```bash
laravel migrate
```

### 4. Write the `Parcel` Model and Route-Handler

Laravel Go does not have `make:model` or `make:controller` because these are just lightweight structs and functions in Go. Create `models/parcel.go`:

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

Now, create `handlers/parcels/parcels.go`:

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

And add the routes to `routes/web.go`:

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

### 5. Run, Test, and Build for Production

To run the dev server:

```bash
laravel dev
```

To run tests (not PHPUnit, but the standard Go test runner):

```bash
go test ./...
```

To build and run the single binary for production:

```bash
go build -o app .
./app migrate --force
./app
```

The `/up` health-check route is enabled by default, which can be used directly for load balancers or Docker health checks.

## Production Gotchas and Debugging

1. **`go: go.mod requires go >= 1.27`**: If your machine has Go 1.25 or 1.26, `laravel/go-framework v0.7.0` will not compile. Update to Go 1.27+ from `go.dev/dl/`.
2. **`laravel new --go` flag not recognized**: This means your terminal is running the old Composer-based `laravel` binary. Check `which -a laravel` and ensure `~/.laravel/bin` is set first.
3. **Migration file not running**: If you create a migration file manually, `laravel migrate` will not recognize it unless you add it to the `All` list in `database/migrations/migrations.go`. Always use `laravel make:migration`.
4. **`APP_KEY` missing in production without `.env`**: The `.env` file is not bundled into the binary. You must set `APP_KEY` and `DATABASE_URL` as environment variables on your server.

## Try It Yourself

**Mini Challenge (5-10 minutes):**
Create a migration for a `hubs` table (`code`, `name`, `district`) for DeshCourier, write the `models/hub.go` struct, and return a JSON list of all hubs via a `GET /hubs` route.

> [!TIP]
> **Hint:** Run `laravel make:migration create_hubs_table`, add `table.String("code").Unique()`, then in `handlers/hubs/hubs.go` call `model.Query[models.Hub]().OrderBy("name").Get(r)` and return `web.JSON(hubs)`.

## Next Steps

Now that you have installed the framework and built your first app, read about the fundamental differences in mental models between PHP and Go: [Laravel Go vs. Laravel PHP: What Changes and When to Switch](/laravel-go/laravel-go-vs-laravel-php).
