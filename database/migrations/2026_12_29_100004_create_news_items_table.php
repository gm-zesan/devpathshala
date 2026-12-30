<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('news_items', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('kind', 32);
            $table->json('tracks');
            $table->string('framework', 32)->nullable();
            $table->string('version', 64)->nullable();
            $table->dateTime('published_at');
            $table->string('source_name');
            $table->string('source_url', 500);
            $table->string('title_bn');
            $table->string('title_en');
            $table->text('summary_bn');
            $table->text('summary_en');
            $table->json('tags')->nullable();
            $table->string('status', 32)->default('draft');
            $table->boolean('is_official_source')->default(true);
            $table->unsignedSmallInteger('http_status')->nullable();
            $table->dateTime('link_checked_at')->nullable();
            $table->dateTime('fetched_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'published_at']);
            $table->index('kind');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('news_items');
    }
};
