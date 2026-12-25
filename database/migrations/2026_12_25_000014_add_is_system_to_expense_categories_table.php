<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('expense_categories', function (Blueprint $table): void {
            $table->boolean('is_system')->default(false)->after('name');
            $table->string('system_key', 40)->nullable()->after('is_system');
            $table->unique(['tenant_id', 'system_key']);
        });

        $tenantIds = DB::table('tenants')->pluck('id');
        foreach ($tenantIds as $tenantId) {
            DB::table('expense_categories')->updateOrInsert(
                ['tenant_id' => $tenantId, 'system_key' => 'purchase_order'],
                [
                    'name' => 'Pembelian PO Supplier',
                    'is_system' => true,
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );
        }
    }

    public function down(): void
    {
        Schema::table('expense_categories', function (Blueprint $table): void {
            $table->dropUnique(['tenant_id', 'system_key']);
            $table->dropColumn(['is_system', 'system_key']);
        });
    }
};
