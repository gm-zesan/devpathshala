<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('releases', function (Blueprint $table) {
            $table->id();
            $table->string('framework', 32);
            $table->string('version', 64);
            $table->string('tag', 64)->nullable();
            $table->dateTime('released_at');
            $table->string('released_at_source', 120)->default('git tag');
            $table->dateTime('git_tag_date')->nullable();
            $table->string('git_tag_kind', 32)->nullable();
            $table->string('commit_sha', 64)->nullable();
            $table->date('changelog_date')->nullable();
            $table->string('channel', 32)->default('beta');
            $table->boolean('yanked')->default(false);
            $table->boolean('has_changelog_entry')->default(false);
            $table->json('highlights_bn');
            $table->json('highlights_en');
            $table->json('breaking_changes_bn');
            $table->json('breaking_changes_en');
            $table->string('compare_url', 500)->nullable();
            $table->string('upgrade_guide_url', 500)->nullable();
            $table->string('source_url', 500);
            $table->json('links')->nullable();
            $table->boolean('changes_verified')->default(true);
            $table->boolean('summary_locked')->default(false);
            $table->boolean('needs_summary')->default(false);
            $table->dateTime('fetched_at')->nullable();
            $table->timestamps();

            $table->unique(['framework', 'version']);
            $table->index('released_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('releases');
    }
};
