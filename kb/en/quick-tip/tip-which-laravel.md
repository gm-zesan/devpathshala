---
id: "tip-which-laravel"
slug: "tip-which-laravel"
locale: "en"
translation_key: "tip-which-laravel"
title_bn: "কোন laravel বাইনারি চলছে তা আগে যাচাই করো"
title_en: "Check which laravel binary you are running"
summary_bn: "Laravel Herd বা Composer ইনস্টলারের সাথে নতুন Laravel CLI-এর PATH কনফ্লিক্ট ১ কমান্ডে ধরার ও ঠিক করার উপায়।"
summary_en: "How to detect and fix PATH conflicts between the new Laravel CLI and Laravel Herd or the Composer installer in one command."
content_type: "quick-tip"
track: "laravel-rust"
category: "cli"
tags: ["cli","installation","path","quick-tip"]
difficulty: "beginner"
framework_version: "0.7.0"
verified_at: "2026-12-28"
read_time_min: 2
prerequisites: []
updated_at: "2026-12-28"
status: "verified"
sources:
  - label: "Laravel Rust Docs - Installation (Resolving PATH conflicts)"
    url: "https://laravel.com/rust/docs/installation"
    kind: "official-docs"
---

# Check which laravel binary you are running

**Problem:** When you run `laravel new desh-courier --rust`, it either doesn't recognize the `--rust` option or it triggers the older PHP installer.

```bash
laravel --version
# The correct output must start with "Laravel CLI ..."

# To see all binaries on macOS / Linux:
which -a laravel

# In Windows PowerShell:
Get-Command laravel -All
```

**Why this works:** Both Laravel Herd and the older Composer `laravel/installer` install a binary named `laravel`. The new Laravel CLI resides in the `~/.laravel/bin` folder, so you must ensure `~/.laravel/bin` appears first in your PATH within your shell profile (`~/.zshrc` or `~/.bashrc`).

> [!WARNING]
> After updating your PATH, be sure to open a new terminal window and check `laravel --version` again. If you no longer need the old Composer installer, remove it using `composer global remove laravel/installer`.

**Official Docs:** [Installation - Resolving PATH conflicts](https://laravel.com/rust/docs/installation)
