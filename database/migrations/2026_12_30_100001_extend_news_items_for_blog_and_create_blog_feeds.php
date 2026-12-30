<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('news_items', function (Blueprint $table) {
            $table->string('entry_type', 32)->default('news')->after('slug');
            $table->boolean('is_own')->default(false)->after('entry_type');
            $table->string('platform', 64)->nullable()->after('is_own');
            $table->mediumText('body_markdown_bn')->nullable()->after('summary_en');
            $table->mediumText('body_markdown_en')->nullable()->after('body_markdown_bn');
            $table->mediumText('body_html_bn')->nullable()->after('body_markdown_en');
            $table->mediumText('body_html_en')->nullable()->after('body_html_bn');
            $table->json('toc_bn')->nullable()->after('body_html_en');
            $table->json('toc_en')->nullable()->after('toc_bn');
            $table->string('cover_image_path', 500)->nullable()->after('toc_en');
            $table->string('cover_image_url', 500)->nullable()->after('cover_image_path');
            $table->unsignedSmallInteger('reading_time_min')->nullable()->after('cover_image_url');
            $table->foreignId('author_user_id')->nullable()->after('reading_time_min')->constrained('users')->nullOnDelete();
            $table->string('seo_title_bn', 255)->nullable()->after('author_user_id');
            $table->string('seo_title_en', 255)->nullable()->after('seo_title_bn');
            $table->string('seo_description_bn', 500)->nullable()->after('seo_title_en');
            $table->string('seo_description_en', 500)->nullable()->after('seo_description_bn');
            $table->string('canonical_url', 500)->nullable()->after('seo_description_en');

            $table->string('source_url', 500)->nullable()->change();
            $table->unique('source_url', 'news_items_source_url_unique');
            $table->index(['entry_type', 'status', 'published_at'], 'news_items_blog_listing_idx');
            $table->index(['is_own', 'status', 'published_at'], 'news_items_own_listing_idx');
        });

        Schema::create('blog_feeds', function (Blueprint $table) {
            $table->id();
            $table->string('name', 180);
            $table->string('platform', 64);
            $table->string('feed_url', 500)->unique();
            $table->string('locale', 8)->default('en');
            $table->boolean('auto_publish')->default(false);
            $table->boolean('is_active')->default(true);
            $table->dateTime('last_fetched_at')->nullable();
            $table->string('last_status', 32)->nullable();
            $table->text('last_error')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('blog_feeds');

        Schema::table('news_items', function (Blueprint $table) {
            $table->dropIndex('news_items_blog_listing_idx');
            $table->dropIndex('news_items_own_listing_idx');
            $table->dropUnique('news_items_source_url_unique');
            $table->dropConstrainedForeignId('author_user_id');
            $table->dropColumn([
                'entry_type',
                'is_own',
                'platform',
                'body_markdown_bn',
                'body_markdown_en',
                'body_html_bn',
                'body_html_en',
                'toc_bn',
                'toc_en',
                'cover_image_path',
                'cover_image_url',
                'reading_time_min',
                'seo_title_bn',
                'seo_title_en',
                'seo_description_bn',
                'seo_description_en',
                'canonical_url',
            ]);
        });
    }
};
