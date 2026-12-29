<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('newsletter_subscribers', function (Blueprint $table): void {
            if (! Schema::hasColumn('newsletter_subscribers', 'confirmed_at')) {
                $table->timestamp('confirmed_at')->nullable()->index()->after('subscribed_at');
            }
        });

        // Backfill missing unsubscribe tokens non-destructively (keep existing tokens)
        DB::table('newsletter_subscribers')
            ->whereNull('unsubscribe_token')
            ->orderBy('id')
            ->chunkById(200, function ($rows): void {
                foreach ($rows as $row) {
                    DB::table('newsletter_subscribers')
                        ->where('id', $row->id)
                        ->update(['unsubscribe_token' => Str::random(48)]);
                }
            });

        // Keep existing active subscribers confirmed
        DB::table('newsletter_subscribers')
            ->whereNull('confirmed_at')
            ->whereNull('unsubscribed_at')
            ->update(['confirmed_at' => DB::raw('subscribed_at')]);

        Schema::table('newsletter_campaigns', function (Blueprint $table): void {
            if (! Schema::hasColumn('newsletter_campaigns', 'failed_count')) {
                $table->unsignedInteger('failed_count')->default(0)->after('sent_count');
            }
        });

        if (DB::getDriverName() !== 'sqlite') {
            Schema::table('newsletter_campaigns', function (Blueprint $table): void {
                $table->mediumText('body_markdown')->change();
            });
        }

        if (! Schema::hasTable('newsletter_campaign_deliveries')) {
            Schema::create('newsletter_campaign_deliveries', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('campaign_id')->constrained('newsletter_campaigns')->cascadeOnDelete();
                $table->foreignId('subscriber_id')->constrained('newsletter_subscribers')->cascadeOnDelete();
                $table->string('status', 20)->default('pending')->index();
                $table->text('error')->nullable();
                $table->timestamp('sent_at')->nullable();
                $table->timestamps();

                $table->unique(['campaign_id', 'subscriber_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('newsletter_campaign_deliveries');

        Schema::table('newsletter_campaigns', function (Blueprint $table): void {
            if (Schema::hasColumn('newsletter_campaigns', 'failed_count')) {
                $table->dropColumn('failed_count');
            }
        });

        if (DB::getDriverName() !== 'sqlite') {
            Schema::table('newsletter_campaigns', function (Blueprint $table): void {
                $table->text('body_markdown')->change();
            });
        }

        Schema::table('newsletter_subscribers', function (Blueprint $table): void {
            if (Schema::hasColumn('newsletter_subscribers', 'confirmed_at')) {
                $table->dropColumn('confirmed_at');
            }
        });
    }
};
