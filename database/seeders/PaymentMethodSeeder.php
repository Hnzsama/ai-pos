<?php

namespace Database\Seeders;

use App\Models\PaymentMethod;
use Illuminate\Database\Seeder;

class PaymentMethodSeeder extends Seeder
{
    public function run(): void
    {
        $methods = [
            // Default ON: QRIS, BCA VA, BRI VA
            ['code' => 'qris', 'name' => 'QRIS', 'group' => 'qris', 'fee_type' => 'percent', 'fee_value' => 0.7, 'is_active' => true],
            ['code' => 'bca_va', 'name' => 'BCA Virtual Account', 'group' => 'va', 'fee_type' => 'fixed', 'fee_value' => 4000, 'is_active' => true],
            ['code' => 'bri_va', 'name' => 'BRI Virtual Account', 'group' => 'va', 'fee_type' => 'fixed', 'fee_value' => 4000, 'is_active' => true],

            // Virtual Account lainnya (Rp 4.000) — default OFF
            ['code' => 'bni_va', 'name' => 'BNI Virtual Account', 'group' => 'va', 'fee_type' => 'fixed', 'fee_value' => 4000, 'is_active' => false],
            ['code' => 'mandiri_va', 'name' => 'Mandiri Bill Payment', 'group' => 'va', 'fee_type' => 'fixed', 'fee_value' => 4000, 'is_active' => false],
            ['code' => 'permata_va', 'name' => 'Permata Virtual Account', 'group' => 'va', 'fee_type' => 'fixed', 'fee_value' => 4000, 'is_active' => false],
            ['code' => 'cimb_va', 'name' => 'CIMB Niaga Virtual Account', 'group' => 'va', 'fee_type' => 'fixed', 'fee_value' => 4000, 'is_active' => false],
            ['code' => 'danamon_va', 'name' => 'Danamon Virtual Account', 'group' => 'va', 'fee_type' => 'fixed', 'fee_value' => 4000, 'is_active' => false],
            ['code' => 'bsi_va', 'name' => 'BSI Virtual Account', 'group' => 'va', 'fee_type' => 'fixed', 'fee_value' => 4000, 'is_active' => false],
            ['code' => 'seabank_va', 'name' => 'SeaBank Virtual Account', 'group' => 'va', 'fee_type' => 'fixed', 'fee_value' => 4000, 'is_active' => false],
            ['code' => 'banksaqu_va', 'name' => 'Bank Saqu Virtual Account', 'group' => 'va', 'fee_type' => 'fixed', 'fee_value' => 4000, 'is_active' => false],

            // E-Wallet — default OFF
            ['code' => 'gopay', 'name' => 'GoPay', 'group' => 'ewallet', 'fee_type' => 'percent', 'fee_value' => 2.0, 'is_active' => false],
            ['code' => 'shopeepay', 'name' => 'ShopeePay', 'group' => 'ewallet', 'fee_type' => 'percent', 'fee_value' => 2.0, 'is_active' => false],
            ['code' => 'dana', 'name' => 'DANA', 'group' => 'ewallet', 'fee_type' => 'percent', 'fee_value' => 1.5, 'is_active' => false],
            ['code' => 'ovo', 'name' => 'OVO', 'group' => 'ewallet', 'fee_type' => 'percent', 'fee_value' => 1.5, 'is_active' => false],

            // Retail / C-Store (Rp 5.000) — default OFF
            ['code' => 'indomaret', 'name' => 'Indomaret', 'group' => 'cstore', 'fee_type' => 'fixed', 'fee_value' => 5000, 'is_active' => false],
            ['code' => 'alfamart', 'name' => 'Alfamart / Alfamidi / Dan+Dan', 'group' => 'cstore', 'fee_type' => 'fixed', 'fee_value' => 5000, 'is_active' => false],
        ];

        foreach ($methods as $index => $m) {
            PaymentMethod::query()->firstOrCreate(
                ['supplier_profile_id' => null, 'code' => $m['code']],
                [
                    'name' => $m['name'],
                    'group' => $m['group'],
                    'fee_type' => $m['fee_type'],
                    'fee_value' => $m['fee_value'],
                    'is_active' => $m['is_active'],
                    'sort_order' => $index + 1,
                ],
            );
        }
    }
}
