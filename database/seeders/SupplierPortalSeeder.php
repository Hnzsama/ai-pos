<?php

namespace Database\Seeders;

use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\Supplier;
use App\Models\SupplierProduct;
use App\Models\SupplierProfile;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class SupplierPortalSeeder extends Seeder
{
    public function run(): void
    {
        $suppliersData = [
            [
                'name' => 'CV Sumber Pangan Nusantara',
                'email' => 'supplier1@pos.test',
                'pic_name' => 'Pak Hendra Wijaya',
                'whatsapp' => '081298765401',
                'supplier_type' => 'Sembako',
                'address' => 'Jl. Margomulyo Indah Blok B-12, Surabaya',
                'latitude' => -7.245812,
                'longitude' => 112.690145,
                'bank_name' => 'BCA',
                'bank_account' => '1234567801',
                'products' => [
                    ['name' => 'Beras Premium 5kg', 'sku' => 'SP-BRS-5', 'unit' => 'sak', 'price' => 62000, 'moq' => 5, 'stock' => 120],
                    ['name' => 'Beras Medium 10kg', 'sku' => 'SP-BRS-10', 'unit' => 'sak', 'price' => 118000, 'moq' => 3, 'stock' => 85],
                    ['name' => 'Minyak Goreng 1L (Dus isi 12)', 'sku' => 'SP-MYK-12', 'unit' => 'dus', 'price' => 172000, 'moq' => 2, 'stock' => 65],
                    ['name' => 'Minyak Goreng 2L (Dus isi 6)', 'sku' => 'SP-MYK-2L', 'unit' => 'dus', 'price' => 168000, 'moq' => 2, 'stock' => 48],
                    ['name' => 'Gula Pasir Kristal 1kg', 'sku' => 'SP-GLA-1', 'unit' => 'kg', 'price' => 14800, 'moq' => 10, 'stock' => 200],
                    ['name' => 'Gula Merah Aren 1kg', 'sku' => 'SP-GLM-1', 'unit' => 'kg', 'price' => 24000, 'moq' => 5, 'stock' => 4],
                    ['name' => 'Telur Ayam Negeri 1kg', 'sku' => 'SP-TLR-1', 'unit' => 'kg', 'price' => 25000, 'moq' => 5, 'stock' => 80],
                    ['name' => 'Mie Instan Goreng (Dus isi 40)', 'sku' => 'SP-MIE-GR', 'unit' => 'dus', 'price' => 112000, 'moq' => 2, 'stock' => 140],
                    ['name' => 'Mie Instan Kuah (Dus isi 40)', 'sku' => 'SP-MIE-KH', 'unit' => 'dus', 'price' => 108000, 'moq' => 2, 'stock' => 96],
                    ['name' => 'Kecap Manis 550ml (Dus isi 12)', 'sku' => 'SP-KCP-12', 'unit' => 'dus', 'price' => 186000, 'moq' => 1, 'stock' => 3],
                    ['name' => 'Garam Dapur Beryodium (Pack isi 20)', 'sku' => 'SP-GRM-20', 'unit' => 'pack', 'price' => 38000, 'moq' => 4, 'stock' => 75],
                    ['name' => 'Saus Sambal Botol 340ml (Dus isi 12)', 'sku' => 'SP-SUS-12', 'unit' => 'dus', 'price' => 154000, 'moq' => 1, 'stock' => 42],
                ],
            ],
            [
                'name' => 'PT Segar Mandiri Distribusi',
                'email' => 'supplier2@pos.test',
                'pic_name' => 'Bu Sari Lestari',
                'whatsapp' => '085612345602',
                'supplier_type' => 'Minuman',
                'address' => 'Jl. Raya Rungkut Industri No. 45, Surabaya',
                'latitude' => -7.326450,
                'longitude' => 112.755890,
                'bank_name' => 'Mandiri',
                'bank_account' => '1400012345602',
                'products' => [
                    ['name' => 'Air Mineral 600ml (Dus isi 24)', 'sku' => 'SM-AMR-24', 'unit' => 'dus', 'price' => 48000, 'moq' => 3, 'stock' => 150],
                    ['name' => 'Air Mineral 1500ml (Dus isi 12)', 'sku' => 'SM-AMR-12', 'unit' => 'dus', 'price' => 56000, 'moq' => 2, 'stock' => 88],
                    ['name' => 'Teh Botol 350ml (Dus isi 24)', 'sku' => 'SM-THB-24', 'unit' => 'dus', 'price' => 82000, 'moq' => 2, 'stock' => 90],
                    ['name' => 'Kopi Susu Kaleng 240ml (Dus isi 24)', 'sku' => 'SM-KPS-24', 'unit' => 'dus', 'price' => 145000, 'moq' => 1, 'stock' => 45],
                    ['name' => 'Minuman Isotonik 500ml (Dus isi 24)', 'sku' => 'SM-ISO-24', 'unit' => 'dus', 'price' => 128000, 'moq' => 2, 'stock' => 5],
                    ['name' => 'Jus Jeruk Kemasan 250ml (Dus isi 24)', 'sku' => 'SM-JUS-24', 'unit' => 'dus', 'price' => 94000, 'moq' => 2, 'stock' => 60],
                ],
            ],
            [
                'name' => 'Toko Plastik & Kemasan Murni',
                'email' => 'supplier3@pos.test',
                'pic_name' => 'Mas Dedi Kurniawan',
                'whatsapp' => '087711223303',
                'supplier_type' => 'Kemasan',
                'address' => 'Jl. Kembang Jepun No. 88, Surabaya',
                'latitude' => -7.239210,
                'longitude' => 112.742980,
                'bank_name' => 'BRI',
                'bank_account' => '00120100345603',
                'products' => [
                    ['name' => 'Kantong Kresek Hitam Uk. 28', 'sku' => 'PM-KRS-28', 'unit' => 'pack', 'price' => 11500, 'moq' => 10, 'stock' => 300],
                    ['name' => 'Kantong Kresek Putih Uk. 24', 'sku' => 'PM-KRS-24', 'unit' => 'pack', 'price' => 13000, 'moq' => 10, 'stock' => 220],
                    ['name' => 'Cup Plastik 16oz + Tutup (50 pcs)', 'sku' => 'PM-CUP-16', 'unit' => 'pack', 'price' => 18500, 'moq' => 5, 'stock' => 180],
                    ['name' => 'Lakban Bening 2 inch', 'sku' => 'PM-LKB-02', 'unit' => 'roll', 'price' => 9500, 'moq' => 6, 'stock' => 95],
                    ['name' => 'Paper Lunch Box M (Isi 50)', 'sku' => 'PM-LBX-M', 'unit' => 'pack', 'price' => 42000, 'moq' => 3, 'stock' => 4],
                    ['name' => 'Sedotan Steril Hitam (Pack isi 250)', 'sku' => 'PM-SDT-250', 'unit' => 'pack', 'price' => 14500, 'moq' => 5, 'stock' => 130],
                ],
            ],
            [
                'name' => 'UD Snack & Biskuit Jaya',
                'email' => 'supplier4@pos.test',
                'pic_name' => 'Pak Anton Prasetyo',
                'whatsapp' => '081344556604',
                'supplier_type' => 'Snack',
                'address' => 'Jl. Dupak Grosir Blok C-09, Surabaya',
                'latitude' => -7.246910,
                'longitude' => 112.719230,
                'bank_name' => 'BNI',
                'bank_account' => '0891234504',
                'products' => [
                    ['name' => 'Keripik Kentang Original (Dus isi 20)', 'sku' => 'SJ-KRK-20', 'unit' => 'dus', 'price' => 145000, 'moq' => 1, 'stock' => 55],
                    ['name' => 'Keripik Singkong Balado (Dus isi 20)', 'sku' => 'SJ-SNG-20', 'unit' => 'dus', 'price' => 118000, 'moq' => 1, 'stock' => 64],
                    ['name' => 'Wafer Cokelat Premium (Box isi 24)', 'sku' => 'SJ-WFR-24', 'unit' => 'box', 'price' => 42000, 'moq' => 3, 'stock' => 110],
                    ['name' => 'Kacang Panggang Asin 100g', 'sku' => 'SJ-KCG-100', 'unit' => 'pack', 'price' => 28000, 'moq' => 5, 'stock' => 75],
                    ['name' => 'Biskuit Kelapa Kaleng (Dus isi 6)', 'sku' => 'SJ-BSK-6', 'unit' => 'dus', 'price' => 136000, 'moq' => 1, 'stock' => 3],
                ],
            ],
            [
                'name' => 'PT Bersih Kinclong Sejahtera',
                'email' => 'supplier5@pos.test',
                'pic_name' => 'Ibu Rina Kartika',
                'whatsapp' => '082133445505',
                'supplier_type' => 'Kebersihan',
                'address' => 'Jl. Ahmad Yani No. 210, Surabaya',
                'latitude' => -7.318940,
                'longitude' => 112.734110,
                'bank_name' => 'BCA',
                'bank_account' => '1234567805',
                'products' => [
                    ['name' => 'Sabun Cuci Piring 750ml (Dus isi 12)', 'sku' => 'BK-SCP-12', 'unit' => 'dus', 'price' => 126000, 'moq' => 2, 'stock' => 40],
                    ['name' => 'Detergen Bubuk 800g (Dus isi 12)', 'sku' => 'BK-DTG-12', 'unit' => 'dus', 'price' => 198000, 'moq' => 1, 'stock' => 35],
                    ['name' => 'Tisu Wajah 250 Sheet', 'sku' => 'BK-TSU-250', 'unit' => 'pack', 'price' => 8800, 'moq' => 10, 'stock' => 240],
                    ['name' => 'Pembersih Lantai 800ml (Dus isi 12)', 'sku' => 'BK-PLT-12', 'unit' => 'dus', 'price' => 142000, 'moq' => 1, 'stock' => 28],
                ],
            ],
            [
                'name' => 'CV Kopi & Teh Nusantara',
                'email' => 'supplier6@pos.test',
                'pic_name' => 'Mas Fajar Hidayat',
                'whatsapp' => '085766778806',
                'supplier_type' => 'Kopi & Minuman',
                'address' => 'Jl. Diponegoro No. 67, Surabaya',
                'latitude' => -7.283410,
                'longitude' => 112.738540,
                'bank_name' => 'Mandiri',
                'bank_account' => '1400012345606',
                'products' => [
                    ['name' => 'Kopi Robusta Bubuk 1kg', 'sku' => 'KT-RBS-1', 'unit' => 'kg', 'price' => 78000, 'moq' => 2, 'stock' => 60],
                    ['name' => 'Kopi Arabika House Blend 500g', 'sku' => 'KT-ARB-500', 'unit' => 'pack', 'price' => 69000, 'moq' => 2, 'stock' => 44],
                    ['name' => 'Krimer Kental Manis (Dus isi 48)', 'sku' => 'KT-SKM-48', 'unit' => 'dus', 'price' => 465000, 'moq' => 1, 'stock' => 18],
                    ['name' => 'Teh Celup Melati (Pack isi 10)', 'sku' => 'KT-TEH-10', 'unit' => 'pack', 'price' => 54000, 'moq' => 2, 'stock' => 85],
                ],
            ],
            [
                'name' => 'PT Mitra Rokok & Tembakau',
                'email' => 'supplier7@pos.test',
                'pic_name' => 'Pak Joko Susilo',
                'whatsapp' => '081988776607',
                'supplier_type' => 'Tembakau',
                'address' => 'Jl. Rajawali No. 19, Surabaya',
                'latitude' => -7.234150,
                'longitude' => 112.735120,
                'bank_name' => 'BCA',
                'bank_account' => '1234567807',
                'products' => [
                    ['name' => 'Rokok Penamas (Slop isi 10)', 'sku' => 'MR-PNM-10', 'unit' => 'slop', 'price' => 98000, 'moq' => 2, 'stock' => 70],
                    ['name' => 'Rokok Filter Gold (Slop isi 10)', 'sku' => 'MR-FLT-10', 'unit' => 'slop', 'price' => 195000, 'moq' => 1, 'stock' => 38],
                    ['name' => 'Korek Api Gas (Box isi 50)', 'sku' => 'MR-KRK-50', 'unit' => 'box', 'price' => 68000, 'moq' => 1, 'stock' => 42],
                ],
            ],
            [
                'name' => 'UD Bahan Kue Lestari',
                'email' => 'supplier8@pos.test',
                'pic_name' => 'Ibu Dewi Anggraini',
                'whatsapp' => '081255443308',
                'supplier_type' => 'Bahan Kue',
                'address' => 'Jl. Pasar Atom Tahap 2 No. 14, Surabaya',
                'latitude' => -7.242780,
                'longitude' => 112.741890,
                'bank_name' => 'BRI',
                'bank_account' => '00120100345608',
                'products' => [
                    ['name' => 'Tepung Terigu Segitiga 1kg (Bal isi 10)', 'sku' => 'BK-TRP-10', 'unit' => 'bal', 'price' => 105000, 'moq' => 2, 'stock' => 50],
                    ['name' => 'Margarin Serbaguna 200g (Box isi 24)', 'sku' => 'BK-MRG-24', 'unit' => 'box', 'price' => 132000, 'moq' => 1, 'stock' => 30],
                    ['name' => 'Cokelat Bubuk Premium 500g', 'sku' => 'BK-CKL-500', 'unit' => 'pack', 'price' => 45000, 'moq' => 4, 'stock' => 64],
                ],
            ],
            [
                'name' => 'CV ATK & Peralatan Kasir Prima',
                'email' => 'supplier9@pos.test',
                'pic_name' => 'Mas Bima Saputra',
                'whatsapp' => '087822334409',
                'supplier_type' => 'ATK & POS',
                'address' => 'Jl. Blauran No. 32, Surabaya',
                'latitude' => -7.256980,
                'longitude' => 112.733690,
                'bank_name' => 'BNI',
                'bank_account' => '0891234509',
                'products' => [
                    ['name' => 'Kertas Struk Thermal 58mm (Pack isi 10)', 'sku' => 'AP-TRM-58', 'unit' => 'pack', 'price' => 24000, 'moq' => 5, 'stock' => 160],
                    ['name' => 'Kertas Struk Thermal 80mm (Pack isi 10)', 'sku' => 'AP-TRM-80', 'unit' => 'pack', 'price' => 42000, 'moq' => 3, 'stock' => 95],
                    ['name' => 'Pulpen Hitam Standard (Box isi 12)', 'sku' => 'AP-PLP-12', 'unit' => 'box', 'price' => 18000, 'moq' => 3, 'stock' => 90],
                    ['name' => 'Label Harga 1 Line (Roll)', 'sku' => 'AP-LBL-01', 'unit' => 'roll', 'price' => 7500, 'moq' => 10, 'stock' => 200],
                ],
            ],
            [
                'name' => 'PT Fresh Dairy & Frozen Indo',
                'email' => 'supplier10@pos.test',
                'pic_name' => 'Pak Rizky Ramadhan',
                'whatsapp' => '081199887710',
                'supplier_type' => 'Frozen & Dairy',
                'address' => 'Jl. Mayjen Sungkono No. 115, Surabaya',
                'latitude' => -7.291240,
                'longitude' => 112.712480,
                'bank_name' => 'BCA',
                'bank_account' => '1234567810',
                'products' => [
                    ['name' => 'Susu UHT Full Cream 1L (Dus isi 12)', 'sku' => 'FD-UHT-12', 'unit' => 'dus', 'price' => 196000, 'moq' => 2, 'stock' => 38],
                    ['name' => 'Nugget Ayam Crispy 500g', 'sku' => 'FD-NGT-500', 'unit' => 'pack', 'price' => 36000, 'moq' => 5, 'stock' => 72],
                    ['name' => 'Sosis Sapi Cocktail 500g', 'sku' => 'FD-SOS-500', 'unit' => 'pack', 'price' => 39500, 'moq' => 5, 'stock' => 48],
                    ['name' => 'Kentang Goreng Shoestring 1kg', 'sku' => 'FD-FRY-1KG', 'unit' => 'pack', 'price' => 31000, 'moq' => 4, 'stock' => 54],
                ],
            ],
        ];

        $tenants = Tenant::query()->orderBy('id')->get();
        $tenantCoordinates = [
            0 => [-7.276053, 112.724383],
            1 => [-7.292110, 112.737620],
            2 => [-7.258420, 112.748910],
        ];

        foreach ($tenants as $tIdx => $tenant) {
            if (($tenant->latitude === null || $tenant->longitude === null) && isset($tenantCoordinates[$tIdx])) {
                $tenant->update([
                    'latitude' => $tenantCoordinates[$tIdx][0],
                    'longitude' => $tenantCoordinates[$tIdx][1],
                ]);
            }
        }

        $statusesCycle = [
            ['status' => PurchaseOrder::STATUS_RECEIVED, 'payment' => PurchaseOrder::PAYMENT_PAID, 'days_ago' => 18, 'due_offset' => -11],
            ['status' => PurchaseOrder::STATUS_RECEIVED, 'payment' => PurchaseOrder::PAYMENT_PAID, 'days_ago' => 12, 'due_offset' => -5],
            ['status' => PurchaseOrder::STATUS_RECEIVED, 'payment' => PurchaseOrder::PAYMENT_UNPAID, 'days_ago' => 10, 'due_offset' => -2],
            ['status' => PurchaseOrder::STATUS_SHIPPED, 'payment' => PurchaseOrder::PAYMENT_UNPAID, 'days_ago' => 4, 'due_offset' => 3],
            ['status' => PurchaseOrder::STATUS_CONFIRMED, 'payment' => PurchaseOrder::PAYMENT_UNPAID, 'days_ago' => 2, 'due_offset' => 5],
            ['status' => PurchaseOrder::STATUS_PENDING, 'payment' => PurchaseOrder::PAYMENT_UNPAID, 'days_ago' => 1, 'due_offset' => 7],
            ['status' => PurchaseOrder::STATUS_CANCELLED, 'payment' => PurchaseOrder::PAYMENT_UNPAID, 'days_ago' => 15, 'due_offset' => -8],
        ];

        foreach ($suppliersData as $sIdx => $data) {
            $profile = SupplierProfile::query()->firstOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['name'],
                    'slug' => Str::slug($data['name']),
                    'pic_name' => $data['pic_name'],
                    'whatsapp' => $data['whatsapp'],
                    'supplier_type' => $data['supplier_type'],
                    'address' => $data['address'],
                    'latitude' => $data['latitude'],
                    'longitude' => $data['longitude'],
                    'bank_name' => $data['bank_name'],
                    'bank_account' => $data['bank_account'],
                    'bank_holder' => $data['name'],
                    'is_active' => true,
                ],
            );

            User::query()->firstOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['pic_name'],
                    'password' => Hash::make('password'),
                    'role' => User::ROLE_SUPPLIER,
                    'supplier_profile_id' => $profile->id,
                    'is_active' => true,
                    'email_verified_at' => now(),
                ],
            );

            // Seed default distance-based shipping rate tiers per supplier
            if ($profile->shippingRates()->count() === 0) {
                $profile->shippingRates()->createMany([
                    ['min_km' => 0, 'max_km' => 1, 'price' => 0, 'label' => 'Dekat (Gratis)', 'sort_order' => 1],
                    ['min_km' => 1, 'max_km' => 10, 'price' => 15000, 'label' => 'Dalam Kota', 'sort_order' => 2],
                    ['min_km' => 10, 'max_km' => 30, 'price' => 50000, 'label' => 'Menengah', 'sort_order' => 3],
                    ['min_km' => 30, 'max_km' => 100, 'price' => 100000, 'label' => 'Luar Kota', 'sort_order' => 4],
                    ['min_km' => 100, 'max_km' => null, 'price' => 175000, 'label' => 'Di atas 100 km', 'sort_order' => 5],
                ]);
            }

            $shippingRates = $profile->shippingRates()->get();
            $resolveShipping = function ($tenant) use ($profile, $shippingRates): array {
                $straight = $profile->distanceKmFrom($tenant?->latitude, $tenant?->longitude);
                if ($straight === null) {
                    return ['distance_km' => null, 'cost' => 15000.0, 'method' => 'Tarif Dasar Supplier'];
                }
                $distanceKm = round($straight * 1.25, 2);
                $matched = $shippingRates->first(fn ($r): bool => $distanceKm >= (float) $r->min_km && ($r->max_km === null || $distanceKm <= (float) $r->max_km))
                    ?? $shippingRates->sortByDesc('min_km')->first();
                $cost = $matched ? (float) $matched->price : 15000.0;

                return [
                    'distance_km' => $distanceKm,
                    'cost' => $cost,
                    'method' => $cost === 0.0 ? 'Gratis Ongkir (Tarif Supplier)' : 'Tarif Supplier',
                ];
            };

            $createdProducts = [];
            foreach ($data['products'] as $p) {
                $unitQty = 1;
                $unitNote = null;
                if (preg_match('/isi\s+(\d+)/i', $p['name'], $m) === 1) {
                    $unitQty = max(1, (int) $m[1]);
                    $unitNote = "Isi {$unitQty}/{$p['unit']}";
                } elseif (preg_match('/(\d+)\s*pcs/i', $p['name'], $m) === 1) {
                    $unitQty = max(1, (int) $m[1]);
                    $unitNote = "Isi {$unitQty} pcs/{$p['unit']}";
                }

                $createdProducts[] = SupplierProduct::query()->updateOrCreate(
                    ['supplier_profile_id' => $profile->id, 'sku' => $p['sku']],
                    [
                        'name' => $p['name'],
                        'category_name' => $data['supplier_type'],
                        'unit' => $p['unit'],
                        'unit_qty' => $unitQty,
                        'unit_note' => $unitNote,
                        'price' => $p['price'],
                        'min_order_qty' => $p['moq'],
                        'stock' => $p['stock'],
                        'is_active' => true,
                    ],
                );
            }

            if ($tenants->isEmpty() || count($createdProducts) === 0) {
                continue;
            }

            // Link all demo stores to main suppliers (and at least 2 stores to every supplier)
            $linkedTenants = $sIdx < 4 ? $tenants : $tenants->take(2);
            foreach ($linkedTenants as $tenant) {
                Supplier::withoutGlobalScopes()->updateOrCreate(
                    ['tenant_id' => $tenant->id, 'supplier_profile_id' => $profile->id],
                    [
                        'name' => $profile->name,
                        'pic_name' => $profile->pic_name,
                        'whatsapp' => $profile->whatsapp ?? '',
                        'supplier_type' => $profile->supplier_type,
                        'address' => $profile->address,
                        'latitude' => $profile->latitude,
                        'longitude' => $profile->longitude,
                    ],
                );
            }

            // Create rich PO history: 12 POs for supplier1, 5 POs for suppliers 2..10
            $poCount = $sIdx === 0 ? 12 : 5;
            for ($i = 0; $i < $poCount; $i++) {
                $poNumber = 'PO-S'.str_pad((string) ($sIdx + 1), 2, '0', STR_PAD_LEFT).'-'.str_pad((string) ($i + 1), 3, '0', STR_PAD_LEFT);
                $existingPo = PurchaseOrder::query()->where('order_number', $poNumber)->with('tenant')->first();
                if ($existingPo !== null) {
                    if ((float) $existingPo->shipping_cost <= 0 && $existingPo->shipping_distance_km === null) {
                        $ship = $resolveShipping($existingPo->tenant);
                        $subtotal = (float) ($existingPo->subtotal_amount > 0 ? $existingPo->subtotal_amount : $existingPo->total_amount);
                        $existingPo->update([
                            'subtotal_amount' => $subtotal,
                            'shipping_distance_km' => $ship['distance_km'],
                            'shipping_cost' => $ship['cost'],
                            'shipping_method' => $ship['method'],
                            'total_amount' => $subtotal + $ship['cost'],
                        ]);
                    }

                    continue;
                }

                $tenant = $linkedTenants[$i % $linkedTenants->count()];
                $tenantOwner = User::query()->where('tenant_id', $tenant->id)->first();
                $firstStoreProduct = Product::withoutGlobalScopes()
                    ->where('tenant_id', $tenant->id)
                    ->where('type', Product::TYPE_PRODUCT)
                    ->first();

                $meta = $statusesCycle[($i + $sIdx) % count($statusesCycle)];
                $createdAt = now()->subDays($meta['days_ago'])->subHours($i);
                $itemsToPick = min(count($createdProducts), ($i % 3) + 1);

                $preparedItems = [];
                $totalAmount = 0.0;
                for ($j = 0; $j < $itemsToPick; $j++) {
                    $prod = $createdProducts[($i + $j) % count($createdProducts)];
                    $qty = max($prod->min_order_qty, (($i + $j) % 4) + 2);
                    $subtotal = $qty * $prod->price;
                    $totalAmount += $subtotal;

                    $preparedItems[] = [
                        'supplier_product_id' => $prod->id,
                        'product_id' => $j === 0 ? $firstStoreProduct?->id : null,
                        'product_name' => $prod->name,
                        'unit' => $prod->unit,
                        'unit_qty' => max(1, (int) ($prod->unit_qty ?: 1)),
                        'unit_note' => $prod->unit_note,
                        'qty' => $qty,
                        'unit_price' => $prod->price,
                        'subtotal' => $subtotal,
                    ];
                }

                $status = $meta['status'];
                $paymentStatus = $meta['payment'];
                $ship = $resolveShipping($tenant);

                $po = PurchaseOrder::query()->create([
                    'order_number' => $poNumber,
                    'tenant_id' => $tenant->id,
                    'supplier_profile_id' => $profile->id,
                    'status' => $status,
                    'payment_status' => $paymentStatus,
                    'due_date' => now()->addDays($meta['due_offset'])->toDateString(),
                    'paid_at' => $paymentStatus === PurchaseOrder::PAYMENT_PAID ? $createdAt->copy()->addDay() : null,
                    'subtotal_amount' => $totalAmount,
                    'shipping_distance_km' => $ship['distance_km'],
                    'shipping_cost' => $ship['cost'],
                    'shipping_method' => $ship['method'],
                    'total_amount' => $totalAmount + $ship['cost'],
                    'notes' => 'Pesanan restock berkala untuk '.$tenant->name.'.',
                    'supplier_notes' => in_array($status, [PurchaseOrder::STATUS_SHIPPED, PurchaseOrder::STATUS_RECEIVED], true)
                        ? 'Dikirim via armada internal, mohon cek fisik barang.'
                        : null,
                    'confirmed_at' => in_array($status, [PurchaseOrder::STATUS_CONFIRMED, PurchaseOrder::STATUS_SHIPPED, PurchaseOrder::STATUS_RECEIVED], true) ? $createdAt->copy()->addHours(4) : null,
                    'shipped_at' => in_array($status, [PurchaseOrder::STATUS_SHIPPED, PurchaseOrder::STATUS_RECEIVED], true) ? $createdAt->copy()->addDay() : null,
                    'received_at' => $status === PurchaseOrder::STATUS_RECEIVED ? $createdAt->copy()->addDays(2) : null,
                    'created_by' => $tenantOwner?->id,
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ]);

                $po->items()->createMany($preparedItems);

                if ($status === PurchaseOrder::STATUS_RECEIVED && (float) $po->total_amount > 0) {
                    $poCategory = ExpenseCategory::purchaseOrderCategoryFor($tenant->id);
                    $shippingNote = (float) $po->shipping_cost > 0
                        ? ' (termasuk ongkir Rp '.number_format((float) $po->shipping_cost, 0, ',', '.').')'
                        : '';

                    Expense::withoutGlobalScopes()->firstOrCreate(
                        [
                            'tenant_id' => $tenant->id,
                            'expense_category_id' => $poCategory->id,
                            'title' => "PO {$po->order_number} · {$profile->name}",
                        ],
                        [
                            'category' => $poCategory->name,
                            'amount' => (float) $po->total_amount,
                            'expense_date' => ($po->received_at ?? $createdAt)->toDateString(),
                            'notes' => "Otomatis dari penerimaan barang {$po->order_number}{$shippingNote}",
                            'created_by' => $tenantOwner?->id,
                        ],
                    );
                }
            }
        }

        // Backfill existing received POs into expenses under the locked system category
        $receivedOrders = PurchaseOrder::query()
            ->with('supplierProfile')
            ->where('status', PurchaseOrder::STATUS_RECEIVED)
            ->get();

        foreach ($receivedOrders as $po) {
            if ((float) $po->total_amount <= 0) {
                continue;
            }
            $poCategory = ExpenseCategory::purchaseOrderCategoryFor($po->tenant_id);
            $supplierName = $po->supplierProfile?->name ?? 'Supplier';
            $shippingNote = (float) $po->shipping_cost > 0
                ? ' (termasuk ongkir Rp '.number_format((float) $po->shipping_cost, 0, ',', '.').')'
                : '';

            Expense::withoutGlobalScopes()->firstOrCreate(
                [
                    'tenant_id' => $po->tenant_id,
                    'expense_category_id' => $poCategory->id,
                    'title' => "PO {$po->order_number} · {$supplierName}",
                ],
                [
                    'category' => $poCategory->name,
                    'amount' => (float) $po->total_amount,
                    'expense_date' => ($po->received_at ?? $po->created_at ?? now())->toDateString(),
                    'notes' => "Otomatis dari penerimaan barang {$po->order_number}{$shippingNote}",
                    'created_by' => $po->created_by,
                ],
            );
        }
    }
}
