<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\Product;
use App\Models\PurchaseOrder;
use App\Models\StockMovement;
use App\Models\Supplier;
use App\Models\SupplierProduct;
use App\Models\SupplierProfile;
use App\Services\MidtransService;
use App\Services\ShippingCalculatorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PurchaseOrderController extends Controller
{
    public function index(Request $request): Response
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null, 403);

        $orders = PurchaseOrder::query()
            ->where('tenant_id', $tenant->id)
            ->with(['supplierProfile', 'items'])
            ->latest('id')
            ->get()
            ->map(fn (PurchaseOrder $o): array => [
                'id' => $o->id,
                'order_number' => $o->order_number,
                'supplier_name' => $o->supplierProfile?->name ?? 'Supplier',
                'supplier_whatsapp' => $o->supplierProfile?->formattedWhatsapp(),
                'status' => $o->status,
                'payment_status' => $o->payment_status,
                'payment_method' => $o->payment_method ?: PurchaseOrder::PAYMENT_METHOD_CASH,
                'midtrans_redirect_url' => $o->midtrans_redirect_url,
                'due_date' => $o->due_date?->toDateString(),
                'subtotal_amount' => (float) ($o->subtotal_amount > 0 ? $o->subtotal_amount : $o->total_amount),
                'shipping_distance_km' => $o->shipping_distance_km !== null ? (float) $o->shipping_distance_km : null,
                'shipping_cost' => (float) $o->shipping_cost,
                'shipping_method' => $o->shipping_method,
                'total_amount' => (float) $o->total_amount,
                'notes' => $o->notes,
                'supplier_notes' => $o->supplier_notes,
                'created_at' => $o->created_at?->toIso8601String(),
                'items' => $o->items->map(fn ($item): array => [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'product_name' => $item->product_name,
                    'unit' => $item->unit,
                    'unit_qty' => (int) ($item->unit_qty ?: 1),
                    'unit_note' => $item->unit_note,
                    'qty' => (float) $item->qty,
                    'unit_price' => (float) $item->unit_price,
                    'subtotal' => (float) $item->subtotal,
                ])->values()->all(),
            ]);

        $supplierProfiles = SupplierProfile::query()
            ->where('is_active', true)
            ->with(['products' => fn ($q) => $q->where('is_active', true)->orderBy('name')])
            ->orderBy('name')
            ->get()
            ->map(fn (SupplierProfile $sp): array => [
                'id' => $sp->id,
                'name' => $sp->name,
                'supplier_type' => $sp->supplier_type,
                'whatsapp' => $sp->formattedWhatsapp(),
                'midtrans_enabled' => $sp->hasMidtransConfigured(),
                'distance_km' => $sp->distanceKmFrom($tenant->latitude, $tenant->longitude),
                'products' => $sp->products->map(fn (SupplierProduct $p): array => [
                    'id' => $p->id,
                    'name' => $p->name,
                    'unit' => $p->unit,
                    'unit_qty' => (int) ($p->unit_qty ?: 1),
                    'unit_note' => $p->unit_note,
                    'price' => (float) $p->price,
                    'min_order_qty' => (int) $p->min_order_qty,
                    'stock' => (int) $p->stock,
                ])->values()->all(),
            ]);

        $storeProducts = Product::query()
            ->where('type', Product::TYPE_PRODUCT)
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'unit', 'stock']);

        return Inertia::render('tenant/orders/index', [
            'orders' => $orders,
            'supplierProfiles' => $supplierProfiles,
            'storeProducts' => $storeProducts,
        ]);
    }

    public function shippingEstimate(Request $request, ShippingCalculatorService $shipping): JsonResponse
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null, 403);

        $supplierProfileId = $request->integer('supplier_profile_id');
        $supplierProfile = SupplierProfile::query()->where('is_active', true)->find($supplierProfileId);

        if ($supplierProfile === null) {
            return response()->json(['message' => 'Supplier tidak ditemukan.'], 404);
        }

        $estimate = $shipping->calculate(
            fromLat: $supplierProfile->latitude,
            fromLng: $supplierProfile->longitude,
            toLat: $tenant->latitude,
            toLng: $tenant->longitude,
            supplier: $supplierProfile,
        );

        return response()->json($estimate);
    }

    public function store(
        Request $request,
        ShippingCalculatorService $shipping,
        MidtransService $midtrans,
    ): \Symfony\Component\HttpFoundation\Response {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null, 403);

        $validated = $request->validate([
            'supplier_profile_id' => ['required', 'exists:supplier_profiles,id'],
            'payment_method' => ['nullable', 'in:cash,midtrans'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.supplier_product_id' => ['required', 'exists:supplier_products,id'],
            'items.*.product_id' => ['nullable', 'exists:products,id'],
            'items.*.qty' => ['required', 'numeric', 'min:1'],
        ]);

        $supplierProfile = SupplierProfile::query()->findOrFail($validated['supplier_profile_id']);
        $paymentMethod = ($validated['payment_method'] ?? PurchaseOrder::PAYMENT_METHOD_CASH) === PurchaseOrder::PAYMENT_METHOD_MIDTRANS
            && $supplierProfile->hasMidtransConfigured()
                ? PurchaseOrder::PAYMENT_METHOD_MIDTRANS
                : PurchaseOrder::PAYMENT_METHOD_CASH;
        $shippingEstimate = $shipping->calculate(
            fromLat: $supplierProfile->latitude,
            fromLng: $supplierProfile->longitude,
            toLat: $tenant->latitude,
            toLng: $tenant->longitude,
            supplier: $supplierProfile,
        );

        $po = DB::transaction(function () use ($request, $tenant, $supplierProfile, $validated, $shippingEstimate, $paymentMethod): PurchaseOrder {
            $subtotalAmount = 0.0;
            $preparedItems = [];

            foreach ($validated['items'] as $line) {
                $sp = SupplierProduct::query()
                    ->where('supplier_profile_id', $supplierProfile->id)
                    ->findOrFail($line['supplier_product_id']);

                $qty = (float) $line['qty'];
                $unitPrice = (float) $sp->price;
                $subtotal = $qty * $unitPrice;
                $subtotalAmount += $subtotal;

                $preparedItems[] = [
                    'supplier_product_id' => $sp->id,
                    'product_id' => $line['product_id'] ?? null,
                    'product_name' => $sp->name,
                    'unit' => $sp->unit,
                    'unit_qty' => max(1, (int) ($sp->unit_qty ?: 1)),
                    'unit_note' => $sp->unit_note,
                    'qty' => $qty,
                    'unit_price' => $unitPrice,
                    'subtotal' => $subtotal,
                ];
            }

            $shippingCost = (float) $shippingEstimate['shipping_cost'];
            $grandTotal = $subtotalAmount + $shippingCost;

            $orderNumber = 'PO-'.now()->format('Ymd').'-'.Str::upper(Str::random(5));

            $order = PurchaseOrder::query()->create([
                'order_number' => $orderNumber,
                'tenant_id' => $tenant->id,
                'supplier_profile_id' => $supplierProfile->id,
                'status' => PurchaseOrder::STATUS_PENDING,
                'payment_status' => PurchaseOrder::PAYMENT_UNPAID,
                'payment_method' => $paymentMethod,
                'midtrans_order_id' => $paymentMethod === PurchaseOrder::PAYMENT_METHOD_MIDTRANS ? $orderNumber : null,
                'due_date' => $validated['due_date'] ?? now()->addDays(7)->toDateString(),
                'subtotal_amount' => $subtotalAmount,
                'shipping_distance_km' => $shippingEstimate['distance_km'],
                'shipping_cost' => $shippingCost,
                'shipping_method' => $shippingEstimate['method'],
                'total_amount' => $grandTotal,
                'notes' => $validated['notes'] ?? null,
                'created_by' => $request->user()?->id,
            ]);

            $order->items()->createMany($preparedItems);

            // Auto-link store's supplier contact directory if not already linked
            Supplier::query()->firstOrCreate(
                [
                    'tenant_id' => $tenant->id,
                    'supplier_profile_id' => $supplierProfile->id,
                ],
                [
                    'name' => $supplierProfile->name,
                    'pic_name' => $supplierProfile->pic_name,
                    'whatsapp' => $supplierProfile->whatsapp ?? '',
                    'supplier_type' => $supplierProfile->supplier_type,
                    'address' => $supplierProfile->address,
                    'latitude' => $supplierProfile->latitude,
                    'longitude' => $supplierProfile->longitude,
                ],
            );

            return $order;
        });

        if ($paymentMethod === PurchaseOrder::PAYMENT_METHOD_MIDTRANS) {
            $po->load('items');
            $snap = $midtrans->createPurchaseOrderSnapTransaction($po, $supplierProfile, $tenant);

            if ($snap !== null) {
                $po->update([
                    'midtrans_snap_token' => $snap['token'],
                    'midtrans_redirect_url' => $snap['redirect_url'],
                ]);

                Inertia::flash('toast', [
                    'type' => 'success',
                    'message' => "PO {$po->order_number} dibuat. Mengarahkan ke Midtrans...",
                ]);

                return Inertia::location($snap['redirect_url']);
            }

            Inertia::flash('toast', [
                'type' => 'warning',
                'message' => "PO {$po->order_number} berhasil dibuat, namun gagal terhubung ke Midtrans. Anda dapat mencoba bayar ulang atau hubungi supplier via WhatsApp.",
            ]);

            return back();
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Purchase Order {$po->order_number} berhasil dikirim ke supplier. Silakan konfirmasi pembayaran tunai via WhatsApp.",
        ]);

        return back();
    }

    public function pay(Request $request, PurchaseOrder $purchaseOrder, MidtransService $midtrans): \Symfony\Component\HttpFoundation\Response
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null || $purchaseOrder->tenant_id !== $tenant->id, 403);

        if ($purchaseOrder->payment_status === PurchaseOrder::PAYMENT_PAID) {
            Inertia::flash('toast', ['type' => 'info', 'message' => 'PO ini sudah lunas.']);

            return back();
        }

        $supplierProfile = $purchaseOrder->supplierProfile;
        if ($supplierProfile === null || ! $supplierProfile->hasMidtransConfigured()) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Supplier ini belum mengaktifkan pembayaran Midtrans.']);

            return back();
        }

        if ($purchaseOrder->midtrans_redirect_url) {
            return Inertia::location($purchaseOrder->midtrans_redirect_url);
        }

        $purchaseOrder->load('items');
        $orderId = $purchaseOrder->midtrans_order_id ?: $purchaseOrder->order_number.'-'.now()->timestamp;
        $purchaseOrder->update([
            'payment_method' => PurchaseOrder::PAYMENT_METHOD_MIDTRANS,
            'midtrans_order_id' => $orderId,
        ]);

        $snap = $midtrans->createPurchaseOrderSnapTransaction($purchaseOrder, $supplierProfile, $tenant);
        if ($snap === null) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Gagal terhubung ke Midtrans supplier. Periksa kembali konfigurasi atau gunakan WhatsApp.']);

            return back();
        }

        $purchaseOrder->update([
            'midtrans_snap_token' => $snap['token'],
            'midtrans_redirect_url' => $snap['redirect_url'],
        ]);

        return Inertia::location($snap['redirect_url']);
    }

    public function invoice(Request $request, PurchaseOrder $purchaseOrder): Response
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null || $purchaseOrder->tenant_id !== $tenant->id, 403);

        $purchaseOrder->load(['tenant', 'supplierProfile', 'items']);

        return Inertia::render('orders/invoice', [
            'order' => [
                'id' => $purchaseOrder->id,
                'order_number' => $purchaseOrder->order_number,
                'status' => $purchaseOrder->status,
                'payment_status' => $purchaseOrder->payment_status,
                'payment_method' => $purchaseOrder->payment_method ?: PurchaseOrder::PAYMENT_METHOD_CASH,
                'due_date' => $purchaseOrder->due_date?->toDateString(),
                'paid_at' => $purchaseOrder->paid_at?->toIso8601String(),
                'created_at' => $purchaseOrder->created_at?->toIso8601String(),
                'subtotal_amount' => (float) ($purchaseOrder->subtotal_amount > 0 ? $purchaseOrder->subtotal_amount : $purchaseOrder->total_amount),
                'shipping_distance_km' => $purchaseOrder->shipping_distance_km !== null ? (float) $purchaseOrder->shipping_distance_km : null,
                'shipping_cost' => (float) $purchaseOrder->shipping_cost,
                'shipping_method' => $purchaseOrder->shipping_method,
                'total_amount' => (float) $purchaseOrder->total_amount,
                'notes' => $purchaseOrder->notes,
                'supplier_notes' => $purchaseOrder->supplier_notes,
                'supplier' => [
                    'name' => $purchaseOrder->supplierProfile?->name,
                    'pic_name' => $purchaseOrder->supplierProfile?->pic_name,
                    'whatsapp' => $purchaseOrder->supplierProfile?->whatsapp,
                    'email' => $purchaseOrder->supplierProfile?->email,
                    'address' => $purchaseOrder->supplierProfile?->address,
                    'bank_name' => $purchaseOrder->supplierProfile?->bank_name,
                    'bank_account' => $purchaseOrder->supplierProfile?->bank_account,
                    'bank_holder' => $purchaseOrder->supplierProfile?->bank_holder,
                ],
                'tenant' => [
                    'name' => $purchaseOrder->tenant?->name,
                    'owner_name' => $purchaseOrder->tenant?->owner_name,
                    'phone' => $purchaseOrder->tenant?->phone,
                    'address' => $purchaseOrder->tenant?->address,
                ],
                'items' => $purchaseOrder->items->map(fn ($i): array => [
                    'id' => $i->id,
                    'product_name' => $i->product_name,
                    'unit' => $i->unit,
                    'qty' => (float) $i->qty,
                    'unit_price' => (float) $i->unit_price,
                    'subtotal' => (float) $i->subtotal,
                ])->values()->all(),
            ],
            'backUrl' => '/tenant/orders',
            'pdfUrl' => route('tenant.orders.invoice.pdf', $purchaseOrder),
        ]);
    }

    public function invoicePdf(Request $request, PurchaseOrder $purchaseOrder): \Symfony\Component\HttpFoundation\Response
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null || $purchaseOrder->tenant_id !== $tenant->id, 403);

        return $purchaseOrder->streamInvoicePdf();
    }

    public function receive(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null || $purchaseOrder->tenant_id !== $tenant->id, 403);

        if ($purchaseOrder->status !== PurchaseOrder::STATUS_SHIPPED) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Hanya pesanan berstatus Dikirim yang bisa ditandai diterima.',
            ]);

            return back();
        }

        $validated = $request->validate([
            'items' => ['nullable', 'array'],
            'items.*.item_id' => ['required', 'integer'],
            'items.*.action' => ['required', 'in:link,create,skip'],
            'items.*.product_id' => ['nullable', 'integer', 'exists:products,id'],
            'items.*.qty_in' => ['nullable', 'numeric', 'min:0.01'],
            'items.*.new_product_name' => ['nullable', 'string', 'max:150'],
            'items.*.new_product_unit' => ['nullable', 'string', 'max:40'],
            'items.*.new_product_selling_price' => ['nullable', 'numeric', 'min:0'],
        ]);

        $overrides = collect($validated['items'] ?? [])->keyBy('item_id');

        $addedCount = 0;
        $createdCount = 0;

        DB::transaction(function () use ($request, $tenant, $purchaseOrder, $overrides, &$addedCount, &$createdCount): void {
            $purchaseOrder->load('items');

            foreach ($purchaseOrder->items as $item) {
                $override = $overrides->get($item->id);
                $defaultQtyIn = (float) $item->qty * max(1, (int) ($item->unit_qty ?: 1));

                if ($override !== null) {
                    $action = (string) $override['action'];
                    $qtyIn = isset($override['qty_in']) && (float) $override['qty_in'] > 0
                        ? (float) $override['qty_in']
                        : $defaultQtyIn;
                } else {
                    $action = $item->product_id !== null ? 'link' : 'skip';
                    $qtyIn = $defaultQtyIn;
                }

                if ($action === 'skip') {
                    continue;
                }

                $unitCost = $qtyIn > 0 ? round((float) $item->subtotal / $qtyIn, 2) : (float) $item->unit_price;

                if ($action === 'create') {
                    $newName = trim((string) ($override['new_product_name'] ?? '')) ?: $item->product_name;
                    $newUnit = trim((string) ($override['new_product_unit'] ?? '')) ?: 'pcs';
                    $sellingPrice = isset($override['new_product_selling_price'])
                        ? (float) $override['new_product_selling_price']
                        : round($unitCost * 1.2);

                    $product = Product::query()->create([
                        'tenant_id' => $tenant->id,
                        'type' => Product::TYPE_PRODUCT,
                        'name' => $newName,
                        'unit' => $newUnit,
                        'cost_price' => $unitCost,
                        'selling_price' => $sellingPrice,
                        'stock' => $qtyIn,
                        'min_stock' => 5,
                        'is_active' => true,
                    ]);

                    $item->update(['product_id' => $product->id]);

                    StockMovement::query()->create([
                        'tenant_id' => $tenant->id,
                        'product_id' => $product->id,
                        'type' => StockMovement::TYPE_STOCK_IN,
                        'qty_change' => $qtyIn,
                        'stock_before' => 0,
                        'stock_after' => $qtyIn,
                        'unit_cost' => $unitCost,
                        'total_cost' => (float) $item->subtotal,
                        'reference_type' => 'purchase_order',
                        'reference_id' => $purchaseOrder->id,
                        'notes' => "Produk baru dari PO {$purchaseOrder->order_number}",
                        'created_by' => $request->user()?->id,
                    ]);

                    $createdCount++;
                    $addedCount++;

                    continue;
                }

                $targetProductId = $override['product_id'] ?? $item->product_id;
                if ($targetProductId === null) {
                    continue;
                }

                $product = Product::query()
                    ->where('tenant_id', $tenant->id)
                    ->where('id', $targetProductId)
                    ->lockForUpdate()
                    ->first();

                if ($product === null || ! $product->isProduct()) {
                    continue;
                }

                if ($item->product_id !== $product->id) {
                    $item->update(['product_id' => $product->id]);
                }

                $stockBefore = (float) $product->stock;
                $stockAfter = $stockBefore + $qtyIn;

                $product->update([
                    'stock' => $stockAfter,
                    'cost_price' => $unitCost,
                ]);

                StockMovement::query()->create([
                    'tenant_id' => $tenant->id,
                    'product_id' => $product->id,
                    'type' => StockMovement::TYPE_STOCK_IN,
                    'qty_change' => $qtyIn,
                    'stock_before' => $stockBefore,
                    'stock_after' => $stockAfter,
                    'unit_cost' => $unitCost,
                    'total_cost' => (float) $item->subtotal,
                    'reference_type' => 'purchase_order',
                    'reference_id' => $purchaseOrder->id,
                    'notes' => "Terima barang {$purchaseOrder->order_number} ({$item->qty} {$item->unit} → {$qtyIn} {$product->unit})",
                    'created_by' => $request->user()?->id,
                ]);

                $addedCount++;
            }

            $purchaseOrder->update([
                'status' => PurchaseOrder::STATUS_RECEIVED,
                'received_at' => now(),
            ]);

            // Auto-record PO total as a locked system expense category entry for cash-flow tracking
            $poCategory = ExpenseCategory::purchaseOrderCategoryFor($tenant->id);
            $expenseTitle = "PO {$purchaseOrder->order_number} · ".($purchaseOrder->supplierProfile?->name ?? 'Supplier');
            $alreadyRecorded = Expense::query()
                ->where('tenant_id', $tenant->id)
                ->where('expense_category_id', $poCategory->id)
                ->where('title', 'like', "PO {$purchaseOrder->order_number}%")
                ->exists();

            if (! $alreadyRecorded && (float) $purchaseOrder->total_amount > 0) {
                $shippingNote = (float) $purchaseOrder->shipping_cost > 0
                    ? ' (termasuk ongkir Rp '.number_format((float) $purchaseOrder->shipping_cost, 0, ',', '.').')'
                    : '';

                Expense::query()->create([
                    'tenant_id' => $tenant->id,
                    'expense_category_id' => $poCategory->id,
                    'category' => $poCategory->name,
                    'title' => $expenseTitle,
                    'amount' => (float) $purchaseOrder->total_amount,
                    'expense_date' => now()->toDateString(),
                    'notes' => "Otomatis dari penerimaan barang {$purchaseOrder->order_number}{$shippingNote}",
                    'created_by' => $request->user()?->id,
                ]);
            }
        });

        $msg = "Pesanan {$purchaseOrder->order_number} diterima.";
        if ($addedCount > 0) {
            $msg .= " {$addedCount} item masuk ke stok toko";
            if ($createdCount > 0) {
                $msg .= " ({$createdCount} produk baru dibuat)";
            }
            $msg .= '.';
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $msg,
        ]);

        return back();
    }

    public function cancel(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null || $purchaseOrder->tenant_id !== $tenant->id, 403);

        if ($purchaseOrder->status !== PurchaseOrder::STATUS_PENDING) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Hanya pesanan berstatus Menunggu yang dapat dibatalkan.',
            ]);

            return back();
        }

        $purchaseOrder->update(['status' => PurchaseOrder::STATUS_CANCELLED]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Pesanan {$purchaseOrder->order_number} dibatalkan.",
        ]);

        return back();
    }
}
