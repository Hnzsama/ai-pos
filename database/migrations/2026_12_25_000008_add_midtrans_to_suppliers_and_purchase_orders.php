<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('supplier_profiles', function (Blueprint $table): void {
            $table->boolean('midtrans_enabled')->default(false)->after('bank_holder');
            $table->boolean('midtrans_is_production')->default(false)->after('midtrans_enabled');
            $table->text('midtrans_server_key')->nullable()->after('midtrans_is_production');
            $table->string('midtrans_client_key', 150)->nullable()->after('midtrans_server_key');
        });

        Schema::table('purchase_orders', function (Blueprint $table): void {
            $table->string('payment_method', 20)->default('cash')->after('payment_status');
            $table->string('midtrans_order_id', 100)->nullable()->after('payment_method');
            $table->string('midtrans_snap_token', 255)->nullable()->after('midtrans_order_id');
            $table->text('midtrans_redirect_url')->nullable()->after('midtrans_snap_token');
        });
    }

    public function down(): void
    {
        Schema::table('purchase_orders', function (Blueprint $table): void {
            $table->dropColumn([
                'payment_method',
                'midtrans_order_id',
                'midtrans_snap_token',
                'midtrans_redirect_url',
            ]);
        });

        Schema::table('supplier_profiles', function (Blueprint $table): void {
            $table->dropColumn([
                'midtrans_enabled',
                'midtrans_is_production',
                'midtrans_server_key',
                'midtrans_client_key',
            ]);
        });
    }
};
