<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('releases', function (Blueprint $table) {
            $table->boolean('is_published')->default(true)->after('needs_summary');
            $table->index(['is_published', 'released_at']);
        });
    }

    public function down(): void
    {
        Schema::table('releases', function (Blueprint $table) {
            $table->dropIndex(['is_published', 'released_at']);
            $table->dropColumn('is_published');
        });
    }
};
