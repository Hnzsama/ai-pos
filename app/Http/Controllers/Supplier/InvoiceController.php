<?php

namespace App\Http\Controllers\Supplier;

use App\Http\Controllers\Controller;
use App\Models\PurchaseOrder;
use App\Support\DatePeriodResolver;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InvoiceController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $dateRange = DatePeriodResolver::resolve($request, 'year');
        $paymentFilter = (string) $request->query('payment_status', 'all');
        if (! in_array($paymentFilter, ['all', PurchaseOrder::PAYMENT_UNPAID, PurchaseOrder::PAYMENT_PAID, 'overdue'], true)) {
            $paymentFilter = 'all';
        }
        $tenantId = $request->integer('tenant_id') ?: null;

        $baseQuery = $profile->purchaseOrders()
            ->where('status', '!=', PurchaseOrder::STATUS_CANCELLED)
            ->when($dateRange['from'] !== null && $dateRange['to'] !== null, function ($q) use ($dateRange): void {
                $q->whereBetween('created_at', [$dateRange['from'], $dateRange['to']]);
            })
            ->when($tenantId !== null, fn ($q) => $q->where('tenant_id', $tenantId));

        $periodOrders = $baseQuery->with('tenant')->latest('id')->get();

        $summary = [
            'unpaid_count' => $periodOrders->where('payment_status', PurchaseOrder::PAYMENT_UNPAID)->count(),
            'unpaid_amount' => (float) $periodOrders->where('payment_status', PurchaseOrder::PAYMENT_UNPAID)->sum('total_amount'),
            'paid_count' => $periodOrders->where('payment_status', PurchaseOrder::PAYMENT_PAID)->count(),
            'paid_amount' => (float) $periodOrders->where('payment_status', PurchaseOrder::PAYMENT_PAID)->sum('total_amount'),
            'overdue_count' => $periodOrders
                ->where('payment_status', PurchaseOrder::PAYMENT_UNPAID)
                ->filter(fn (PurchaseOrder $o): bool => $o->due_date !== null && $o->due_date->isPast())
                ->count(),
            'overdue_amount' => (float) $periodOrders
                ->where('payment_status', PurchaseOrder::PAYMENT_UNPAID)
                ->filter(fn (PurchaseOrder $o): bool => $o->due_date !== null && $o->due_date->isPast())
                ->sum('total_amount'),
        ];

        $invoices = $periodOrders
            ->when($paymentFilter === 'overdue', fn ($col) => $col
                ->where('payment_status', PurchaseOrder::PAYMENT_UNPAID)
                ->filter(fn (PurchaseOrder $o): bool => $o->due_date !== null && $o->due_date->isPast()))
            ->when(in_array($paymentFilter, [PurchaseOrder::PAYMENT_UNPAID, PurchaseOrder::PAYMENT_PAID], true), fn ($col) => $col->where('payment_status', $paymentFilter))
            ->map(fn (PurchaseOrder $o): array => [
                'id' => $o->id,
                'order_number' => $o->order_number,
                'tenant_id' => $o->tenant_id,
                'tenant_name' => $o->tenant?->name ?? 'Toko',
                'tenant_phone' => $o->tenant?->phone,
                'status' => $o->status,
                'payment_status' => $o->payment_status,
                'payment_method' => $o->payment_method ?: PurchaseOrder::PAYMENT_METHOD_CASH,
                'subtotal_amount' => (float) ($o->subtotal_amount > 0 ? $o->subtotal_amount : $o->total_amount),
                'shipping_cost' => (float) $o->shipping_cost,
                'total_amount' => (float) $o->total_amount,
                'due_date' => $o->due_date?->toDateString(),
                'is_overdue' => $o->payment_status === PurchaseOrder::PAYMENT_UNPAID && $o->due_date !== null && $o->due_date->isPast(),
                'paid_at' => $o->paid_at?->toIso8601String(),
                'created_at' => $o->created_at?->toIso8601String(),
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

        return Inertia::render('supplier/invoices/index', [
            'invoices' => $invoices,
            'summary' => $summary,
            'stores' => $stores,
            'filters' => [
                'period' => $dateRange['period'],
                'from' => $dateRange['from_date'],
                'to' => $dateRange['to_date'],
                'payment_status' => $paymentFilter,
                'tenant_id' => $tenantId !== null ? (string) $tenantId : '',
            ],
        ]);
    }
}
