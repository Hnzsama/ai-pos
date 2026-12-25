<?php

namespace Database\Seeders;

use App\Models\AiScanLog;
use App\Models\Category;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\Invoice;
use App\Models\Plan;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\StockOpname;
use App\Models\StockOpnameItem;
use App\Models\StoreNotification;
use App\Models\Subscription;
use App\Models\Supplier;
use App\Models\Tenant;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoTenantSeeder extends Seeder
{
    public function run(): void
    {
        $freePlan = Plan::query()->where('slug', 'basic')->firstOrFail();
        $proPlan = Plan::query()->where('slug', 'pro-ai')->firstOrFail();
        $unlimitedPlan = Plan::query()->where('slug', 'unlimited-ai')->firstOrFail();
        $admin = User::query()->where('role', User::ROLE_ADMIN)->firstOrFail();

        // Tenant 1: Toko Berkah Jaya (Pro AI)
        $tenant1 = Tenant::query()->firstOrCreate(
            ['slug' => 'toko-berkah-jaya'],
            [
                'name' => 'Toko Berkah Jaya',
                'owner_name' => 'Budi Santoso',
                'phone' => '081234567890',
                'email' => 'owner@berkahjaya.test',
                'address' => 'Jl. Merdeka No. 45, Bandung',
                'receipt_footer' => 'Terima kasih sudah berbelanja di Toko Berkah Jaya!',
                'default_tax_rate' => 0,
                'is_active' => true,
            ],
        );

        $owner1 = User::query()->firstOrCreate(
            ['email' => 'owner@berkahjaya.test'],
            [
                'name' => 'Budi Santoso',
                'password' => Hash::make('password'),
                'role' => User::ROLE_TENANT,
                'tenant_id' => $tenant1->id,
                'is_active' => true,
                'email_verified_at' => now(),
            ],
        );

        $sub1 = Subscription::withoutGlobalScopes()->firstOrCreate(
            [
                'tenant_id' => $tenant1->id,
                'plan_id' => $proPlan->id,
                'status' => Subscription::STATUS_ACTIVE,
            ],
            [
                'amount_paid' => $proPlan->price,
                'starts_at' => now()->subDays(10),
                'ends_at' => now()->addDays(20),
                'ai_quota_limit' => $proPlan->ai_quota,
                'ai_quota_used' => 18,
                'payment_note' => 'Pembayaran QRIS Midtrans berhasil',
                'admin_note' => 'Aktif otomatis via Midtrans.',
                'approved_by' => $admin->id,
                'approved_at' => now()->subDays(10),
            ],
        );

        Invoice::withoutGlobalScopes()->firstOrCreate(
            ['invoice_number' => 'TAG-20261212-BRK001'],
            [
                'tenant_id' => $tenant1->id,
                'subscription_id' => $sub1->id,
                'plan_id' => $proPlan->id,
                'amount' => $proPlan->price,
                'status' => Invoice::STATUS_PAID,
                'payment_gateway' => 'midtrans',
                'payment_type' => 'qris',
                'midtrans_order_id' => 'TAG-20261212-BRK001-'.$tenant1->id,
                'midtrans_transaction_id' => 'mid-demo-0001',
                'due_at' => now()->subDays(9),
                'paid_at' => now()->subDays(10),
            ],
        );

        $catSembako = Category::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant1->id, 'name' => 'Sembako']);
        $catMinuman = Category::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant1->id, 'name' => 'Minuman']);
        $catSnack = Category::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant1->id, 'name' => 'Snack']);
        $catJasa = Category::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant1->id, 'name' => 'Jasa']);

        $expCatListrik = ExpenseCategory::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant1->id, 'name' => 'Listrik & Air']);
        $expCatKemasan = ExpenseCategory::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant1->id, 'name' => 'Kemasan']);
        $expCatGaji = ExpenseCategory::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant1->id, 'name' => 'Gaji Karyawan']);
        ExpenseCategory::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant1->id, 'name' => 'Sewa Tempat']);
        ExpenseCategory::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant1->id, 'name' => 'Transportasi']);
        ExpenseCategory::purchaseOrderCategoryFor($tenant1->id);

        $supSembako = Supplier::withoutGlobalScopes()->firstOrCreate(
            ['tenant_id' => $tenant1->id, 'name' => 'CV Sumber Pangan'],
            [
                'pic_name' => 'Pak Hendra',
                'whatsapp' => '081298765432',
                'supplier_type' => 'Sembako',
                'address' => 'Pasar Induk Caringin Blok B-12',
                'notes' => 'Kirim setiap Selasa & Jumat.',
            ],
        );

        $supMinuman = Supplier::withoutGlobalScopes()->firstOrCreate(
            ['tenant_id' => $tenant1->id, 'name' => 'PT Segar Nusantara'],
            [
                'pic_name' => 'Bu Sari',
                'whatsapp' => '085612345678',
                'supplier_type' => 'Minuman',
                'address' => 'Jl. Soekarno Hatta No. 102',
                'notes' => 'Minimal order 3 dus.',
            ],
        );

        $supKemasan = Supplier::withoutGlobalScopes()->firstOrCreate(
            ['tenant_id' => $tenant1->id, 'name' => 'Toko Plastik Murni'],
            [
                'pic_name' => 'Mas Dedi',
                'whatsapp' => '087711223344',
                'supplier_type' => 'Kemasan',
                'address' => 'Jl. Kopo No. 88',
                'notes' => 'Kantong kresek, cup, dan lakban.',
            ],
        );

        $productsData = [
            ['category_id' => $catSembako->id, 'supplier_id' => $supSembako->id, 'type' => Product::TYPE_PRODUCT, 'name' => 'Beras Premium 5kg', 'sku' => 'BRS-5KG', 'unit' => 'sak', 'cost_price' => 62000, 'selling_price' => 75000, 'stock' => 24, 'min_stock' => 8],
            ['category_id' => $catSembako->id, 'supplier_id' => $supSembako->id, 'type' => Product::TYPE_PRODUCT, 'name' => 'Minyak Goreng 1L', 'sku' => 'MYK-1L', 'unit' => 'pcs', 'cost_price' => 14500, 'selling_price' => 18000, 'stock' => 4, 'min_stock' => 10],
            ['category_id' => $catSembako->id, 'supplier_id' => $supSembako->id, 'type' => Product::TYPE_PRODUCT, 'name' => 'Gula Pasir 1kg', 'sku' => 'GLA-1KG', 'unit' => 'kg', 'cost_price' => 15000, 'selling_price' => 18500, 'stock' => 18, 'min_stock' => 6],
            ['category_id' => $catSembako->id, 'supplier_id' => $supSembako->id, 'type' => Product::TYPE_PRODUCT, 'name' => 'Telur Ayam 1kg', 'sku' => 'TLR-1KG', 'unit' => 'kg', 'cost_price' => 25500, 'selling_price' => 29500, 'stock' => 14, 'min_stock' => 5],
            ['category_id' => $catMinuman->id, 'supplier_id' => $supMinuman->id, 'type' => Product::TYPE_PRODUCT, 'name' => 'Air Mineral 600ml', 'sku' => 'AMR-600', 'unit' => 'botol', 'cost_price' => 2200, 'selling_price' => 4000, 'stock' => 6, 'min_stock' => 12],
            ['category_id' => $catMinuman->id, 'supplier_id' => $supMinuman->id, 'type' => Product::TYPE_PRODUCT, 'name' => 'Teh Botol 350ml', 'sku' => 'THB-350', 'unit' => 'botol', 'cost_price' => 3500, 'selling_price' => 6000, 'stock' => 32, 'min_stock' => 10],
            ['category_id' => $catMinuman->id, 'supplier_id' => $supMinuman->id, 'type' => Product::TYPE_PRODUCT, 'name' => 'Kopi Susu Kaleng 240ml', 'sku' => 'KPS-240', 'unit' => 'kaleng', 'cost_price' => 6200, 'selling_price' => 9500, 'stock' => 22, 'min_stock' => 8],
            ['category_id' => $catSnack->id, 'supplier_id' => $supKemasan->id, 'type' => Product::TYPE_PRODUCT, 'name' => 'Keripik Kentang Original', 'sku' => 'KRK-ORI', 'unit' => 'bungkus', 'cost_price' => 7500, 'selling_price' => 11000, 'stock' => 20, 'min_stock' => 5],
            ['category_id' => $catJasa->id, 'supplier_id' => null, 'type' => Product::TYPE_SERVICE, 'name' => 'Jasa Antar Dalam Kota', 'sku' => 'JSA-ANT', 'unit' => 'layanan', 'cost_price' => 0, 'selling_price' => 10000, 'stock' => 0, 'min_stock' => 0],
            ['category_id' => $catJasa->id, 'supplier_id' => null, 'type' => Product::TYPE_SERVICE, 'name' => 'Jasa Bungkus Kado', 'sku' => 'JSA-KDO', 'unit' => 'layanan', 'cost_price' => 1500, 'selling_price' => 5000, 'stock' => 0, 'min_stock' => 0],
        ];

        $products = [];
        foreach ($productsData as $data) {
            $product = Product::withoutGlobalScopes()->firstOrCreate(
                ['tenant_id' => $tenant1->id, 'sku' => $data['sku']],
                array_merge($data, ['is_active' => true]),
            );
            $products[$data['sku']] = $product;
        }

        if (StockMovement::withoutGlobalScopes()->where('tenant_id', $tenant1->id)->count() === 0) {
            foreach ($products as $product) {
                if ($product->isProduct()) {
                    StockMovement::withoutGlobalScopes()->create([
                        'tenant_id' => $tenant1->id,
                        'product_id' => $product->id,
                        'type' => StockMovement::TYPE_STOCK_IN,
                        'qty_change' => $product->stock,
                        'stock_before' => 0,
                        'stock_after' => $product->stock,
                        'unit_cost' => $product->cost_price,
                        'total_cost' => $product->stock * $product->cost_price,
                        'reference_type' => 'seed',
                        'notes' => 'Stok awal toko',
                        'created_by' => $owner1->id,
                        'created_at' => now()->subDays(7),
                    ]);
                }
            }
        }

        // Seed 7 days of transactions for rich charts & margin reports
        if (Transaction::withoutGlobalScopes()->where('tenant_id', $tenant1->id)->count() < 7) {
            $sampleOrders = [
                ['days_ago' => 6, 'code' => 'D6-01', 'method' => 'cash', 'customer' => 'Pak Agus', 'items' => [['sku' => 'BRS-5KG', 'qty' => 2], ['sku' => 'TLR-1KG', 'qty' => 2]]],
                ['days_ago' => 5, 'code' => 'D5-01', 'method' => 'cash', 'customer' => 'Ibu Ani', 'items' => [['sku' => 'BRS-5KG', 'qty' => 2], ['sku' => 'MYK-1L', 'qty' => 3]]],
                ['days_ago' => 4, 'code' => 'D4-01', 'method' => 'qris', 'customer' => 'Rina', 'items' => [['sku' => 'KPS-240', 'qty' => 4], ['sku' => 'KRK-ORI', 'qty' => 3]]],
                ['days_ago' => 3, 'code' => 'D3-01', 'method' => 'qris', 'customer' => null, 'items' => [['sku' => 'THB-350', 'qty' => 5], ['sku' => 'KRK-ORI', 'qty' => 4], ['sku' => 'JSA-KDO', 'qty' => 1]]],
                ['days_ago' => 2, 'code' => 'D2-01', 'method' => 'debit', 'customer' => 'Bu Maya', 'items' => [['sku' => 'BRS-5KG', 'qty' => 3], ['sku' => 'MYK-1L', 'qty' => 2], ['sku' => 'TLR-1KG', 'qty' => 2]]],
                ['days_ago' => 1, 'code' => 'D1-01', 'method' => 'transfer', 'customer' => 'Pak Rahmat', 'items' => [['sku' => 'BRS-5KG', 'qty' => 1], ['sku' => 'GLA-1KG', 'qty' => 3], ['sku' => 'JSA-ANT', 'qty' => 1]]],
                ['days_ago' => 0, 'code' => 'D0-01', 'method' => 'cash', 'customer' => 'Ibu Dewi', 'items' => [['sku' => 'AMR-600', 'qty' => 6], ['sku' => 'THB-350', 'qty' => 4], ['sku' => 'KRK-ORI', 'qty' => 2]]],
                ['days_ago' => 0, 'code' => 'D0-02', 'method' => 'qris', 'customer' => 'Mas Dimas', 'items' => [['sku' => 'BRS-5KG', 'qty' => 2], ['sku' => 'KPS-240', 'qty' => 3], ['sku' => 'JSA-ANT', 'qty' => 1]]],
            ];

            foreach ($sampleOrders as $idx => $order) {
                $createdAt = now()->subDays($order['days_ago'])->setHour(9 + ($idx % 8));
                $invoiceNum = 'INV-'.$createdAt->format('Ymd').'-'.$order['code'];

                if (Transaction::withoutGlobalScopes()->where('tenant_id', $tenant1->id)->where('invoice_number', $invoiceNum)->exists()) {
                    continue;
                }

                $subtotal = 0;
                $totalCost = 0;

                foreach ($order['items'] as $item) {
                    $p = $products[$item['sku']];
                    $subtotal += $p->selling_price * $item['qty'];
                    $totalCost += $p->cost_price * $item['qty'];
                }

                $trx = Transaction::withoutGlobalScopes()->create([
                    'tenant_id' => $tenant1->id,
                    'invoice_number' => $invoiceNum,
                    'user_id' => $owner1->id,
                    'customer_name' => $order['customer'],
                    'subtotal' => $subtotal,
                    'discount_type' => 'fixed',
                    'discount_value' => 0,
                    'discount_amount' => 0,
                    'tax_rate' => 0,
                    'tax_amount' => 0,
                    'total_amount' => $subtotal,
                    'total_cost' => $totalCost,
                    'gross_profit' => $subtotal - $totalCost,
                    'payment_method' => $order['method'],
                    'amount_paid' => $subtotal,
                    'change_amount' => 0,
                    'status' => Transaction::STATUS_COMPLETED,
                    'created_at' => $createdAt,
                    'updated_at' => $createdAt,
                ]);

                foreach ($order['items'] as $item) {
                    $p = $products[$item['sku']];
                    $lineSubtotal = $p->selling_price * $item['qty'];
                    $lineCost = $p->cost_price * $item['qty'];

                    TransactionItem::query()->create([
                        'transaction_id' => $trx->id,
                        'product_id' => $p->id,
                        'product_name' => $p->name,
                        'product_type' => $p->type,
                        'unit' => $p->unit,
                        'qty' => $item['qty'],
                        'unit_cost' => $p->cost_price,
                        'unit_price' => $p->selling_price,
                        'discount_type' => 'fixed',
                        'discount_value' => 0,
                        'discount_amount' => 0,
                        'subtotal' => $lineSubtotal,
                        'total_cost' => $lineCost,
                        'margin_amount' => $lineSubtotal - $lineCost,
                        'created_at' => $createdAt,
                        'updated_at' => $createdAt,
                    ]);
                }
            }
        }

        // Expenses linked to expense_categories
        if (Expense::withoutGlobalScopes()->where('tenant_id', $tenant1->id)->count() < 3) {
            Expense::withoutGlobalScopes()->firstOrCreate(
                ['tenant_id' => $tenant1->id, 'title' => 'Token Listrik Toko'],
                [
                    'expense_category_id' => $expCatListrik->id,
                    'category' => $expCatListrik->name,
                    'amount' => 150000,
                    'expense_date' => now()->subDays(4)->toDateString(),
                    'notes' => 'Pembelian token bulanan',
                    'created_by' => $owner1->id,
                ],
            );
            Expense::withoutGlobalScopes()->firstOrCreate(
                ['tenant_id' => $tenant1->id, 'title' => 'Kantong Kresek & Lakban'],
                [
                    'expense_category_id' => $expCatKemasan->id,
                    'category' => $expCatKemasan->name,
                    'amount' => 45000,
                    'expense_date' => now()->toDateString(),
                    'notes' => 'Beli di Toko Plastik Murni',
                    'created_by' => $owner1->id,
                ],
            );
            Expense::withoutGlobalScopes()->firstOrCreate(
                ['tenant_id' => $tenant1->id, 'title' => 'Uang Makan Kasir'],
                [
                    'expense_category_id' => $expCatGaji->id,
                    'category' => $expCatGaji->name,
                    'amount' => 60000,
                    'expense_date' => now()->subDays(2)->toDateString(),
                    'notes' => 'Tunjangan harian',
                    'created_by' => $owner1->id,
                ],
            );
        }

        // Sample Stock Opname
        $opname = StockOpname::withoutGlobalScopes()->firstOrCreate(
            ['tenant_id' => $tenant1->id, 'code' => 'OPN-20261220-001'],
            [
                'category_id' => $catMinuman->id,
                'status' => StockOpname::STATUS_FINALIZED,
                'notes' => 'Opname rutin rak minuman',
                'total_difference_value' => -7000,
                'finalized_at' => now()->subDays(2),
                'created_by' => $owner1->id,
            ],
        );
        StockOpnameItem::query()->firstOrCreate(
            ['stock_opname_id' => $opname->id, 'product_id' => $products['THB-350']->id],
            [
                'system_stock' => 34,
                'physical_stock' => 32,
                'difference' => -2,
                'unit_cost' => 3500,
                'difference_value' => -7000,
                'reason' => '2 botol pecah di gudang',
            ],
        );

        if (StoreNotification::withoutGlobalScopes()->where('tenant_id', $tenant1->id)->count() === 0) {
            foreach ([$products['MYK-1L'], $products['AMR-600']] as $lowProduct) {
                StoreNotification::withoutGlobalScopes()->create([
                    'tenant_id' => $tenant1->id,
                    'type' => StoreNotification::TYPE_LOW_STOCK,
                    'title' => 'Stok Kritikal: '.$lowProduct->name,
                    'message' => sprintf('Sisa stok %.0f %s (batas minimum %.0f %s). Segera restock.', $lowProduct->stock, $lowProduct->unit, $lowProduct->min_stock, $lowProduct->unit),
                    'product_id' => $lowProduct->id,
                    'is_read' => false,
                ]);
            }
        }

        if (AiScanLog::withoutGlobalScopes()->where('tenant_id', $tenant1->id)->count() === 0) {
            AiScanLog::withoutGlobalScopes()->create([
                'tenant_id' => $tenant1->id,
                'user_id' => $owner1->id,
                'mode' => 'stock_in',
                'provider' => config('ai.vision_provider', 'llamafile'),
                'detected_items' => [
                    ['product_id' => $products['THB-350']->id, 'name' => 'Teh Botol 350ml', 'qty' => 12, 'confidence' => 0.91],
                ],
                'status' => AiScanLog::STATUS_SUCCESS,
                'processing_ms' => 1420,
            ]);
        }

        // Tenant 2: Warung Maju Mandiri (Free / Basic + Pending Pro AI Invoice)
        $tenant2 = Tenant::query()->firstOrCreate(
            ['slug' => 'warung-maju-mandiri'],
            [
                'name' => 'Warung Maju Mandiri',
                'owner_name' => 'Siti Aminah',
                'phone' => '082112345678',
                'email' => 'owner@majumandiri.test',
                'address' => 'Jl. Diponegoro No. 12, Surabaya',
                'receipt_footer' => 'Terima kasih atas kunjungannya!',
                'default_tax_rate' => 0,
                'is_active' => true,
            ],
        );

        User::query()->firstOrCreate(
            ['email' => 'owner@majumandiri.test'],
            [
                'name' => 'Siti Aminah',
                'password' => Hash::make('password'),
                'role' => User::ROLE_TENANT,
                'tenant_id' => $tenant2->id,
                'is_active' => true,
                'email_verified_at' => now(),
            ],
        );

        Subscription::withoutGlobalScopes()->firstOrCreate(
            [
                'tenant_id' => $tenant2->id,
                'plan_id' => $freePlan->id,
                'status' => Subscription::STATUS_ACTIVE,
            ],
            [
                'amount_paid' => 0,
                'starts_at' => now()->subDays(5),
                'ends_at' => now()->addDays(25),
                'ai_quota_limit' => 0,
                'ai_quota_used' => 0,
                'approved_by' => $admin->id,
                'approved_at' => now()->subDays(5),
            ],
        );

        $pendingSub2 = Subscription::withoutGlobalScopes()->firstOrCreate(
            [
                'tenant_id' => $tenant2->id,
                'plan_id' => $proPlan->id,
                'status' => Subscription::STATUS_PENDING,
            ],
            [
                'amount_paid' => $proPlan->price,
                'ai_quota_limit' => $proPlan->ai_quota,
                'ai_quota_used' => 0,
                'payment_note' => 'Menunggu pembayaran Midtrans untuk paket Pro AI',
            ],
        );

        Invoice::withoutGlobalScopes()->firstOrCreate(
            ['invoice_number' => 'TAG-20261222-WMM001'],
            [
                'tenant_id' => $tenant2->id,
                'subscription_id' => $pendingSub2->id,
                'plan_id' => $proPlan->id,
                'amount' => $proPlan->price,
                'status' => Invoice::STATUS_PENDING,
                'payment_gateway' => 'midtrans',
                'midtrans_order_id' => 'TAG-20261222-WMM001-'.$tenant2->id,
                'due_at' => now()->addHours(24),
            ],
        );

        $cat2 = Category::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant2->id, 'name' => 'Harian']);
        ExpenseCategory::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant2->id, 'name' => 'Listrik & Air']);
        ExpenseCategory::purchaseOrderCategoryFor($tenant2->id);
        Product::withoutGlobalScopes()->firstOrCreate(
            ['tenant_id' => $tenant2->id, 'sku' => 'KOP-SAC'],
            [
                'category_id' => $cat2->id,
                'type' => Product::TYPE_PRODUCT,
                'name' => 'Kopi Sachet Mix',
                'unit' => 'sachet',
                'cost_price' => 1500,
                'selling_price' => 2500,
                'stock' => 40,
                'min_stock' => 10,
                'is_active' => true,
            ],
        );

        // Tenant 3: Toko Nusantara Makmur (Unlimited AI)
        $tenant3 = Tenant::query()->firstOrCreate(
            ['slug' => 'toko-nusantara-makmur'],
            [
                'name' => 'Toko Nusantara Makmur',
                'owner_name' => 'Rina Wijaya',
                'phone' => '081399887766',
                'email' => 'owner@nusantara.test',
                'address' => 'Jl. Ahmad Yani No. 88, Jakarta Timur',
                'receipt_footer' => 'Terima kasih sudah berbelanja di Toko Nusantara Makmur!',
                'default_tax_rate' => 0,
                'is_active' => true,
            ],
        );

        User::query()->firstOrCreate(
            ['email' => 'owner@nusantara.test'],
            [
                'name' => 'Rina Wijaya',
                'password' => Hash::make('password'),
                'role' => User::ROLE_TENANT,
                'tenant_id' => $tenant3->id,
                'is_active' => true,
                'email_verified_at' => now(),
            ],
        );

        $sub3 = Subscription::withoutGlobalScopes()->firstOrCreate(
            [
                'tenant_id' => $tenant3->id,
                'plan_id' => $unlimitedPlan->id,
                'status' => Subscription::STATUS_ACTIVE,
            ],
            [
                'amount_paid' => $unlimitedPlan->price,
                'starts_at' => now()->subDays(2),
                'ends_at' => now()->addDays(28),
                'ai_quota_limit' => -1,
                'ai_quota_used' => 0,
                'payment_note' => 'Pembayaran Midtrans paket Unlimited AI berhasil',
                'admin_note' => 'Aktif otomatis via Midtrans.',
                'approved_by' => $admin->id,
                'approved_at' => now()->subDays(2),
            ],
        );

        Invoice::withoutGlobalScopes()->firstOrCreate(
            ['invoice_number' => 'TAG-20261221-NSM001'],
            [
                'tenant_id' => $tenant3->id,
                'subscription_id' => $sub3->id,
                'plan_id' => $unlimitedPlan->id,
                'amount' => $unlimitedPlan->price,
                'status' => Invoice::STATUS_PAID,
                'payment_gateway' => 'midtrans',
                'payment_type' => 'bank_transfer',
                'midtrans_order_id' => 'TAG-20261221-NSM001-'.$tenant3->id,
                'midtrans_transaction_id' => 'mid-demo-0003',
                'due_at' => now()->subDay(),
                'paid_at' => now()->subDays(2),
            ],
        );

        $cat3Sembako = Category::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant3->id, 'name' => 'Sembako']);
        $cat3Minuman = Category::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant3->id, 'name' => 'Minuman']);
        ExpenseCategory::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant3->id, 'name' => 'Listrik & Air']);
        ExpenseCategory::withoutGlobalScopes()->firstOrCreate(['tenant_id' => $tenant3->id, 'name' => 'Kemasan']);
        ExpenseCategory::purchaseOrderCategoryFor($tenant3->id);

        $sup3 = Supplier::withoutGlobalScopes()->firstOrCreate(
            ['tenant_id' => $tenant3->id, 'name' => 'UD Jaya Abadi'],
            [
                'pic_name' => 'Pak Anton',
                'whatsapp' => '081277665544',
                'supplier_type' => 'Sembako & Minuman',
                'address' => 'Pasar Kramat Jati Blok C-4',
                'notes' => 'Pengiriman H+1.',
            ],
        );

        foreach ([
            ['category_id' => $cat3Sembako->id, 'supplier_id' => $sup3->id, 'type' => Product::TYPE_PRODUCT, 'name' => 'Beras Ramos 5kg', 'sku' => 'NSM-BRS5', 'unit' => 'sak', 'cost_price' => 60000, 'selling_price' => 72000, 'stock' => 20, 'min_stock' => 5],
            ['category_id' => $cat3Sembako->id, 'supplier_id' => $sup3->id, 'type' => Product::TYPE_PRODUCT, 'name' => 'Minyak Kita 1L', 'sku' => 'NSM-MYK1', 'unit' => 'pouch', 'cost_price' => 14000, 'selling_price' => 17000, 'stock' => 30, 'min_stock' => 8],
            ['category_id' => $cat3Minuman->id, 'supplier_id' => $sup3->id, 'type' => Product::TYPE_PRODUCT, 'name' => 'Air Mineral 600ml', 'sku' => 'NSM-AMR6', 'unit' => 'botol', 'cost_price' => 2000, 'selling_price' => 4000, 'stock' => 48, 'min_stock' => 12],
        ] as $data) {
            Product::withoutGlobalScopes()->firstOrCreate(
                ['tenant_id' => $tenant3->id, 'sku' => $data['sku']],
                array_merge($data, ['is_active' => true]),
            );
        }
    }
}
