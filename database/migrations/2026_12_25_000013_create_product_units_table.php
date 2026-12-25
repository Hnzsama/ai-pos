<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('product_units', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('unit', 40);
            $table->decimal('conversion_qty', 12, 2)->default(1);
            $table->decimal('selling_price', 14, 2)->default(0);
            $table->string('sku', 100)->nullable();
            $table->timestamps();

            $table->index(['product_id', 'unit']);
        });

        Schema::table('transaction_items', function (Blueprint $table): void {
            $table->foreignId('product_unit_id')->nullable()->after('product_id')->constrained('product_units')->nullOnDelete();
            $table->decimal('conversion_qty', 12, 2)->default(1)->after('qty');
        });
    }

    public function down(): void
    {
        Schema::table('transaction_items', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('product_unit_id');
            $table->dropColumn('conversion_qty');
        });

        Schema::dropIfExists('product_units');
    }
};
