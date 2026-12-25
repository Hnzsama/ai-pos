<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('supplier_products', function (Blueprint $table): void {
            $table->unsignedInteger('unit_qty')->default(1)->after('unit');
            $table->string('unit_note', 120)->nullable()->after('unit_qty');
        });

        Schema::table('purchase_order_items', function (Blueprint $table): void {
            $table->unsignedInteger('unit_qty')->default(1)->after('unit');
            $table->string('unit_note', 120)->nullable()->after('unit_qty');
        });
    }

    public function down(): void
    {
        Schema::table('purchase_order_items', function (Blueprint $table): void {
            $table->dropColumn(['unit_qty', 'unit_note']);
        });

        Schema::table('supplier_products', function (Blueprint $table): void {
            $table->dropColumn(['unit_qty', 'unit_note']);
        });
    }
};
