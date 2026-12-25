<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('supplier_products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('supplier_profile_id')->constrained('supplier_profiles')->cascadeOnDelete();
            $table->string('name', 150);
            $table->string('sku', 80)->nullable();
            $table->string('category_name', 100)->nullable();
            $table->string('unit', 40)->default('pcs');
            $table->decimal('price', 14, 2)->default(0);
            $table->unsignedInteger('min_order_qty')->default(1);
            $table->integer('stock')->default(0);
            $table->string('image_path')->nullable();
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['supplier_profile_id', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('supplier_products');
    }
};
