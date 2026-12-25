<?php

namespace Database\Seeders;

use App\Models\Unit;
use Illuminate\Database\Seeder;

class UnitSeeder extends Seeder
{
    public function run(): void
    {
        $units = [
            ['code' => 'pcs', 'name' => 'Pcs (Pieces)', 'description' => 'Satuan eceran per buah'],
            ['code' => 'dus', 'name' => 'Dus', 'description' => 'Kemasan kotak/kardus'],
            ['code' => 'karton', 'name' => 'Karton', 'description' => 'Kemasan karton besar'],
            ['code' => 'box', 'name' => 'Box', 'description' => 'Kemasan kotak sedang'],
            ['code' => 'pack', 'name' => 'Pack', 'description' => 'Kemasan pak'],
            ['code' => 'bungkus', 'name' => 'Bungkus', 'description' => 'Kemasan bungkus'],
            ['code' => 'pouch', 'name' => 'Pouch', 'description' => 'Kemasan kantong pouch'],
            ['code' => 'sachet', 'name' => 'Sachet', 'description' => 'Kemasan sachet'],
            ['code' => 'renteng', 'name' => 'Renteng', 'description' => 'Satuan renceng/gantung'],
            ['code' => 'sak', 'name' => 'Sak / Karung', 'description' => 'Karung beras/tepung/gula'],
            ['code' => 'bal', 'name' => 'Bal', 'description' => 'Kemasan bal besar'],
            ['code' => 'kg', 'name' => 'Kg (Kilogram)', 'description' => 'Satuan berat kilogram'],
            ['code' => 'gram', 'name' => 'Gram', 'description' => 'Satuan berat gram'],
            ['code' => 'liter', 'name' => 'Liter', 'description' => 'Satuan volume liter'],
            ['code' => 'ml', 'name' => 'ml (Mililiter)', 'description' => 'Satuan volume mililiter'],
            ['code' => 'botol', 'name' => 'Botol', 'description' => 'Kemasan botol'],
            ['code' => 'kaleng', 'name' => 'Kaleng', 'description' => 'Kemasan kaleng'],
            ['code' => 'galon', 'name' => 'Galon', 'description' => 'Kemasan galon'],
            ['code' => 'cup', 'name' => 'Cup', 'description' => 'Kemasan gelas/cup'],
            ['code' => 'tray', 'name' => 'Tray / Rak', 'description' => 'Tray telur/minuman'],
            ['code' => 'ikat', 'name' => 'Ikat', 'description' => 'Satuan ikat'],
            ['code' => 'lusin', 'name' => 'Lusin (12 pcs)', 'description' => '12 buah'],
            ['code' => 'kodi', 'name' => 'Kodi (20 pcs)', 'description' => '20 buah'],
            ['code' => 'gross', 'name' => 'Gross (144 pcs)', 'description' => '12 lusin'],
            ['code' => 'rim', 'name' => 'Rim (500 lembar)', 'description' => 'Kertas 500 lembar'],
            ['code' => 'roll', 'name' => 'Roll / Gulung', 'description' => 'Tisu/plastik/lakban'],
            ['code' => 'lembar', 'name' => 'Lembar', 'description' => 'Satuan lembaran'],
            ['code' => 'meter', 'name' => 'Meter', 'description' => 'Satuan panjang'],
            ['code' => 'strip', 'name' => 'Strip', 'description' => 'Strip obat/baterai'],
            ['code' => 'slop', 'name' => 'Slop', 'description' => 'Kemasan slop'],
            ['code' => 'jerigen', 'name' => 'Jerigen', 'description' => 'Kemasan jerigen'],
            ['code' => 'tabung', 'name' => 'Tabung', 'description' => 'Tabung gas/silinder'],
            ['code' => 'set', 'name' => 'Set / Paket', 'description' => 'Satu set lengkap'],
            ['code' => 'unit', 'name' => 'Unit', 'description' => 'Satuan unit barang'],
            ['code' => 'layanan', 'name' => 'Layanan / Jasa', 'description' => 'Item non-fisik/jasa'],
            ['code' => 'jam', 'name' => 'Jam', 'description' => 'Jasa per jam'],
        ];

        foreach ($units as $index => $unit) {
            Unit::query()->updateOrCreate(
                ['code' => $unit['code']],
                [
                    'name' => $unit['name'],
                    'description' => $unit['description'],
                    'is_active' => true,
                    'sort_order' => $index + 1,
                ],
            );
        }
    }
}
