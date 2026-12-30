<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('data_refresh_runs', function (Blueprint $table) {
            $table->id();
            $table->string('target', 32);
            $table->string('trigger', 32);
            $table->string('status', 32);
            $table->dateTime('started_at');
            $table->dateTime('finished_at')->nullable();
            $table->unsignedInteger('items_created')->default(0);
            $table->unsignedInteger('items_updated')->default(0);
            $table->unsignedInteger('requests_made')->default(0);
            $table->unsignedInteger('rate_limit_remaining')->nullable();
            $table->text('message')->nullable();
            $table->json('errors')->nullable();
            $table->foreignId('triggered_by_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['target', 'started_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('data_refresh_runs');
    }
};
