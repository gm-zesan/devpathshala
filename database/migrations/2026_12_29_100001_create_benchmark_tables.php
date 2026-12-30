<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('benchmark_datasets', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('name_bn');
            $table->string('name_en');
            $table->string('origin', 32);
            $table->string('compiler_name')->nullable();
            $table->string('compiler_url', 500)->nullable();
            $table->string('license', 120)->nullable();
            $table->string('license_url', 500)->nullable();
            $table->text('attribution_bn')->nullable();
            $table->text('attribution_en')->nullable();
            $table->text('changes_note_bn')->nullable();
            $table->text('changes_note_en')->nullable();
            $table->string('source_url', 500)->nullable();
            $table->dateTime('fetched_at')->nullable();
            $table->boolean('is_published')->default(true);
            $table->timestamps();
        });

        Schema::create('benchmark_tests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('benchmark_dataset_id')->constrained('benchmark_datasets')->cascadeOnDelete();
            $table->string('slug');
            $table->string('title');
            $table->string('author');
            $table->date('published_on')->nullable();
            $table->string('source_url', 500);
            $table->string('historical_source_url', 500)->nullable();
            $table->boolean('is_official_laravel')->default(false);
            $table->boolean('is_vendor')->default(false);
            $table->string('php_runtime', 64)->nullable();
            $table->string('php_setup')->nullable();
            $table->text('machine')->nullable();
            $table->text('workload')->nullable();
            $table->text('caveat_en')->nullable();
            $table->text('caveat_bn')->nullable();
            $table->decimal('ratio_rust_vs_php', 6, 2)->nullable();
            $table->decimal('ratio_go_vs_php', 6, 2)->nullable();
            $table->boolean('ratio_is_minimum')->default(false);
            $table->string('verification_status', 32)->default('verified');
            $table->text('verification_note')->nullable();
            $table->dateTime('source_checked_at')->nullable();
            $table->dateTime('fetched_at')->nullable();
            $table->integer('sort_order')->default(0);
            $table->boolean('is_published')->default(true);
            $table->timestamps();

            $table->unique(['benchmark_dataset_id', 'slug']);
            $table->index('published_on');
            $table->index('is_official_laravel');
        });

        Schema::create('benchmark_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('benchmark_test_id')->constrained('benchmark_tests')->cascadeOnDelete();
            $table->string('scenario', 64)->default('main');
            $table->string('stack', 32);
            $table->string('stack_label')->nullable();
            $table->string('metric', 32);
            $table->decimal('value', 14, 3);
            $table->string('unit', 16);
            $table->boolean('is_lower_bound')->default(false);
            $table->text('notes')->nullable();
            $table->string('source_url', 500)->nullable();
            $table->timestamps();

            $table->unique(['benchmark_test_id', 'scenario', 'stack', 'metric'], 'benchmark_results_unique_entry');
            $table->index(['metric', 'stack']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('benchmark_results');
        Schema::dropIfExists('benchmark_tests');
        Schema::dropIfExists('benchmark_datasets');
    }
};
