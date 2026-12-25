<?php

use App\Models\Plan;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\StockOpname;
use App\Models\StoreNotification;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;

function createTenantWithUser(bool $withAiPlan = false): array
{
    $tenant = Tenant::query()->create([
        'name' => 'Toko '.fake()->company(),
        'slug' => 'toko-'.fake()->unique()->slug(),
        'is_active' => true,
    ]);

    $user = User::factory()->create([
        'role' => User::ROLE_TENANT,
        'tenant_id' => $tenant->id,
        'is_active' => true,
    ]);

    $plan = Plan::query()->create([
        'name' => $withAiPlan ? 'Pro AI' : 'Basic',
        'slug' => ($withAiPlan ? 'pro-' : 'basic-').fake()->unique()->slug(),
        'price' => $withAiPlan ? 99000 : 0,
        'duration_days' => 30,
        'ai_quota' => $withAiPlan ? 10 : 0,
        'is_active' => true,
    ]);

    Subscription::withoutGlobalScopes()->create([
        'tenant_id' => $tenant->id,
        'plan_id' => $plan->id,
        'status' => Subscription::STATUS_ACTIVE,
        'amount_paid' => $plan->price,
        'starts_at' => now(),
        'ends_at' => now()->addDays(30),
        'ai_quota_limit' => $plan->ai_quota,
        'ai_quota_used' => 0,
        'approved_at' => now(),
    ]);

    return [$tenant, $user];
}

test('admin and tenant routes enforce role boundaries', function () {
    $admin = User::factory()->create([
        'role' => User::ROLE_ADMIN,
        'tenant_id' => null,
        'is_active' => true,
    ]);
    [, $tenantUser] = createTenantWithUser();

    $this->actingAs($admin)->get('/admin')->assertOk();
    $this->actingAs($admin)->get('/tenant')->assertForbidden();

    $this->actingAs($tenantUser)->get('/tenant')->assertOk();
    $this->actingAs($tenantUser)->get('/admin')->assertForbidden();
});

test('pos checkout deducts stock only for products, snapshots margin, and triggers low stock alert', function () {
    [$tenant, $user] = createTenantWithUser();

    $product = Product::withoutGlobalScopes()->create([
        'tenant_id' => $tenant->id,
        'type' => Product::TYPE_PRODUCT,
        'name' => 'Minyak Goreng 1L',
        'unit' => 'pcs',
        'cost_price' => 14000,
        'selling_price' => 18000,
        'stock' => 6,
        'min_stock' => 5,
        'is_active' => true,
    ]);

    $service = Product::withoutGlobalScopes()->create([
        'tenant_id' => $tenant->id,
        'type' => Product::TYPE_SERVICE,
        'name' => 'Jasa Antar',
        'unit' => 'layanan',
        'cost_price' => 0,
        'selling_price' => 10000,
        'stock' => 0,
        'min_stock' => 0,
        'is_active' => true,
    ]);

    $this->actingAs($user)->post('/tenant/pos', [
        'items' => [
            ['product_id' => $product->id, 'qty' => 2],
            ['product_id' => $service->id, 'qty' => 1],
        ],
        'discount_type' => 'fixed',
        'discount_value' => 0,
        'tax_rate' => 0,
        'payment_method' => 'cash',
        'amount_paid' => 50000,
    ])->assertRedirect();

    expect((float) $product->fresh()->stock)->toBe(4.0)
        ->and((float) $service->fresh()->stock)->toBe(0.0);

    $trx = Transaction::withoutGlobalScopes()->firstOrFail();
    expect((float) $trx->total_amount)->toBe(46000.0)
        ->and((float) $trx->total_cost)->toBe(28000.0)
        ->and((float) $trx->gross_profit)->toBe(18000.0);

    expect(StockMovement::withoutGlobalScopes()->where('product_id', $product->id)->where('type', 'sale')->count())->toBe(1);
    expect(StoreNotification::withoutGlobalScopes()->where('product_id', $product->id)->where('type', 'low_stock')->count())->toBe(1);

    // Void restores stock
    $this->actingAs($user)->post("/tenant/pos/{$trx->id}/void", [
        'void_reason' => 'Salah input',
    ])->assertRedirect();

    expect((float) $product->fresh()->stock)->toBe(6.0);
    expect($trx->fresh()->status)->toBe(Transaction::STATUS_VOID);
});

test('ai analyze endpoint is blocked without active ai subscription and works with subscription', function () {
    [, $freeUser] = createTenantWithUser(withAiPlan: false);
    [$aiTenant, $aiUser] = createTenantWithUser(withAiPlan: true);

    $product = Product::withoutGlobalScopes()->create([
        'tenant_id' => $aiTenant->id,
        'type' => Product::TYPE_PRODUCT,
        'name' => 'Teh Botol 350ml',
        'unit' => 'botol',
        'cost_price' => 3500,
        'selling_price' => 6000,
        'stock' => 10,
        'min_stock' => 5,
        'is_active' => true,
    ]);

    $this->actingAs($freeUser)
        ->postJson('/tenant/stock/analyze', [
            'mode' => 'stock_in',
            'image' => UploadedFile::fake()->image('scan.jpg'),
        ])
        ->assertForbidden()
        ->assertJson(['upgrade_required' => true]);

    Http::fake([
        '*/v1/chat/completions' => Http::response([
            'choices' => [
                [
                    'message' => [
                        'content' => json_encode([
                            ['product_id' => $product->id, 'qty' => 3, 'confidence' => 0.92, 'reason' => 'Cocok'],
                        ]),
                    ],
                ],
            ],
        ]),
    ]);

    $this->actingAs($aiUser)
        ->postJson('/tenant/stock/analyze', [
            'mode' => 'stock_in',
            'image' => UploadedFile::fake()->image('scan.jpg'),
        ])
        ->assertOk()
        ->assertJsonCount(1, 'items')
        ->assertJsonPath('items.0.product_id', $product->id);
});

test('stock opname finalize adjusts stock and records opname movement', function () {
    [$tenant, $user] = createTenantWithUser();

    $product = Product::withoutGlobalScopes()->create([
        'tenant_id' => $tenant->id,
        'type' => Product::TYPE_PRODUCT,
        'name' => 'Gula Pasir 1kg',
        'unit' => 'kg',
        'cost_price' => 15000,
        'selling_price' => 18500,
        'stock' => 10,
        'min_stock' => 3,
        'is_active' => true,
    ]);

    $this->actingAs($user)->post('/tenant/opname', [
        'notes' => 'Opname rutin',
    ])->assertRedirect();

    $opname = StockOpname::withoutGlobalScopes()->with('items')->firstOrFail();
    $item = $opname->items->firstOrFail();

    $this->actingAs($user)->put("/tenant/opname/{$opname->id}", [
        'items' => [
            ['id' => $item->id, 'physical_stock' => 8, 'reason' => 'Rusak 2 kg'],
        ],
    ])->assertRedirect();

    $this->actingAs($user)->post("/tenant/opname/{$opname->id}/finalize")
        ->assertRedirect();

    expect((float) $product->fresh()->stock)->toBe(8.0)
        ->and($opname->fresh()->status)->toBe(StockOpname::STATUS_FINALIZED)
        ->and(StockMovement::withoutGlobalScopes()->where('type', 'opname')->count())->toBe(1);
});
