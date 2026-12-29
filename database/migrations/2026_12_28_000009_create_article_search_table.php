<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'sqlite') {
            DB::statement(<<<'SQL'
                CREATE VIRTUAL TABLE article_search USING fts5(
                    slug UNINDEXED,
                    title_bn,
                    title_en,
                    summary_bn,
                    headings_text,
                    tags,
                    plain_text,
                    tokenize = 'unicode61 remove_diacritics 0'
                )
            SQL);

            return;
        }

        Schema::create('article_search', function (Blueprint $table): void {
            $table->unsignedBigInteger('rowid')->primary();
            $table->string('slug')->index();
            $table->text('title_bn');
            $table->text('title_en');
            $table->text('summary_bn');
            $table->mediumText('headings_text');
            $table->text('tags');
            $table->mediumText('plain_text');
            $table->fullText(
                ['title_bn', 'title_en', 'summary_bn', 'headings_text', 'tags', 'plain_text'],
                'article_search_fulltext'
            );
        });
    }

    public function down(): void
    {
        DB::statement('DROP TABLE IF EXISTS article_search');
    }
};
