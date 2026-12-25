<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('supplier_profiles', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('slug')->unique();
            $table->string('pic_name', 120)->nullable();
            $table->string('whatsapp', 30)->nullable();
            $table->string('email')->nullable();
            $table->string('supplier_type', 100)->nullable();
            $table->text('address')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->string('bank_name', 80)->nullable();
            $table->string('bank_account', 80)->nullable();
            $table->string('bank_holder', 120)->nullable();
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('supplier_profile_id')
                ->nullable()
                ->after('tenant_id')
                ->constrained('supplier_profiles')
                ->nullOnDelete();
        });

        Schema::table('suppliers', function (Blueprint $table) {
            $table->foreignId('supplier_profile_id')
                ->nullable()
                ->after('tenant_id')
                ->constrained('supplier_profiles')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('suppliers', function (Blueprint $table) {
            $table->dropConstrainedForeignId('supplier_profile_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('supplier_profile_id');
        });

        Schema::dropIfExists('supplier_profiles');
    }
};
