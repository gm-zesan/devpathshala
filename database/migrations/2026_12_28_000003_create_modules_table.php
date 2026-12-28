<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('modules', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('track_id')->constrained('tracks')->cascadeOnDelete();
            $table->string('module_key');
            $table->string('slug')->index();
            $table->string('title_en');
            $table->string('title_bn');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['track_id', 'module_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('modules');
    }
};
