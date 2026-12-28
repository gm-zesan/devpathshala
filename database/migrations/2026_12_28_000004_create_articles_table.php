<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('articles', function (Blueprint $table): void {
            $table->id();
            $table->string('slug')->unique();
            $table->string('source_path')->unique();
            $table->string('track')->index();
            $table->string('content_type')->index();
            $table->string('category')->index();
            $table->string('difficulty')->index();
            $table->string('status')->index();
            $table->string('admin_status_override')->nullable()->index();
            $table->string('title_bn');
            $table->string('title_en');
            $table->text('summary_bn');
            $table->string('framework_version')->nullable();
            $table->date('verified_at')->nullable();
            $table->date('content_updated_at')->nullable();
            $table->unsignedSmallInteger('read_time_min')->default(1);
            $table->unsignedSmallInteger('computed_read_time_min')->default(1);
            $table->json('prerequisites');
            $table->json('frontmatter');
            $table->longText('markdown_body');
            $table->longText('html');
            $table->json('toc');
            $table->text('headings_text');
            $table->longText('plain_text');
            $table->string('content_hash', 64)->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_listed')->default(true)->index();
            $table->string('seo_title')->nullable();
            $table->string('seo_description')->nullable();
            $table->timestamp('synced_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('articles');
    }
};
