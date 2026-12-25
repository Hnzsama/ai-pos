<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('store_notifications', function (Blueprint $table): void {
            $table->unsignedBigInteger('tenant_id')->nullable()->change();
            $table->foreignId('supplier_profile_id')
                ->nullable()
                ->after('tenant_id')
                ->constrained('supplier_profiles')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('store_notifications', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('supplier_profile_id');
            $table->unsignedBigInteger('tenant_id')->nullable(false)->change();
        });
    }
};
