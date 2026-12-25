<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('supplier_stores', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('supplier_profile_id')->constrained('supplier_profiles')->cascadeOnDelete();
            $table->string('name', 150);
            $table->string('owner_name', 100)->nullable();
            $table->string('whatsapp', 30);
            $table->string('address', 500)->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['supplier_profile_id', 'name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('supplier_stores');
    }
};
