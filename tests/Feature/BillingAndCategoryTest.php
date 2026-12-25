<?php

use App\Models\ExpenseCategory;
use App\Models\Invoice;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Support\Facades\Http;

test('tenant can manage product and expense categories in their own tables', function () {
    $tenant = Tenant::query()->create([
        'name' => 'Toko Kategori',
        'slug' => 'toko-kategori-'.uniqid(),
        'is_active' => true,
    ]);
    $user = User::factory()->create([
        'role' => User::ROLE_TENANT,
        'tenant_id' => $tenant->id,
        'is_active' => true,
    ]);

    $this->actingAs($user)
        ->post('/tenant/categories', ['name' => 'Elektronik'])
        ->assertRedirect();

    $this->actingAs($user)
        ->post('/tenant/expense-categories', ['name' => 'Listrik & Air'])
        ->assertRedirect();

    $expCat = ExpenseCategory::withoutGlobalScopes()->where('tenant_id', $tenant->id)->firstOrFail();

    $this->actingAs($user)
        ->post('/tenant/expenses', [
            'expense_category_id' => $expCat->id,
            'title' => 'Tagihan Listrik',
            'amount' => 120000,
            'expense_date' => now()->toDateString(),
        ])
        ->assertRedirect();

    $this->assertDatabaseHas('categories', ['tenant_id' => $tenant->id, 'name' => 'Elektronik']);
    $this->assertDatabaseHas('expense_categories', ['tenant_id' => $tenant->id, 'name' => 'Listrik & Air']);
    $this->assertDatabaseHas('expenses', ['tenant_id' => $tenant->id, 'expense_category_id' => $expCat->id]);
});

test('creating upgrade request generates an invoice and calls midtrans snap when configured', function () {
    config()->set('midtrans.server_key', 'SB-Mid-server-test-key');
    config()->set('midtrans.snap_url', 'https://app.sandbox.midtrans.com/snap/v1/transactions');

    Http::fake([
        'app.sandbox.midtrans.com/*' => Http::response([
            'token' => 'snap-token-abc',
            'redirect_url' => 'https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-token-abc',
        ], 201),
    ]);

    $tenant = Tenant::query()->create([
        'name' => 'Toko Midtrans',
        'slug' => 'toko-midtrans-'.uniqid(),
        'email' => 'midtrans@example.com',
        'is_active' => true,
    ]);
    $user = User::factory()->create([
        'role' => User::ROLE_TENANT,
        'tenant_id' => $tenant->id,
        'is_active' => true,
    ]);
    $plan = Plan::query()->create([
        'name' => 'Pro AI',
        'slug' => 'pro-ai-'.uniqid(),
        'price' => 99000,
        'duration_days' => 30,
        'ai_quota' => 150,
        'is_active' => true,
    ]);

    $this->actingAs($user)
        ->post('/tenant/subscription', ['plan_id' => $plan->id])
        ->assertRedirect();

    $invoice = Invoice::withoutGlobalScopes()->where('tenant_id', $tenant->id)->firstOrFail();
    expect($invoice->status)->toBe(Invoice::STATUS_PENDING)
        ->and($invoice->amount)->toBe(99000)
        ->and($invoice->midtrans_snap_token)->toBe('snap-token-abc')
        ->and($invoice->midtrans_redirect_url)->toContain('snap-token-abc');
});

test('midtrans webhook verifies signature, marks invoice paid, and activates subscription', function () {
    $serverKey = 'SB-Mid-server-secret';
    config()->set('midtrans.server_key', $serverKey);

    $tenant = Tenant::query()->create([
        'name' => 'Toko Webhook',
        'slug' => 'toko-webhook-'.uniqid(),
        'is_active' => true,
    ]);
    $plan = Plan::query()->create([
        'name' => 'Unlimited AI',
        'slug' => 'unlimited-ai-'.uniqid(),
        'price' => 249000,
        'duration_days' => 30,
        'ai_quota' => -1,
        'is_active' => true,
    ]);
    $sub = Subscription::withoutGlobalScopes()->create([
        'tenant_id' => $tenant->id,
        'plan_id' => $plan->id,
        'status' => Subscription::STATUS_PENDING,
        'amount_paid' => 249000,
        'ai_quota_limit' => -1,
        'ai_quota_used' => 0,
    ]);
    $orderId = 'TAG-TEST-'.$tenant->id;
    $invoice = Invoice::withoutGlobalScopes()->create([
        'tenant_id' => $tenant->id,
        'subscription_id' => $sub->id,
        'plan_id' => $plan->id,
        'invoice_number' => 'TAG-TEST-001',
        'amount' => 249000,
        'status' => Invoice::STATUS_PENDING,
        'payment_gateway' => 'midtrans',
        'midtrans_order_id' => $orderId,
    ]);

    // Invalid signature rejected
    $this->postJson('/webhooks/midtrans', [
        'order_id' => $orderId,
        'status_code' => '200',
        'gross_amount' => '249000.00',
        'signature_key' => 'invalid',
        'transaction_status' => 'settlement',
    ])->assertForbidden();

    // Valid signature activates subscription
    $validSignature = hash('sha512', $orderId.'200249000.00'.$serverKey);
    $this->postJson('/webhooks/midtrans', [
        'order_id' => $orderId,
        'status_code' => '200',
        'gross_amount' => '249000.00',
        'signature_key' => $validSignature,
        'transaction_status' => 'settlement',
        'payment_type' => 'qris',
        'transaction_id' => 'mid-trx-123',
    ])->assertOk();

    expect($invoice->fresh()->status)->toBe(Invoice::STATUS_PAID)
        ->and($invoice->fresh()->payment_type)->toBe('qris')
        ->and($sub->fresh()->status)->toBe(Subscription::STATUS_ACTIVE);
});
