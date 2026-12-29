---
id: "laravel-go-cli-cheat-sheet"
slug: "laravel-go-cli-cheat-sheet"
locale: "en"
translation_key: "laravel-go-cli-cheat-sheet"
title_bn: "Laravel Go CLI চিট শিট: প্রতিদিনের laravel, ./app ও কাস্টম কনসোল কমান্ড"
title_en: "Laravel Go CLI Cheat Sheet: Every laravel and ./app Command"
summary_bn: "Laravel Go (v0.7.0)-এ php artisan-এর বদলে ডেভেলপমেন্টে laravel ও প্রোডাকশনে ./app বাইনারির সব কমান্ড, মাইগ্রেশন, সিডার, কিউ, শিডিউলার এবং কাস্টম Go কমান্ড লেখার পূর্ণাঙ্গ চিট শিট।"
summary_en: "A complete cheat sheet for Laravel Go (v0.7.0) covering daily commands, migrations, seeders, queues, schedulers, and writing custom Go commands using laravel in development and the ./app binary in production instead of php artisan."
content_type: "cli-reference"
track: "laravel-go"
category: "cli"
tags: ["cli", "artisan", "console", "commands", "laravel-go"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 8
prerequisites: ["getting-started-with-laravel-go"]
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Console"
    url: "https://laravel.com/go/docs/console"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Migrations"
    url: "https://laravel.com/go/docs/migrations"
    kind: "official-docs"
  - label: "Laravel Go Official Upgrade Guide (v0.6.0 & v0.7.0)"
    url: "https://github.com/laravel/go-framework/blob/0.x/docs/upgrade.md"
    kind: "release-notes"
---

# Laravel Go CLI Cheat Sheet: Everyday `laravel`, `./app`, and Custom Console Commands

In Laravel PHP, we are used to typing `php artisan`. In Laravel Go, two forms take its place:
1. **In Development (`laravel <command>`)**: The `laravel` CLI compiles your Go code on the fly and runs the command.
2. **In Production (`./app <command>`)**: Your compiled single binary `./app` executes all commands itself (migrations, queues, scheduler, custom commands). There is no need for Go or source code on the server!

## What You Will Learn

- The Laravel Go (development and production) equivalent for every familiar `php artisan` command.
- Which tasks are handled by `laravel` versus Go's native toolchain (`go test`, `go build`, `go mod tidy`).
- Creating, adding flags to, and registering custom console commands (`parcels:archive`) for DeshCourier.
- Strict command signature and `--no-interaction` prompt validation gotchas in `v0.6.0` and `v0.7.0`.

## Quick Comparison (`php artisan` vs Laravel Go CLI)

| Task | Laravel PHP (`php artisan`) | Laravel Go (Dev) | Laravel Go (Prod Binary) |
| --- | --- | --- | --- |
| Dev / App Server | `php artisan serve` | `laravel serve` | `./app` |
| List All Commands | `php artisan list` | `laravel list` | `./app list` |
| Command Help | `php artisan help route:list` | `laravel help route:list` | `./app help route:list` |
| Route List | `php artisan route:list` | `laravel route:list` | `./app route:list` |
| Create Migration | `php artisan make:migration ...` | `laravel make:migration create_parcels_table` | (Dev only) |
| Run Migrations | `php artisan migrate` | `laravel migrate` | `./app migrate --force` |
| Rollback Migrations | `php artisan migrate:rollback` | `laravel migrate:rollback` | `./app migrate:rollback --force` |
| Fresh + Seed | `php artisan migrate:fresh --seed` | `laravel migrate:fresh --seed` | (Not in Prod!) |
| Run Seeders | `php artisan db:seed` | `laravel db:seed` / `laravel db:seed hubs` | `./app db:seed --force` |
| Queue Worker | `php artisan queue:work` | `laravel queue:work` | `./app queue:work` |
| Scheduler | `php artisan schedule:run` | `laravel schedule:run` | `./app schedule:run` |
| Generate App Key | `php artisan key:generate` | `laravel key:generate` | `./app key:generate` |
| Create Custom Command | `php artisan make:command ...` | `laravel make:command parcels:archive` | (Dev only) |
| Run Tests | `php artisan test` | `go test ./...` | (CI / Dev) |

Below, compare the structure of a custom command side by side in PHP and Go:

```php
// Laravel PHP
protected $signature = 'parcels:archive {--days=90}';

public function handle(): int
{
    $count = Parcel::where('status', 'delivered')
        ->where('updated_at', '<', now()->subDays((int) $this->option('days')))
        ->delete();
    $this->info("Archived {$count} parcels.");
    return self::SUCCESS;
}
```

```go
// Laravel Go (v0.7.0): commands/archive_parcels.go
package commands

import (
	"context"
	"flag"

	"go.laravel.com/console"
	"go.laravel.com/date"
	"go.laravel.com/db"
)

type ArchiveParcels struct {
	days int
}

func (*ArchiveParcels) Name() string        { return "parcels:archive" }
func (*ArchiveParcels) Description() string { return "Archive delivered parcels older than N days" }

func (p *ArchiveParcels) Flags(flags *flag.FlagSet) {
	flags.IntVar(&p.days, "days", 90, "Archive parcels delivered more than this many `days` ago")
}

func (p *ArchiveParcels) Run(ctx context.Context, c *console.Console) error {
	cutoff := date.Now(ctx).AddDate(0, 0, -p.days)

	deleted, err := db.Table("parcels").
		WhereEq("status", "delivered").
		Where("updated_at", "<", cutoff).
		Delete(ctx)
	if err != nil {
		return err
	}

	c.Successf("Archived %d delivered parcels.", deleted)
	return nil
}
```

## Development vs. Production Command Flow

```mermaid
flowchart TB
    subgraph DEV["Development Machine"]
        D1[laravel migrate / route:list / serve] --> D2[Compiles Go App on the Fly]
        D3[go test ./... / go mod tidy] --> D4[Standard Go Toolchain]
    end

    subgraph PROD["Production Server (No Go / No Source)"]
        P1[Single Binary ./app] --> P2[./app -> HTTP Server]
        P1 --> P3[./app migrate --force -> Deploy Hook]
        P1 --> P4[./app queue:work -> Systemd Worker]
        P1 --> P5[./app schedule:run -> 1-Min Cron]
    end

    DEV -->|go build -o app .| PROD
```

## When to Use What

| Task | Tool to Use | Why? |
| --- | --- | --- |
| Migrations, seeds, server, scaffolding in Dev | `laravel <cmd>` | Automatically rebuilds and runs commands within the app context |
| Unit/feature tests, dependency management, builds | `go test`, `go mod tidy`, `go build` | Using Go's native fast toolchain directly is standard practice |
| Production server or Docker containers | `./app <cmd>` | Safe execution without keeping a Go compiler or source code on the server |

## Step-by-Step Implementation

### 1. Essential Daily Flags

A few common flags work across every command:
- `--help` or `-h`: Shows the command's arguments and options.
- `--quiet` (`-q`) and `--verbose` (`-v`): Controls output verbosity.
- `--no-interaction`: Runs using default values without asking interactive questions (essential for CI/Cron).
- `--force`: Mandatory for running `migrate` or `db:seed` in a production environment.

### 2. Generating and Running Custom Commands

```bash
laravel make:command parcels:archive
```

This creates the file `commands/archive_parcels.go` and automatically adds it to the `All` slice in `commands/commands.go`. Next, run:

```bash
laravel parcels:archive --days=60
laravel parcels:archive --help
```

### 3. Production Cron and Systemd Setup

To run the scheduler on a production server, simply add this single line to `crontab -e`:

```bash
* * * * * cd /srv/desh-courier && ./app schedule:run >> /dev/null 2>&1
```

And in your deployment script, run this before copying the new binary and restarting:

```bash
./app migrate --force
```

## Production Gotchas and Debugging

> [!WARNING]
> **`v0.6.0` Breaking Change (Optional Method Signatures):** Writing optional methods like `Aliases` or `WithTicks` with incorrect signatures, or using a pointer receiver for value registration, is no longer silently ignored in `v0.6.0+`; the application now halts with a clear error at startup. Also, if you use `WithTicks`, you must also define the `LongRunning` method.

> [!NOTE]
> **`v0.7.0` Behavior Change (Unattended Prompts):** Starting in `v0.7.0`, default values provided in command prompts are also validated using `console.Required` and `console.Validate`. Therefore, always test any scheduled or deployment command locally with `laravel <cmd> --no-interaction` before pushing it to production.

1. **You won't find `make:model` or `make:controller`**: Laravel Go deliberately omitted these because writing Go structs and functions by hand takes only a few seconds.
2. **No `r *web.Request` in console commands**: Commands receive `ctx context.Context`, so sessions or cookies do not exist here. However, `db`, `model`, `config.From(ctx)`, and `services.From(ctx)` work fully.

## Try It Yourself

**Mini Challenge (5 minutes):**
Build a custom command named `hubs:stats` for DeshCourier that accepts a `--district` option (default `"Dhaka"`), counts all hubs in that district, prints the result using `c.Successf(...)`, and test it with the `--no-interaction` flag.

> [!TIP]
> **Solution Hint:** Run `laravel make:command hubs:stats`, add `flags.StringVar(&cmd.district, "district", "Dhaka", "District name")` inside `Flags(flags *flag.FlagSet)`, and use `db.Table("hubs").WhereEq("district", cmd.district).Count(ctx)`.

## Next Steps

Now that you have a clear understanding of the CLI and commands, move on to learn the real heart of Laravel Go: [Routing and Handlers in Laravel Go: Functions, Route Model Binding, and net/http Interop](/learn/laravel-go/routing-and-handlers-in-laravel-go).
