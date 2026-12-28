<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lessons', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('module_id')->constrained('modules')->cascadeOnDelete();
            $table->string('group_key')->nullable();
            $table->string('group_title_bn')->nullable();
            $table->foreignId('article_id')->nullable()->constrained('articles')->nullOnDelete();
            $table->string('lesson_key');
            $table->string('title_en');
            $table->string('title_bn');
            $table->string('content_type')->index();
            $table->string('kind')->nullable();
            $table->string('curriculum_status')->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();

            $table->unique(['module_id', 'lesson_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lessons');
    }
};
