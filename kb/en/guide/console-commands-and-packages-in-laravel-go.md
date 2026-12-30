---
id: "console-commands-and-packages-in-laravel-go"
slug: "console-commands-and-packages-in-laravel-go"
translation_key: "console-commands-and-packages-in-laravel-go"
title_bn: "Laravel Go-তে Console Commands ও Package Development"
title_en: "Console Commands and Package Development in Laravel Go"
summary_bn: "Laravel Go (v0.7.0)-এ console.Console দিয়ে কাস্টম আর্টিসান-স্টাইল CLI কমান্ড, আনঅ্যাটেনডেড প্রম্পট ভ্যালিডেশন (--no-interaction) এবং laravel.Options.Packages দিয়ে রিইউজেবল Go প্যাকেজ তৈরি শেখো।"
content_type: "guide"
track: "laravel-go"
category: "cli"
tags: ["console", "cli", "packages", "architecture", "laravel-go"]
difficulty: "intermediate"
framework_version: "0.7.0"
verified_at: "2026-12-29"
read_time_min: 9
prerequisites: ["laravel-go-cli-cheat-sheet", "configuration-lifecycle-services-and-context-in-laravel-go"]
updated_at: "2026-12-29"
status: "verified"
sources:
  - label: "Laravel Go Official Docs - Console"
    url: "https://laravel.com/go/docs/console"
    kind: "official-docs"
  - label: "Laravel Go Official Docs - Package Development"
    url: "https://laravel.com/go/docs/packages"
    kind: "official-docs"
locale: "en"
summary_en: "Build custom CLI commands with go.laravel.com/console, test unattended --no-interaction prompts (v0.7.0), and bundle reusable packages via laravel.Options.Packages in Laravel Go."
---

## What You Will Learn

- Writing typed CLI commands with `Run(ctx context.Context, c *console.Console) error`.
- Validating unattended prompt defaults with `--no-interaction` (`v0.7.0`).
- Packaging reusable routes, migrations, views, and commands via `laravel.Options.Packages`.

## Side-by-Side Comparison (Laravel PHP vs Laravel Go)

| Task | Laravel PHP | Laravel Go (v0.7.0) |
| --- | --- | --- |
| Custom command | `class PruneParcels extends Command` | Struct + `Run(ctx, c *console.Console) error` |
| Package registration | `ServiceProvider` + Composer auto-discovery | `laravel.Options{Packages: ...}` |
| Unattended run | `php artisan ... --no-interaction` | `./app ... --no-interaction` |

## Command and Package Registration Flow

```mermaid
flowchart LR
    A["bootstrap/app.go -> laravel.Options"] --> B["Packages: []laravel.Package"]
    B --> C["Package adds Routes / Migrations / Commands"]
    A --> D["App Commands: Run(ctx, c *console.Console)"]
    D --> E["laravel <cmd> (Dev) / ./app <cmd> (Prod)"]
```

## When to Use, When to Avoid

| Tool | When to Use | When to Avoid |
| --- | --- | --- |
| Custom Console Command | Nightly COD reconciliation, data backfills, health audits | Synchronous user actions inside web requests |
| Reusable Package | Sharing a payment gateway (bKash/SSLCommerz) or audit log across multiple apps | Single-app domain logic (avoid premature package extraction) |

## Step-by-Step Implementation

### 1. Writing a Custom CLI Command

```go
package commands

import (
	"context"

	"go.laravel.com/console"
	"go.laravel.com/db"
)

type PruneExpiredQuotes struct {
	Days int
}

func (p *PruneExpiredQuotes) Run(ctx context.Context, c *console.Console) error {
	deleted, err := db.Table("shipping_quotes").WhereEq("expired", true).Delete(ctx)
	if err != nil {
		return err
	}
	c.Infof("Pruned %d expired shipping quotes.", deleted)
	return nil
}
```

### 2. Installing Packages in `laravel.Options`

Reusable packages bundle routes, migrations, views, and commands into `bootstrap/app.go`:

```go
func Options() laravel.Options {
	return laravel.Options{
		// Packages: []laravel.Package{bkash.Package()},
	}
}
```

## Production Gotchas and Debugging

- **Unattended prompt validation (`v0.7.0`):** Prompt defaults are now checked against `console.Required` and `console.Validate`. Test scheduled commands with `--no-interaction` before deploying.
- **Tracing long-running commands:** Long-running watcher commands have no automatic root span; start a span per loop iteration with `tracing.Start`.

> [!TIP]
> Production servers do not need the `laravel` CLI installed; every custom command runs directly from your compiled binary (`./app <command>`).

## Hands-On Mini Challenge

Write a `cod:reconcile` command for DeshCourier that counts pending COD settlements, prints a summary with `c.Infof`, and verify it with `--no-interaction`.

## Next Steps

- Learn built-in date, string, number, and lottery helpers: [Laravel Go Utilities: Date/Time, Strings, Numbers and Lottery](/laravel-go/utilities-time-strings-and-lottery-in-laravel-go)
