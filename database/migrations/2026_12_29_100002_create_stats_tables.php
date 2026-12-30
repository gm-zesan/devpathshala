<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('github_repositories', function (Blueprint $table) {
            $table->id();
            $table->string('full_name')->unique();
            $table->string('framework', 32);
            $table->string('role', 32);
            $table->string('html_url', 500);
            $table->text('description')->nullable();
            $table->string('default_branch', 64)->default('0.x');
            $table->string('license', 64)->nullable();
            $table->dateTime('repo_created_at')->nullable();
            $table->timestamps();
        });

        Schema::create('stat_snapshots', function (Blueprint $table) {
            $table->id();
            $table->string('subject_type', 32);
            $table->string('subject_key', 120);
            $table->date('snapshot_date');
            $table->dateTime('captured_at');
            $table->json('metrics');
            $table->string('source_url', 500)->nullable();
            $table->boolean('is_partial')->default(false);
            $table->timestamps();

            $table->unique(['subject_type', 'subject_key', 'snapshot_date'], 'stat_snapshots_unique_day');
            $table->index('snapshot_date');
        });

        Schema::create('crate_daily_downloads', function (Blueprint $table) {
            $table->id();
            $table->string('crate', 120);
            $table->date('date');
            $table->unsignedBigInteger('downloads')->default(0);
            $table->boolean('is_partial')->default(false);
            $table->dateTime('fetched_at')->nullable();
            $table->timestamps();

            $table->unique(['crate', 'date']);
        });

        Schema::create('crate_versions', function (Blueprint $table) {
            $table->id();
            $table->string('crate', 120);
            $table->string('version', 64);
            $table->dateTime('published_at')->nullable();
            $table->unsignedBigInteger('downloads')->default(0);
            $table->boolean('yanked')->default(false);
            $table->dateTime('fetched_at')->nullable();
            $table->timestamps();

            $table->unique(['crate', 'version']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('crate_versions');
        Schema::dropIfExists('crate_daily_downloads');
        Schema::dropIfExists('stat_snapshots');
        Schema::dropIfExists('github_repositories');
    }
};
