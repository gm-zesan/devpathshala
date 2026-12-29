---
id: "laravel-go-cli-cheat-sheet"
slug: "laravel-go-cli-cheat-sheet"
locale: "bn"
translation_key: "laravel-go-cli-cheat-sheet"
title_bn: "Laravel Go CLI চিট শিট: প্রতিদিনের laravel, ./app ও কাস্টম কনসোল কমান্ড"
title_en: "Laravel Go CLI Cheat Sheet: Every laravel and ./app Command"
summary_bn: "Laravel Go (v0.7.0)-এ php artisan-এর বদলে ডেভেলপমেন্টে laravel ও প্রোডাকশনে ./app বাইনারির সব কমান্ড, মাইগ্রেশন, সিডার, কিউ, শিডিউলার এবং কাস্টম Go কমান্ড লেখার পূর্ণাঙ্গ চিট শিট।"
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

# Laravel Go CLI চিট শিট: প্রতিদিনের `laravel», `./app» ও কাস্টম কনসোল কমান্ড

Laravel PHP-তে আমরা অভ্যস্ত `php artisan» টাইপ করতে। Laravel Go-তে এর জায়গা নিয়েছে দুটি রূপ:
1. **ডেভেলপমেন্টে (`laravel <command>»)**: `laravel» CLI তোমার Go কোড কম্পাইল করে কমান্ডটা চালায়।
2. **প্রোডাকশনে (`./app <command>»)**: তোমার কম্পাইল করা সিঙ্গেল বাইনারি `./app» নিজেই সব কমান্ড (মাইগ্রেশন, কিউ, শিডিউলার, কাস্টম কমান্ড) চালায়। সার্ভারে Go বা সোর্স কোডের কোনো প্রয়োজন নেই!

## কী শিখবে

- `php artisan»-এর প্রতিটি চেনা কমান্ডের Laravel Go (ডেভ ও প্রোডাকশন) প্রতিরূপ।
- কোন কাজগুলো `laravel» করে আর কোনগুলো Go-এর নিজস্ব টুলচেইন (`go test», `go build», `go mod tidy») করে।
- DeshCourier-এর জন্য নিজের কাস্টম কনসোল কমান্ড (`parcels:archive») তৈরি, ফ্ল্যাগ যোগ ও রেজিস্টার করা।
- `v0.6.0» ও `v0.7.0»-এর স্ট্রিক্ট কমান্ড সিগনেচার ও `--no-interaction» প্রম্পট ভ্যালিডেশন গটচা।

## সহজ তুলনা (`php artisan» বনাম Laravel Go CLI)

| কাজ | Laravel PHP (`php artisan») | Laravel Go (Dev) | Laravel Go (Prod Binary) |
| --- | --- | --- | --- |
| ডেভ / অ্যাপ সার্ভার | `php artisan serve» | `laravel serve» | `./app» |
| সব কমান্ডের তালিকা | `php artisan list» | `laravel list» | `./app list» |
| কমান্ড হেল্প | `php artisan help route:list» | `laravel help route:list» | `./app help route:list» |
| রাউট তালিকা | `php artisan route:list» | `laravel route:list» | `./app route:list» |
| মাইগ্রেশন তৈরি | `php artisan make:migration ...» | `laravel make:migration create_parcels_table» | (শুধু ডেভে) |
| মাইগ্রেশন রান | `php artisan migrate» | `laravel migrate» | `./app migrate --force» |
| রোলব্যাক | `php artisan migrate:rollback» | `laravel migrate:rollback» | `./app migrate:rollback --force» |
| ফ্রেশ + সিড | `php artisan migrate:fresh --seed» | `laravel migrate:fresh --seed» | (প্রোডাকশনে নয়!) |
| সিডার রান | `php artisan db:seed» | `laravel db:seed» / `laravel db:seed hubs» | `./app db:seed --force» |
| কিউ ওয়ার্কার | `php artisan queue:work» | `laravel queue:work» | `./app queue:work» |
| শিডিউলার | `php artisan schedule:run» | `laravel schedule:run» | `./app schedule:run» |
| অ্যাপ কী জেনারেট | `php artisan key:generate» | `laravel key:generate» | `./app key:generate» |
| কাস্টম কমান্ড তৈরি | `php artisan make:command ...» | `laravel make:command parcels:archive» | (শুধু ডেভে) |
| টেস্ট চালানো | `php artisan test» | `go test ./...» | (CI / Dev) |

নিচে কাস্টম কমান্ডের স্ট্রাকচার PHP আর Go-তে পাশাপাশি দেখো:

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
	flags.IntVar(&p.days, "days", 90, "Archive parcels delivered more than this many `days» ago")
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

## ডেভ বনাম প্রোডাকশন কমান্ড ফ্লো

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

## কখন ব্যবহার করবে, কখন করবে না

| কাজ | কোন টুল ব্যবহার করবে | কেন? |
| --- | --- | --- |
| ডেভে মাইগ্রেশন, সিড, সার্ভার, স্ক্যাফোল্ড | `laravel <cmd>» | স্বয়ংক্রিয়ভাবে রিবিল্ড করে অ্যাপের কনটেক্সটে কমান্ড চালায় |
| ইউনিট/ফিচার টেস্ট, ডিপেন্ডেন্সি ম্যানেজমেন্ট, বিল্ড | `go test», `go mod tidy», `go build» | Go-এর নিজস্ব ফাস্ট টুলচেইন সরাসরি ব্যবহার করাই স্ট্যান্ডার্ড |
| প্রোডাকশন সার্ভার বা Docker কন্টেইনার | `./app <cmd>» | সার্ভারে Go কম্পাইলার বা সোর্স কোড না রেখেই নিরাপদ এক্সিকিউশন |

## ধাপে ধাপে ইমপ্লিমেন্টেশন

### ১. প্রতিদিনের দরকারি ফ্ল্যাগগুলো

প্রতিটি কমান্ডে কমন কিছু ফ্ল্যাগ কাজ করে:
- `--help» বা `-h»: কমান্ডের আর্গুমেন্ট ও অপশন দেখায়।
- `--quiet» (`-q») ও `--verbose» (`-v»): আউটপুটের পরিমাণ নিয়ন্ত্রণ করে।
- `--no-interaction»: কোনো ইন্টারঅ্যাক্টিভ প্রশ্ন না করে ডিফল্ট ভ্যালু নিয়ে চলে (CI/Cron-এর জন্য জরুরি)।
- `--force»: প্রোডাকশন এনভায়রনমেন্টে `migrate» বা `db:seed» চালানোর জন্য বাধ্যতামূলক।

### ২. কাস্টম কমান্ড জেনারেট ও রান করা

```bash
laravel make:command parcels:archive
```

এটি `commands/archive_parcels.go» ফাইল তৈরি করে এবং অটোমেটিক `commands/commands.go»-এর `All» স্লাইসে যোগ করে দেয়। এরপর চালাও:

```bash
laravel parcels:archive --days=60
laravel parcels:archive --help
```

### ৩. প্রোডাকশন Cron ও Systemd সেটআপ

প্রোডাকশন সার্ভারে শিডিউলার চালাতে `crontab -e»-এ শুধু এই এক লাইন দিলেই হবে:

```bash
* * * * * cd /srv/desh-courier && ./app schedule:run >> /dev/null 2>&1
```

আর ডিপ্লয় স্ক্রিপ্টে নতুন বাইনারি কপি করে রিস্টার্টের আগে:

```bash
./app migrate --force
```

## প্রোডাকশন গটচা ও ডিবাগিং

> [!WARNING]
> **`v0.6.0» ব্রেকিং চেঞ্জ (অপশনাল মেথড সিগনেচার):** কমান্ডে `Aliases» বা `WithTicks»-এর মতো অপশনাল মেথড ভুল সিগনেচারে লিখলে বা ভ্যালু রেজিস্ট্রেশনে পয়েন্টার রিসিভার দিলে `v0.6.0+» এখন আর চুপ করে এড়িয়ে যায় না; অ্যাপ স্টার্ট হওয়ার সময়ই স্পষ্ট এরর দিয়ে থেমে যায়। আর `WithTicks» ব্যবহার করলে অবশ্যই `LongRunning» মেথডও ডিফাইন করতে হবে।

> [!NOTE]
> **`v0.7.0» বিহেভিয়ার চেঞ্জ (Unattended Prompts):** `v0.7.0» থেকে কমান্ডের প্রম্পটে দেওয়া ডিফল্ট ভ্যালুগুলোও `console.Required» ও `console.Validate» দিয়ে চেক করা হয়। তাই কোনো শিডিউল্ড বা ডিপ্লয় কমান্ড সার্ভারে তোলার আগে অবশ্যই একবার `laravel <cmd> --no-interaction» চালিয়ে টেস্ট করে নাও।

1. **`make:model» বা `make:controller» খুঁজলে পাবে না**: Laravel Go ইচ্ছাকৃতভাবে এগুলো রাখেনি, কারণ Go স্ট্রাক্ট আর ফাংশন হাতে লিখতেই কয়েক সেকেন্ড লাগে।
2. **কনসোল কমান্ডে `r *web.Request» নেই**: কমান্ড `ctx context.Context» পায়, তাই সেশন বা কুকি এখানে কাজ করে না। তবে `db», `model», `config.From(ctx)», এবং `services.From(ctx)» পুরোপুরি কাজ করে।

## নিজে চেষ্টা করো

**মিনি চ্যালেঞ্জ (৫ মিনিট):**
DeshCourier-এর জন্য `hubs:stats» নামে একটি কাস্টম কমান্ড বানাও যেটা `--district» অপশন নেবে (ডিফল্ট `"Dhaka"»), ওই জেলার সব হাবের সংখ্যা গুনে `c.Successf(...)» দিয়ে প্রিন্ট করবে, এবং `--no-interaction» ফ্ল্যাগ দিয়ে টেস্ট করো।

> [!TIP]
> **সমাধানের ইঙ্গিত:** `laravel make:command hubs:stats» চালাও, `Flags(flags *flag.FlagSet)»-এ `flags.StringVar(&cmd.district, "district", "Dhaka", "District name")» যোগ করো, এবং `db.Table("hubs").WhereEq("district", cmd.district).Count(ctx)» ব্যবহার করো।

## পরবর্তী ধাপ

CLI আর কমান্ড পরিষ্কার হয়ে গেলে এবার শিখো Laravel Go-র আসল প্রাণ: [Laravel Go-তে রাউটিং ও হ্যান্ডলার: ফাংশন, Route Model Binding ও net/http ইন্টারঅপ](/learn/laravel-go/routing-and-handlers-in-laravel-go)।
