<?php

namespace Database\Seeders;

use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\Product;
use App\Models\ProductUnit;
use App\Models\StockMovement;
use App\Models\Tenant;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class RealisticActivitySeeder extends Seeder
{
    public function run(): void
    {
        $tenants = Tenant::query()->where('is_active', true)->get();

        foreach ($tenants as $tenant) {
            $owner = User::query()->where('tenant_id', $tenant->id)->first();
            $products = Product::withoutGlobalScopes()
                ->where('tenant_id', $tenant->id)
                ->where('type', Product::TYPE_PRODUCT)
                ->where('is_active', true)
                ->get();

            if ($products->isEmpty()) {
                continue;
            }

            // 1. Seed realistic multi-unit selling options for common grocery items
            $this->seedMultiUnits($products);

            // 2. Ensure realistic operational expense categories & monthly expenses
            $this->seedOperationalExpenses($tenant, $owner?->id);

            // 3. Seed 30 days of realistic daily POS transactions (idempotent via INV-DM- prefix)
            $this->seedDailyTransactions($tenant, $owner?->id, $products);
        }
    }

    /**
     * @param  Collection<int, Product>  $products
     */
    private function seedMultiUnits($products): void
    {
        foreach ($products as $product) {
            $basePrice = (float) $product->selling_price;
            if ($basePrice <= 0) {
                continue;
            }

            $lower = mb_strtolower($product->name);

            if (str_contains($lower, 'telur') || str_contains($lower, 'gula pasir')) {
                ProductUnit::query()
                    ->where('product_id', $product->id)
                    ->where('unit', $product->unit)
                    ->where('conversion_qty', '<', 1)
                    ->delete();

                ProductUnit::query()->firstOrCreate(
                    ['product_id' => $product->id, 'unit' => '½ kg'],
                    [
                        'conversion_qty' => 0.5,
                        'selling_price' => (int) (round(($basePrice * 0.5 + 750) / 500) * 500),
                    ],
                );
                ProductUnit::query()->firstOrCreate(
                    ['product_id' => $product->id, 'unit' => '¼ kg'],
                    [
                        'conversion_qty' => 0.25,
                        'selling_price' => (int) (round(($basePrice * 0.25 + 625) / 500) * 500),
                    ],
                );

                continue;
            }

            if (ProductUnit::query()->where('product_id', $product->id)->exists()) {
                continue;
            }

            if (str_contains($lower, 'air mineral') || str_contains($lower, 'teh botol') || str_contains($lower, 'kopi')) {
                ProductUnit::query()->create([
                    'product_id' => $product->id,
                    'unit' => 'pack',
                    'conversion_qty' => 6,
                    'selling_price' => round($basePrice * 6 * 0.95 / 500) * 500,
                ]);
                ProductUnit::query()->create([
                    'product_id' => $product->id,
                    'unit' => 'dus',
                    'conversion_qty' => 24,
                    'selling_price' => round($basePrice * 24 * 0.90 / 1000) * 1000,
                ]);
            } elseif (str_contains($lower, 'mie') || str_contains($lower, 'sabun') || str_contains($lower, 'snack') || str_contains($lower, 'biskuit')) {
                ProductUnit::query()->create([
                    'product_id' => $product->id,
                    'unit' => 'pack',
                    'conversion_qty' => 5,
                    'selling_price' => round($basePrice * 5 * 0.95 / 500) * 500,
                ]);
                ProductUnit::query()->create([
                    'product_id' => $product->id,
                    'unit' => 'dus',
                    'conversion_qty' => 40,
                    'selling_price' => round($basePrice * 40 * 0.88 / 1000) * 1000,
                ]);
            }
        }
    }

    private function seedOperationalExpenses(Tenant $tenant, ?int $userId): void
    {
        ExpenseCategory::purchaseOrderCategoryFor($tenant->id);

        $categories = [
            'Listrik & Air',
            'Kemasan',
            'Transportasi',
            'Gaji Karyawan',
            'Sewa Tempat',
        ];

        $catModels = [];
        foreach ($categories as $catName) {
            $catModels[$catName] = ExpenseCategory::withoutGlobalScopes()->firstOrCreate([
                'tenant_id' => $tenant->id,
                'name' => $catName,
            ]);
        }

        $today = Carbon::today();
        $monthlyExpenses = [
            [
                'key' => 'listrik',
                'category' => 'Listrik & Air',
                'title' => 'Tagihan Listrik PLN Toko',
                'amount' => 485000,
                'days_ago' => 22,
                'notes' => 'Pembayaran token & tagihan air bulanan.',
            ],
            [
                'key' => 'kemasan',
                'category' => 'Kemasan',
                'title' => 'Belanja Kantong Kresek & Plastik Klip',
                'amount' => 165000,
                'days_ago' => 15,
                'notes' => 'Kebutuhan bungkus belanja pelanggan.',
            ],
            [
                'key' => 'transport',
                'category' => 'Transportasi',
                'title' => 'Bensin Operasional & Parkir',
                'amount' => 140000,
                'days_ago' => 9,
                'notes' => 'Biaya operasional antar pesanan lokal.',
            ],
            [
                'key' => 'kebersihan',
                'category' => 'Kemasan',
                'title' => 'Kertas Struk Thermal & Alat Kebersihan',
                'amount' => 95000,
                'days_ago' => 4,
                'notes' => 'Restok perlengkapan kasir harian.',
            ],
        ];

        foreach ($monthlyExpenses as $exp) {
            $date = $today->copy()->subDays($exp['days_ago'])->toDateString();
            Expense::withoutGlobalScopes()->firstOrCreate(
                [
                    'tenant_id' => $tenant->id,
                    'title' => $exp['title'],
                ],
                [
                    'expense_category_id' => $catModels[$exp['category']]->id,
                    'category' => $exp['category'],
                    'amount' => $exp['amount'],
                    'expense_date' => $date,
                    'notes' => $exp['notes'],
                    'created_by' => $userId,
                ],
            );
        }
    }

    /**
     * @param  Collection<int, Product>  $products
     */
    private function seedDailyTransactions(Tenant $tenant, ?int $userId, $products): void
    {
        $methods = ['cash', 'cash', 'cash', 'qris', 'qris', 'transfer', 'debit'];
        $customers = [
            null,
            null,
            'Ibu Rina',
            'Pak Budi',
            'Mbak Dewi',
            'Mas Andi',
            'Warung Maju',
            'Bu Sari',
            'Pak Joko',
            'Teh Lilis',
        ];

        $today = Carbon::today();
        $productCount = $products->count();

        // Spread realistic sales across the last 29 days including today
        for ($daysAgo = 29; $daysAgo >= 0; $daysAgo--) {
            $date = $today->copy()->subDays($daysAgo);
            $dayTag = $date->format('Ymd');
            $invoicePrefix = "INV-DM-T{$tenant->id}-{$dayTag}";

            if (Transaction::withoutGlobalScopes()
                ->where('tenant_id', $tenant->id)
                ->where('invoice_number', 'like', "{$invoicePrefix}%")
                ->exists()) {
                continue;
            }

            // Weekends naturally have more transactions than weekdays
            $isWeekend = $date->isWeekend();
            $txPerDay = $isWeekend ? (3 + (($daysAgo + $tenant->id) % 3)) : (2 + (($daysAgo + $tenant->id) % 2));

            for ($t = 1; $t <= $txPerDay; $t++) {
                $txTime = $date->copy()->setHour(8 + (($t * 3 + $daysAgo) % 12))->setMinute(($t * 17 + $daysAgo * 7) % 60);
                $invoiceNumber = sprintf('%s-%02d', $invoicePrefix, $t);
                $method = $methods[($daysAgo + $t + $tenant->id) % count($methods)];
                $customer = $customers[($daysAgo * 3 + $t) % count($customers)];

                $basketSize = 2 + (($daysAgo + $t) % 3);
                $subtotal = 0.0;
                $totalCost = 0.0;
                $itemsPayload = [];

                for ($k = 0; $k < $basketSize; $k++) {
                    /** @var Product $product */
                    $product = $products[($daysAgo * 2 + $t + $k * 3) % $productCount];
                    $qty = 1 + (($daysAgo + $t + $k) % 4);
                    $unitPrice = (float) $product->selling_price;
                    $unitCost = (float) $product->cost_price;
                    $lineSub = $qty * $unitPrice;
                    $lineCost = $qty * $unitCost;

                    $subtotal += $lineSub;
                    $totalCost += $lineCost;

                    $itemsPayload[] = [
                        'product_id' => $product->id,
                        'product_name' => $product->name,
                        'product_type' => $product->type,
                        'unit' => $product->unit,
                        'qty' => $qty,
                        'conversion_qty' => 1,
                        'unit_cost' => $unitCost,
                        'unit_price' => $unitPrice,
                        'discount_type' => 'fixed',
                        'discount_value' => 0,
                        'discount_amount' => 0,
                        'subtotal' => $lineSub,
                        'total_cost' => $lineCost,
                        'margin_amount' => round($lineSub - $lineCost, 2),
                    ];
                }

                $discount = ($t === 2 && $subtotal > 100000) ? 5000.0 : 0.0;
                $afterDiscount = max(0.0, $subtotal - $discount);
                $grossProfit = round($afterDiscount - $totalCost, 2);

                $amountPaid = $method === 'cash'
                    ? (float) (ceil($afterDiscount / 10000) * 10000)
                    : $afterDiscount;

                $tx = Transaction::withoutGlobalScopes()->create([
                    'tenant_id' => $tenant->id,
                    'invoice_number' => $invoiceNumber,
                    'user_id' => $userId,
                    'customer_name' => $customer,
                    'subtotal' => $subtotal,
                    'discount_type' => 'fixed',
                    'discount_value' => $discount,
                    'discount_amount' => $discount,
                    'tax_rate' => 0,
                    'tax_amount' => 0,
                    'total_amount' => $afterDiscount,
                    'total_cost' => $totalCost,
                    'gross_profit' => $grossProfit,
                    'payment_method' => $method,
                    'amount_paid' => $amountPaid,
                    'change_amount' => max(0.0, $amountPaid - $afterDiscount),
                    'status' => Transaction::STATUS_COMPLETED,
                    'created_at' => $txTime,
                    'updated_at' => $txTime,
                ]);

                foreach ($itemsPayload as $row) {
                    TransactionItem::query()->create([
                        'transaction_id' => $tx->id,
                        ...$row,
                    ]);
                }

                // Record one summary stock movement for recent days so history tab looks realistic
                if ($daysAgo <= 7 && count($itemsPayload) > 0) {
                    $first = $itemsPayload[0];
                    $prod = $products->firstWhere('id', $first['product_id']);
                    if ($prod !== null) {
                        StockMovement::withoutGlobalScopes()->create([
                            'tenant_id' => $tenant->id,
                            'product_id' => $prod->id,
                            'type' => StockMovement::TYPE_SALE,
                            'qty_change' => -$first['qty'],
                            'stock_before' => (float) $prod->stock + $first['qty'],
                            'stock_after' => (float) $prod->stock,
                            'unit_cost' => $first['unit_cost'],
                            'total_cost' => $first['total_cost'],
                            'reference_type' => 'transaction',
                            'reference_id' => $tx->id,
                            'notes' => "Penjualan POS {$invoiceNumber}",
                            'created_by' => $userId,
                            'created_at' => $txTime,
                            'updated_at' => $txTime,
                        ]);
                    }
                }
            }
        }
    }
}
