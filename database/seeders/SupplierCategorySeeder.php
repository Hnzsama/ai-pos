<?php

namespace Database\Seeders;

use App\Models\SupplierCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class SupplierCategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['name' => 'Sembako', 'description' => 'Beras, minyak goreng, gula, telur, mie instan'],
            ['name' => 'Minuman', 'description' => 'Air mineral, teh, jus, soda, susu siap minum'],
            ['name' => 'Kopi & Minuman', 'description' => 'Biji kopi, bubuk minuman, sirup, creamer'],
            ['name' => 'Snack', 'description' => 'Keripik, biskuit, cokelat, permen, makanan ringan'],
            ['name' => 'Bahan Kue', 'description' => 'Tepung, mentega, ragi, baking powder, cokelat blok'],
            ['name' => 'Frozen & Dairy', 'description' => 'Makanan beku, nugget, sosis, keju, yogurt'],
            ['name' => 'Bumbu & Rempah', 'description' => 'Kecap, saus, penyedap, rempah kering'],
            ['name' => 'Kemasan', 'description' => 'Plastik, dus, cup, botol, lakban, bubble wrap'],
            ['name' => 'Kebersihan', 'description' => 'Detergen, sabun cuci piring, pel, disinfektan'],
            ['name' => 'Perawatan Diri', 'description' => 'Shampo, sabun mandi, pasta gigi, tisu'],
            ['name' => 'Tembakau', 'description' => 'Rokok, korek api, perlengkapan tembakau'],
            ['name' => 'ATK & POS', 'description' => 'Kertas struk, label barcode, pulpen, map'],
            ['name' => 'Obat & Kesehatan', 'description' => 'Vitamin, obat bebas, masker, P3K'],
            ['name' => 'Bayi & Anak', 'description' => 'Popok, susu formula, perlengkapan bayi'],
            ['name' => 'Peralatan Rumah Tangga', 'description' => 'Alat dapur, lampu, baterai, perabot kecil'],
            ['name' => 'Buah & Sayur', 'description' => 'Buah segar, sayuran, hasil tani'],
            ['name' => 'Daging & Ikan', 'description' => 'Ayam, sapi, ikan, seafood segar'],
            ['name' => 'Elektronik & Aksesoris', 'description' => 'Kabel, charger, aksesori gadget'],
            ['name' => 'Otomotif', 'description' => 'Oli, cairan pembersih, aksesori kendaraan'],
            ['name' => 'Lainnya', 'description' => 'Produk grosir umum lainnya'],
        ];

        foreach ($categories as $index => $category) {
            SupplierCategory::query()->updateOrCreate(
                ['slug' => Str::slug($category['name'])],
                [
                    'name' => $category['name'],
                    'description' => $category['description'],
                    'is_active' => true,
                    'sort_order' => $index + 1,
                ],
            );
        }
    }
}
