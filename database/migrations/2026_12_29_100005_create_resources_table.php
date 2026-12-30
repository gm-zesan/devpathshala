<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('resources', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->string('category', 32);
            $table->json('tracks');
            $table->string('url', 500);
            $table->string('title_bn');
            $table->string('title_en');
            $table->text('description_bn')->nullable();
            $table->text('description_en')->nullable();
            $table->boolean('is_official')->default(true);
            $table->boolean('is_featured')->default(false);
            $table->integer('sort_order')->default(0);
            $table->boolean('is_published')->default(true);
            $table->unsignedSmallInteger('http_status')->nullable();
            $table->dateTime('link_checked_at')->nullable();
            $table->string('source_url', 500)->nullable();
            $table->dateTime('fetched_at')->nullable();
            $table->timestamps();

            $table->index(['category', 'sort_order']);
            $table->index('is_published');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('resources');
    }
};
