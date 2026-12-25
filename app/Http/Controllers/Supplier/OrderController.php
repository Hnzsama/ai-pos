<?php

namespace App\Http\Controllers\Supplier;

use App\Http\Controllers\Controller;
use App\Models\PurchaseOrder;
use App\Support\DatePeriodResolver;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $dateRange = DatePeriodResolver::resolve($request, 'year');
        $statusFilter = (string) $request->query('status', 'all');
        $allowedStatuses = [
            'all',
            PurchaseOrder::STATUS_PENDING,
            PurchaseOrder::STATUS_CONFIRMED,
            PurchaseOrder::STATUS_SHIPPED,
            PurchaseOrder::STATUS_RECEIVED,
            PurchaseOrder::STATUS_CANCELLED,
        ];
        if (! in_array($statusFilter, $allowedStatuses, true)) {
            $statusFilter = 'all';
        }
        $paymentFilter = (string) $request->query('payment_status', 'all');
        if (! in_array($paymentFilter, ['all', PurchaseOrder::PAYMENT_UNPAID, PurchaseOrder::PAYMENT_PAID], true)) {
            $paymentFilter = 'all';
        }
        $tenantId = $request->integer('tenant_id') ?: null;

        $allOrders = $profile->purchaseOrders()
            ->when($dateRange['from'] !== null && $dateRange['to'] !== null, function ($q) use ($dateRange): void {
                $q->whereBetween('created_at', [$dateRange['from'], $dateRange['to']]);
            })
            ->when($tenantId !== null, fn ($q) => $q->where('tenant_id', $tenantId))
            ->when($paymentFilter !== 'all', fn ($q) => $q->where('payment_status', $paymentFilter))
            ->with(['tenant', 'items'])
            ->latest('id')
            ->get();

        $summary = [
            'pending_count' => $allOrders->where('status', PurchaseOrder::STATUS_PENDING)->count(),
            'confirmed_count' => $allOrders->where('status', PurchaseOrder::STATUS_CONFIRMED)->count(),
            'shipped_count' => $allOrders->where('status', PurchaseOrder::STATUS_SHIPPED)->count(),
            'received_amount' => (float) $allOrders->where('status', PurchaseOrder::STATUS_RECEIVED)->sum('total_amount'),
        ];

        $orders = $allOrders
            ->when($statusFilter !== 'all', fn ($col) => $col->where('status', $statusFilter))
            ->map(fn (PurchaseOrder $order): array => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'tenant_name' => $order->tenant?->name ?? 'Toko',
                'tenant_phone' => $order->tenant?->phone,
                'tenant_address' => $order->tenant?->address,
                'distance_km' => $profile->distanceKmFrom($order->tenant?->latitude, $order->tenant?->longitude),
                'status' => $order->status,
                'payment_status' => $order->payment_status,
                'payment_method' => $order->payment_method ?: PurchaseOrder::PAYMENT_METHOD_CASH,
                'midtrans_redirect_url' => $order->midtrans_redirect_url,
                'due_date' => $order->due_date?->toDateString(),
                'paid_at' => $order->paid_at?->toIso8601String(),
                'subtotal_amount' => (float) ($order->subtotal_amount > 0 ? $order->subtotal_amount : $order->total_amount),
                'shipping_distance_km' => $order->shipping_distance_km !== null ? (float) $order->shipping_distance_km : null,
                'shipping_cost' => (float) $order->shipping_cost,
                'shipping_method' => $order->shipping_method,
                'total_amount' => (float) $order->total_amount,
                'notes' => $order->notes,
                'supplier_notes' => $order->supplier_notes,
                'created_at' => $order->created_at?->toIso8601String(),
                'items' => $order->items->map(fn ($item): array => [
                    'id' => $item->id,
                    'product_name' => $item->product_name,
                    'unit' => $item->unit,
                    'qty' => (float) $item->qty,
                    'unit_price' => (float) $item->unit_price,
                    'subtotal' => (float) $item->subtotal,
                ])->values()->all(),
            ])
            ->values();

        $stores = $profile->purchaseOrders()
            ->with('tenant:id,name')
            ->get()
            ->pluck('tenant')
            ->filter()
            ->unique('id')
            ->sortBy('name')
            ->map(fn ($t): array => ['id' => $t->id, 'name' => $t->name])
            ->values();

        return Inertia::render('supplier/orders/index', [
            'orders' => $orders,
            'summary' => $summary,
            'stores' => $stores,
            'filters' => [
                'period' => $dateRange['period'],
                'from' => $dateRange['from_date'],
                'to' => $dateRange['to_date'],
                'status' => $statusFilter,
                'payment_status' => $paymentFilter,
                'tenant_id' => $tenantId !== null ? (string) $tenantId : '',
            ],
        ]);
    }

    public function invoice(Request $request, PurchaseOrder $purchaseOrder): Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $purchaseOrder->supplier_profile_id !== $profile->id, 403);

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
            'backUrl' => '/supplier/invoices',
            'pdfUrl' => route('supplier.orders.invoice.pdf', $purchaseOrder),
        ]);
    }

    public function invoicePdf(Request $request, PurchaseOrder $purchaseOrder): \Symfony\Component\HttpFoundation\Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $purchaseOrder->supplier_profile_id !== $profile->id, 403);

        return $purchaseOrder->streamInvoicePdf();
    }

    public function updateStatus(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $purchaseOrder->supplier_profile_id !== $profile->id, 403);

        $validated = $request->validate([
            'status' => ['required', Rule::in([
                PurchaseOrder::STATUS_CONFIRMED,
                PurchaseOrder::STATUS_SHIPPED,
                PurchaseOrder::STATUS_CANCELLED,
            ])],
            'supplier_notes' => ['nullable', 'string', 'max:500'],
        ]);

        if (in_array($purchaseOrder->status, [PurchaseOrder::STATUS_RECEIVED, PurchaseOrder::STATUS_CANCELLED], true)) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Pesanan ini sudah selesai atau dibatalkan.',
            ]);

            return back();
        }

        DB::transaction(function () use ($purchaseOrder, $validated): void {
            $updates = [
                'status' => $validated['status'],
                'supplier_notes' => $validated['supplier_notes'] ?? $purchaseOrder->supplier_notes,
            ];

            if ($validated['status'] === PurchaseOrder::STATUS_CONFIRMED) {
                $updates['confirmed_at'] = now();
            } elseif ($validated['status'] === PurchaseOrder::STATUS_SHIPPED) {
                $updates['shipped_at'] = now();
            }

            $purchaseOrder->update($updates);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Status pesanan {$purchaseOrder->order_number} berhasil diperbarui.",
        ]);

        return back();
    }

    public function markPaid(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $purchaseOrder->supplier_profile_id !== $profile->id, 403);

        $purchaseOrder->update([
            'payment_status' => PurchaseOrder::PAYMENT_PAID,
            'paid_at' => now(),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Pembayaran {$purchaseOrder->order_number} ditandai lunas.",
        ]);

        return back();
    }
}
