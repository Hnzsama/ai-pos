<?php

namespace App\Http\Controllers\Supplier;

use App\Http\Controllers\Controller;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Models\SupplierProduct;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $allOrders = $profile->purchaseOrders()
            ->with('tenant')
            ->latest('id')
            ->get();

        $activeOrders = $allOrders->where('status', '!=', PurchaseOrder::STATUS_CANCELLED);
        $connectedStoresCount = $profile->linkedSuppliers()->pluck('tenant_id')
            ->merge($allOrders->pluck('tenant_id'))
            ->unique()
            ->count();

        $catalogProducts = $profile->products()->get();
        $lowStockCatalog = $catalogProducts
            ->where('is_active', true)
            ->where('stock', '<=', 5)
            ->sortBy('stock')
            ->take(5)
            ->values()
            ->map(fn (SupplierProduct $p): array => [
                'id' => $p->id,
                'name' => $p->name,
                'unit' => $p->unit,
                'stock' => (int) $p->stock,
                'price' => (float) $p->price,
            ]);

        $pendingOrders = $allOrders->where('status', PurchaseOrder::STATUS_PENDING)->count();
        $confirmedOrders = $allOrders->where('status', PurchaseOrder::STATUS_CONFIRMED)->count();
        $shippedOrders = $allOrders->where('status', PurchaseOrder::STATUS_SHIPPED)->count();
        $receivedOrders = $allOrders->where('status', PurchaseOrder::STATUS_RECEIVED)->count();

        $totalRevenue = (float) $activeOrders->sum('total_amount');
        $paidRevenue = (float) $activeOrders->where('payment_status', PurchaseOrder::PAYMENT_PAID)->sum('total_amount');
        $unpaidRevenue = (float) $activeOrders->where('payment_status', PurchaseOrder::PAYMENT_UNPAID)->sum('total_amount');
        $overdueCount = $activeOrders
            ->where('payment_status', PurchaseOrder::PAYMENT_UNPAID)
            ->filter(fn (PurchaseOrder $o): bool => $o->due_date !== null && $o->due_date->isPast())
            ->count();

        // 14-day trend chart
        $trendChart = [];
        for ($i = 13; $i >= 0; $i--) {
            $day = now()->subDays($i);
            $dayOrders = $activeOrders->filter(
                fn (PurchaseOrder $o): bool => $o->created_at !== null && $o->created_at->isSameDay($day),
            );
            $trendChart[] = [
                'label' => $day->format('d/m'),
                'omzet' => (float) $dayOrders->sum('total_amount'),
                'lunas' => (float) $dayOrders->where('payment_status', PurchaseOrder::PAYMENT_PAID)->sum('total_amount'),
            ];
        }

        $statusChart = collect([
            ['status' => 'Menunggu', 'count' => $pendingOrders],
            ['status' => 'Diproses', 'count' => $confirmedOrders],
            ['status' => 'Dikirim', 'count' => $shippedOrders],
            ['status' => 'Selesai', 'count' => $receivedOrders],
        ])->filter(fn (array $row): bool => $row['count'] > 0)->values();

        $topProducts = PurchaseOrderItem::query()
            ->whereHas('purchaseOrder', function ($q) use ($profile): void {
                $q->where('supplier_profile_id', $profile->id)
                    ->where('status', '!=', PurchaseOrder::STATUS_CANCELLED);
            })
            ->selectRaw('product_name, unit, SUM(qty) as total_qty, SUM(subtotal) as total_sales')
            ->groupBy('product_name', 'unit')
            ->orderByDesc('total_sales')
            ->limit(5)
            ->get()
            ->map(fn ($row): array => [
                'name' => $row->product_name,
                'unit' => $row->unit,
                'qty' => (float) $row->total_qty,
                'sales' => (float) $row->total_sales,
            ]);

        $recentOrders = $allOrders
            ->take(5)
            ->values()
            ->map(fn (PurchaseOrder $order): array => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'tenant_name' => $order->tenant?->name ?? 'Toko',
                'total_amount' => (float) $order->total_amount,
                'status' => $order->status,
                'payment_status' => $order->payment_status,
                'created_at' => $order->created_at?->toIso8601String(),
            ]);

        return Inertia::render('supplier/dashboard', [
            'summary' => [
                'totalOrders' => $activeOrders->count(),
                'pendingOrders' => $pendingOrders,
                'processingOrders' => $confirmedOrders + $shippedOrders,
                'catalogProducts' => $catalogProducts->count(),
                'lowStockCount' => $lowStockCatalog->count(),
                'connectedStores' => $connectedStoresCount,
                'totalRevenue' => $totalRevenue,
                'paidRevenue' => $paidRevenue,
                'unpaidRevenue' => $unpaidRevenue,
                'overdueCount' => $overdueCount,
            ],
            'trendChart' => $trendChart,
            'statusChart' => $statusChart,
            'topProducts' => $topProducts,
            'lowStockCatalog' => $lowStockCatalog,
            'recentOrders' => $recentOrders,
        ]);
    }
}
