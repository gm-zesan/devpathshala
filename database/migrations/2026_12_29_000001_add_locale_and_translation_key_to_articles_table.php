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
        Schema::table('articles', function (Blueprint $table): void {
            $table->string('locale', 10)->default('bn')->index()->after('source_path');
            $table->string('translation_key')->nullable()->index()->after('slug');
        });

        DB::table('articles')->update([
            'locale' => 'bn',
            'translation_key' => DB::raw('slug'),
        ]);

        Schema::table('articles', function (Blueprint $table): void {
            $table->dropUnique(['slug']);
            $table->unique(['locale', 'slug']);
        });

        Schema::table('tracks', function (Blueprint $table): void {
            $table->text('description_en')->nullable()->after('description_bn');
        });
    }

    public function down(): void
    {
        Schema::table('tracks', function (Blueprint $table): void {
            $table->dropColumn('description_en');
        });

        Schema::table('articles', function (Blueprint $table): void {
            $table->dropUnique(['locale', 'slug']);
            $table->unique('slug');
            $table->dropColumn(['locale', 'translation_key']);
        });
    }
};
