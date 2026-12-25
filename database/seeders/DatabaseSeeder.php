<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $this->call([
            UnitSeeder::class,
            SupplierCategorySeeder::class,
            PaymentMethodSeeder::class,
            PlanAndAdminSeeder::class,
            DemoTenantSeeder::class,
            ProductImageSeeder::class,
            SupplierPortalSeeder::class,
            RealisticActivitySeeder::class,
        ]);
    }
}
