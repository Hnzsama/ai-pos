<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('supplier_product_units', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('supplier_product_id')->constrained('supplier_products')->cascadeOnDelete();
            $table->string('unit', 40);
            $table->unsignedInteger('unit_qty')->default(1);
            $table->string('unit_note', 120)->nullable();
            $table->decimal('price', 14, 2)->default(0);
            $table->timestamps();

            $table->index(['supplier_product_id', 'unit']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('supplier_product_units');
    }
};
