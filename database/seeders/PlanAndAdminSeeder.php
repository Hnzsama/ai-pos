<?php

namespace Database\Seeders;

use App\Models\Plan;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class PlanAndAdminSeeder extends Seeder
{
    public function run(): void
    {
        $freePlan = Plan::query()->firstOrCreate(
            ['slug' => 'basic'],
            [
                'name' => 'Free / Basic',
                'description' => 'Operasional kasir POS & stok manual tanpa batas untuk toko yang baru mulai.',
                'price' => 0,
                'duration_days' => 30,
                'ai_quota' => 0,
                'features' => [
                    'Kasir POS mobile-first',
                    'Manajemen barang & jasa',
                    'Stok masuk & keluar manual',
                    'Notifikasi stok kritikal & WA Supplier',
                    'Laporan Laba Rugi & Margin',
                ],
                'is_active' => true,
                'sort_order' => 1,
            ],
        );

        $proPlan = Plan::query()->firstOrCreate(
            ['slug' => 'pro-ai'],
            [
                'name' => 'Pro AI',
                'description' => 'Cocok untuk toko retail & UMKM aktif dengan kuota 150 scan kamera AI per bulan.',
                'price' => 99000,
                'duration_days' => 30,
                'ai_quota' => 150,
                'features' => [
                    'Semua fitur Free / Basic',
                    '150 scan AI Camera / bulan',
                    'Deteksi multi-barang otomatis',
                    'Stok Opname & Kartu Stok lengkap',
                    'Export CSV laporan keuangan',
                ],
                'is_active' => true,
                'sort_order' => 2,
            ],
        );

        Plan::query()->firstOrCreate(
            ['slug' => 'unlimited-ai'],
            [
                'name' => 'Unlimited AI',
                'target_role' => Plan::ROLE_TENANT,
                'description' => 'Akses penuh AI Camera Stock Recognition tanpa batas kuota untuk operasional cepat.',
                'price' => 249000,
                'duration_days' => 30,
                'ai_quota' => -1,
                'features' => [
                    'Semua fitur Pro AI',
                    'Scan AI Camera tanpa batas',
                    'Prioritas pemrosesan AI',
                    'Dukungan multi-kategori & opname cepat',
                ],
                'is_active' => true,
                'sort_order' => 3,
            ],
        );

        Plan::query()->updateOrCreate(
            ['slug' => 'supplier-basic'],
            [
                'name' => 'Supplier Gratis',
                'target_role' => Plan::ROLE_SUPPLIER,
                'description' => 'Kelola katalog grosir, pesanan PO toko, dan barang masuk manual tanpa batas.',
                'price' => 0,
                'duration_days' => 30,
                'ai_quota' => 0,
                'features' => [
                    'Katalog grosir & stok produk',
                    'Terima & kelola pesanan PO toko',
                    'Hitung ongkir jarak otomatis (OSRM)',
                    'Daftar toko langganan & tempo',
                    'Input barang masuk manual',
                ],
                'is_active' => true,
                'sort_order' => 1,
            ],
        );

        Plan::query()->updateOrCreate(
            ['slug' => 'supplier-pro-ai'],
            [
                'name' => 'Supplier Pro AI',
                'target_role' => Plan::ROLE_SUPPLIER,
                'description' => 'Untuk distributor aktif dengan kuota 150 scan kamera AI barang masuk per bulan.',
                'price' => 99000,
                'duration_days' => 30,
                'ai_quota' => 150,
                'features' => [
                    'Semua fitur Supplier Gratis',
                    '150 scan AI Camera barang masuk / bulan',
                    'Deteksi multi-barang dari foto restok',
                    'Notifikasi & tab stok menipis',
                    'Laporan penjualan & piutang tempo',
                ],
                'is_active' => true,
                'sort_order' => 2,
            ],
        );

        Plan::query()->updateOrCreate(
            ['slug' => 'supplier-unlimited-ai'],
            [
                'name' => 'Supplier Unlimited AI',
                'target_role' => Plan::ROLE_SUPPLIER,
                'description' => 'Scan AI barang masuk gudang tanpa batas kuota untuk supplier skala besar.',
                'price' => 249000,
                'duration_days' => 30,
                'ai_quota' => -1,
                'features' => [
                    'Semua fitur Supplier Pro AI',
                    'Scan AI barang masuk tanpa batas',
                    'Prioritas pemrosesan AI gudang',
                    'Dukungan katalog grosir skala besar',
                ],
                'is_active' => true,
                'sort_order' => 3,
            ],
        );

        $admin = User::query()->firstOrCreate(
            ['email' => 'admin@aipos.test'],
            [
                'name' => 'Super Admin',
                'password' => Hash::make('password'),
                'role' => User::ROLE_ADMIN,
                'tenant_id' => null,
                'is_active' => true,
                'email_verified_at' => now(),
            ],
        );
    }
}
