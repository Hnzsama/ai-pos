<?php

namespace App\Http\Controllers\Supplier;

use App\Http\Controllers\Controller;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderItem;
use App\Support\DatePeriodResolver;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $dateRange = DatePeriodResolver::resolve($request, 'year');
        $tenantId = $request->integer('tenant_id') ?: null;
        $paymentFilter = (string) $request->query('payment_status', 'all');
        if (! in_array($paymentFilter, ['all', PurchaseOrder::PAYMENT_UNPAID, PurchaseOrder::PAYMENT_PAID], true)) {
            $paymentFilter = 'all';
        }

        $orders = $this->filteredOrdersQuery($profile->id, $dateRange, $tenantId, $paymentFilter)
            ->with('tenant')
            ->latest('id')
            ->get();

        $cancelledCount = $profile->purchaseOrders()
            ->where('status', PurchaseOrder::STATUS_CANCELLED)
            ->when($dateRange['from'] !== null && $dateRange['to'] !== null, function ($q) use ($dateRange): void {
                $q->whereBetween('created_at', [$dateRange['from'], $dateRange['to']]);
            })
            ->when($tenantId !== null, fn ($q) => $q->where('tenant_id', $tenantId))
            ->count();

        $orderIds = $orders->pluck('id');

        $totalRevenue = (float) $orders->sum('total_amount');
        $shippingRevenue = (float) $orders->sum('shipping_cost');
        $subtotalRevenue = (float) $orders->sum(
            fn (PurchaseOrder $o): float => (float) ($o->subtotal_amount > 0 ? $o->subtotal_amount : $o->total_amount - $o->shipping_cost),
        );
        $paidRevenue = (float) $orders->where('payment_status', PurchaseOrder::PAYMENT_PAID)->sum('total_amount');
        $unpaidOrders = $orders->where('payment_status', PurchaseOrder::PAYMENT_UNPAID);
        $overdueOrders = $unpaidOrders->filter(
            fn (PurchaseOrder $o): bool => $o->due_date !== null && $o->due_date->isPast(),
        );
        $unpaidRevenue = (float) $unpaidOrders->sum('total_amount');
        $overdueAmount = (float) $overdueOrders->sum('total_amount');
        $unpaidNotOverdue = max(0.0, $unpaidRevenue - $overdueAmount);
        $avgOrderValue = $orders->count() > 0 ? round($totalRevenue / $orders->count()) : 0.0;

        $trend = $orders
            ->groupBy(fn (PurchaseOrder $o): string => $o->created_at?->format('Y-m-d') ?? now()->toDateString())
            ->sortKeys()
            ->map(fn ($group, string $date): array => [
                'date' => $date,
                'label' => Carbon::parse($date)->translatedFormat('d M'),
                'revenue' => (float) $group->sum('total_amount'),
                'shipping' => (float) $group->sum('shipping_cost'),
                'orders' => $group->count(),
            ])
            ->values();

        $paymentBreakdown = [
            ['name' => 'Lunas', 'value' => $paidRevenue, 'key' => 'paid'],
            ['name' => 'Belum Lunas', 'value' => $unpaidNotOverdue, 'key' => 'unpaid'],
            ['name' => 'Jatuh Tempo', 'value' => $overdueAmount, 'key' => 'overdue'],
        ];

        $topProductsRaw = $orderIds->isEmpty()
            ? collect()
            : PurchaseOrderItem::query()
                ->whereIn('purchase_order_id', $orderIds)
                ->selectRaw('product_name, unit, SUM(qty) as total_qty, SUM(subtotal) as total_sales')
                ->groupBy('product_name', 'unit')
                ->orderByDesc('total_sales')
                ->limit(20)
                ->get();

        $productSalesSum = (float) $topProductsRaw->sum('total_sales');
        $topProducts = $topProductsRaw->map(fn ($row): array => [
            'product_name' => $row->product_name,
            'unit' => $row->unit,
            'total_qty' => (float) $row->total_qty,
            'total_sales' => (float) $row->total_sales,
            'share_percent' => $productSalesSum > 0 ? round(((float) $row->total_sales / $productSalesSum) * 100, 1) : 0.0,
        ])->values();

        $topStores = $orders
            ->groupBy('tenant_id')
            ->map(function ($group): array {
                $first = $group->first();

                return [
                    'tenant_id' => $first?->tenant_id,
                    'tenant_name' => $first?->tenant?->name ?? 'Toko',
                    'orders_count' => $group->count(),
                    'shipping_total' => (float) $group->sum('shipping_cost'),
                    'paid_amount' => (float) $group->where('payment_status', PurchaseOrder::PAYMENT_PAID)->sum('total_amount'),
                    'unpaid_amount' => (float) $group->where('payment_status', PurchaseOrder::PAYMENT_UNPAID)->sum('total_amount'),
                    'total_amount' => (float) $group->sum('total_amount'),
                ];
            })
            ->sortByDesc('total_amount')
            ->values();

        $orderDetails = $orders->map(fn (PurchaseOrder $o): array => [
            'id' => $o->id,
            'order_number' => $o->order_number,
            'created_at' => $o->created_at?->toIso8601String(),
            'tenant_name' => $o->tenant?->name ?? 'Toko',
            'status' => $o->status,
            'payment_status' => $o->payment_status,
            'payment_method' => $o->payment_method ?: PurchaseOrder::PAYMENT_METHOD_CASH,
            'subtotal_amount' => (float) ($o->subtotal_amount > 0 ? $o->subtotal_amount : $o->total_amount - $o->shipping_cost),
            'shipping_cost' => (float) $o->shipping_cost,
            'total_amount' => (float) $o->total_amount,
        ])->values();

        $stores = $profile->purchaseOrders()
            ->with('tenant:id,name')
            ->get()
            ->pluck('tenant')
            ->filter()
            ->unique('id')
            ->sortBy('name')
            ->map(fn ($t): array => ['id' => $t->id, 'name' => $t->name])
            ->values();

        return Inertia::render('supplier/reports/index', [
            'summary' => [
                'totalOrders' => $orders->count(),
                'completedOrders' => $orders->where('status', PurchaseOrder::STATUS_RECEIVED)->count(),
                'cancelledOrders' => $cancelledCount,
                'subtotalRevenue' => $subtotalRevenue,
                'shippingRevenue' => $shippingRevenue,
                'totalRevenue' => $totalRevenue,
                'paidRevenue' => $paidRevenue,
                'unpaidRevenue' => $unpaidRevenue,
                'overdueAmount' => $overdueAmount,
                'overdueCount' => $overdueOrders->count(),
                'avgOrderValue' => $avgOrderValue,
            ],
            'trend' => $trend,
            'paymentBreakdown' => $paymentBreakdown,
            'topProducts' => $topProducts,
            'topStores' => $topStores,
            'orderDetails' => $orderDetails,
            'stores' => $stores,
            'filters' => [
                'period' => $dateRange['period'],
                'from' => $dateRange['from_date'],
                'to' => $dateRange['to_date'],
                'tenant_id' => $tenantId !== null ? (string) $tenantId : '',
                'payment_status' => $paymentFilter,
            ],
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $format = strtolower((string) $request->query('format', 'csv'));
        if (! in_array($format, ['csv', 'excel'], true)) {
            $format = 'csv';
        }

        $dateRange = DatePeriodResolver::resolve($request, 'year');
        $tenantId = $request->integer('tenant_id') ?: null;
        $paymentFilter = (string) $request->query('payment_status', 'all');
        if (! in_array($paymentFilter, ['all', PurchaseOrder::PAYMENT_UNPAID, PurchaseOrder::PAYMENT_PAID], true)) {
            $paymentFilter = 'all';
        }

        $orders = $this->filteredOrdersQuery($profile->id, $dateRange, $tenantId, $paymentFilter)
            ->with('tenant')
            ->latest('id')
            ->get();

        $dateSuffix = now()->format('Ymd-His');

        if ($format === 'excel') {
            $filename = "laporan-supplier-{$dateSuffix}.xls";

            return response()->streamDownload(function () use ($profile, $orders, $dateRange): void {
                $totalSubtotal = $orders->sum(fn (PurchaseOrder $o): float => (float) ($o->subtotal_amount > 0 ? $o->subtotal_amount : $o->total_amount - $o->shipping_cost));
                $totalShipping = $orders->sum('shipping_cost');
                $totalGrand = $orders->sum('total_amount');

                echo '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"></head><body>';
                echo '<h2>Laporan Penjualan Supplier — '.e($profile->name).'</h2>';
                echo '<p>Periode: '.e($dateRange['period']).($dateRange['from_date'] ? " ({$dateRange['from_date']} s/d {$dateRange['to_date']})" : '').'</p>';
                echo '<table border="1" cellspacing="0" cellpadding="5">';
                echo '<thead><tr style="background:#f4f4f5;font-weight:bold;">';
                echo '<th>No. PO</th><th>Tanggal</th><th>Toko</th><th>Status PO</th><th>Status Bayar</th><th>Metode</th><th>Jatuh Tempo</th><th>Subtotal</th><th>Ongkir</th><th>Total</th>';
                echo '</tr></thead><tbody>';

                foreach ($orders as $o) {
                    $sub = (float) ($o->subtotal_amount > 0 ? $o->subtotal_amount : $o->total_amount - $o->shipping_cost);
                    echo '<tr>';
                    echo '<td>'.e($o->order_number).'</td>';
                    echo '<td>'.e($o->created_at?->format('Y-m-d H:i') ?? '-').'</td>';
                    echo '<td>'.e($o->tenant?->name ?? 'Toko').'</td>';
                    echo '<td>'.e($o->status).'</td>';
                    echo '<td>'.e($o->payment_status).'</td>';
                    echo '<td>'.e($o->payment_method ?: 'cash').'</td>';
                    echo '<td>'.e($o->due_date?->toDateString() ?? '-').'</td>';
                    echo '<td>'.$sub.'</td>';
                    echo '<td>'.(float) $o->shipping_cost.'</td>';
                    echo '<td>'.(float) $o->total_amount.'</td>';
                    echo '</tr>';
                }

                echo '<tr style="font-weight:bold;background:#fef3c7;">';
                echo '<td colspan="7">TOTAL ('.$orders->count().' PO)</td>';
                echo '<td>'.$totalSubtotal.'</td>';
                echo '<td>'.$totalShipping.'</td>';
                echo '<td>'.$totalGrand.'</td>';
                echo '</tr>';
                echo '</tbody></table></body></html>';
            }, $filename, [
                'Content-Type' => 'application/vnd.ms-excel; charset=UTF-8',
            ]);
        }

        $filename = "laporan-supplier-{$dateSuffix}.csv";

        return response()->streamDownload(function () use ($orders): void {
            $handle = fopen('php://output', 'w');
            if ($handle === false) {
                return;
            }

            // UTF-8 BOM for proper Excel compatibility
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'No. PO',
                'Tanggal',
                'Toko',
                'Status PO',
                'Status Bayar',
                'Metode Bayar',
                'Jatuh Tempo',
                'Jarak (km)',
                'Subtotal',
                'Ongkir',
                'Grand Total',
            ]);

            foreach ($orders as $o) {
                $sub = (float) ($o->subtotal_amount > 0 ? $o->subtotal_amount : $o->total_amount - $o->shipping_cost);
                fputcsv($handle, [
                    $o->order_number,
                    $o->created_at?->format('Y-m-d H:i') ?? '-',
                    $o->tenant?->name ?? 'Toko',
                    $o->status,
                    $o->payment_status,
                    $o->payment_method ?: 'cash',
                    $o->due_date?->toDateString() ?? '-',
                    $o->shipping_distance_km ?? '',
                    $sub,
                    (float) $o->shipping_cost,
                    (float) $o->total_amount,
                ]);
            }

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @param  array{period: string, from: Carbon|null, to: Carbon|null, from_date: string, to_date: string}  $dateRange
     * @return Builder<PurchaseOrder>
     */
    private function filteredOrdersQuery(
        int $supplierProfileId,
        array $dateRange,
        ?int $tenantId,
        string $paymentFilter,
    ): Builder {
        return PurchaseOrder::query()
            ->where('supplier_profile_id', $supplierProfileId)
            ->where('status', '!=', PurchaseOrder::STATUS_CANCELLED)
            ->when($dateRange['from'] !== null && $dateRange['to'] !== null, function ($q) use ($dateRange): void {
                $q->whereBetween('created_at', [$dateRange['from'], $dateRange['to']]);
            })
            ->when($tenantId !== null, fn ($q) => $q->where('tenant_id', $tenantId))
            ->when($paymentFilter !== 'all', fn ($q) => $q->where('payment_status', $paymentFilter));
    }
}
