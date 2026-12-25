<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscriptions', function (Blueprint $table): void {
            $table->foreignId('tenant_id')->nullable()->change();
            $table->foreignId('supplier_profile_id')
                ->nullable()
                ->after('tenant_id')
                ->constrained('supplier_profiles')
                ->cascadeOnDelete();

            $table->index(['supplier_profile_id', 'status']);
        });

        Schema::table('invoices', function (Blueprint $table): void {
            $table->foreignId('tenant_id')->nullable()->change();
            $table->foreignId('supplier_profile_id')
                ->nullable()
                ->after('tenant_id')
                ->constrained('supplier_profiles')
                ->cascadeOnDelete();

            $table->index(['supplier_profile_id', 'status']);
        });

        Schema::table('ai_scan_logs', function (Blueprint $table): void {
            $table->foreignId('tenant_id')->nullable()->change();
            $table->foreignId('supplier_profile_id')
                ->nullable()
                ->after('tenant_id')
                ->constrained('supplier_profiles')
                ->cascadeOnDelete();

            $table->index(['supplier_profile_id', 'created_at']);
        });

        Schema::table('purchase_orders', function (Blueprint $table): void {
            $table->decimal('subtotal_amount', 15, 2)->default(0)->after('paid_at');
            $table->decimal('shipping_distance_km', 8, 2)->nullable()->after('subtotal_amount');
            $table->decimal('shipping_cost', 15, 2)->default(0)->after('shipping_distance_km');
            $table->string('shipping_method', 60)->nullable()->after('shipping_cost');
        });

        DB::table('purchase_orders')
            ->where('subtotal_amount', 0)
            ->update([
                'subtotal_amount' => DB::raw('total_amount'),
            ]);
    }

    public function down(): void
    {
        Schema::table('purchase_orders', function (Blueprint $table): void {
            $table->dropColumn([
                'subtotal_amount',
                'shipping_distance_km',
                'shipping_cost',
                'shipping_method',
            ]);
        });

        Schema::table('ai_scan_logs', function (Blueprint $table): void {
            $table->dropIndex(['supplier_profile_id', 'created_at']);
            $table->dropConstrainedForeignId('supplier_profile_id');
        });

        Schema::table('invoices', function (Blueprint $table): void {
            $table->dropIndex(['supplier_profile_id', 'status']);
            $table->dropConstrainedForeignId('supplier_profile_id');
        });

        Schema::table('subscriptions', function (Blueprint $table): void {
            $table->dropIndex(['supplier_profile_id', 'status']);
            $table->dropConstrainedForeignId('supplier_profile_id');
        });
    }
};
