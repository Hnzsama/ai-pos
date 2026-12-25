<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('payment_methods', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('supplier_profile_id')
                ->nullable()
                ->constrained('supplier_profiles')
                ->cascadeOnDelete();
            $table->string('code', 40);
            $table->string('name', 80);
            $table->string('group', 30); // va, qris, ewallet, cstore
            $table->string('fee_type', 15)->default('fixed'); // fixed, percent
            $table->decimal('fee_value', 10, 2)->default(0);
            $table->boolean('is_active')->default(false);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['supplier_profile_id', 'is_active']);
            $table->unique(['supplier_profile_id', 'code']);
        });

        Schema::table('invoices', function (Blueprint $table): void {
            $table->string('payment_method_code', 40)->nullable()->after('payment_type');
            $table->unsignedBigInteger('subtotal_amount')->default(0)->after('amount');
            $table->unsignedBigInteger('admin_fee')->default(0)->after('subtotal_amount');
            $table->string('va_number', 80)->nullable()->after('midtrans_redirect_url');
            $table->string('bill_key', 80)->nullable()->after('va_number');
            $table->string('biller_code', 40)->nullable()->after('bill_key');
            $table->text('qr_url')->nullable()->after('biller_code');
            $table->timestamp('payment_expires_at')->nullable()->after('qr_url');
            $table->string('midtrans_status', 40)->nullable()->after('payment_expires_at');
        });
    }

    public function down(): void
    {
        Schema::table('invoices', function (Blueprint $table): void {
            $table->dropColumn([
                'payment_method_code',
                'subtotal_amount',
                'admin_fee',
                'va_number',
                'bill_key',
                'biller_code',
                'qr_url',
                'payment_expires_at',
                'midtrans_status',
            ]);
        });

        Schema::dropIfExists('payment_methods');
    }
};
