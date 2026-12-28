<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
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
    }

    public function down(): void
    {
        DB::statement('DROP TABLE IF EXISTS article_search');
    }
};
