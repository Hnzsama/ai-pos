<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\StockOpname;
use App\Models\Transaction;
use App\Models\TransactionItem;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        [$from, $to, $period] = $this->resolvePeriod($request);
        $includePurchases = $request->boolean('include_purchases', false);
        $movementType = $request->string('movement_type')->trim()->value();
        $movementProductId = $request->integer('movement_product_id');

        $transactions = Transaction::query()
            ->where('status', Transaction::STATUS_COMPLETED)
            ->whereBetween('created_at', [$from->copy()->startOfDay(), $to->copy()->endOfDay()])
            ->get();

        $totalRevenue = (float) $transactions->sum('total_amount');
        $totalDiscount = (float) $transactions->sum('discount_amount');
        $totalTax = (float) $transactions->sum('tax_amount');
        $totalCost = (float) $transactions->sum('total_cost');
        $grossProfit = $totalRevenue - $totalTax - $totalCost;

        $expenses = Expense::query()
            ->with('expenseCategory')
            ->whereBetween('expense_date', [$from->toDateString(), $to->toDateString()])
            ->get();

        $isPoExpense = fn (Expense $e): bool => $e->expenseCategory?->system_key === ExpenseCategory::SYSTEM_PURCHASE_ORDER
            || $e->category === ExpenseCategory::SYSTEM_PURCHASE_ORDER_NAME;

        $operationalExpenseRows = $expenses->reject($isPoExpense);
        $poExpenseRows = $expenses->filter($isPoExpense);

        $operationalExpenses = (float) $operationalExpenseRows->sum('amount');
        $poExpenses = (float) $poExpenseRows->sum('amount');
        $totalExpenses = $operationalExpenses + $poExpenses;

        $totalStockPurchases = (float) StockMovement::query()
            ->where('type', StockMovement::TYPE_STOCK_IN)
            ->whereBetween('created_at', [$from->copy()->startOfDay(), $to->copy()->endOfDay()])
            ->sum('total_cost');

        $netProfit = $grossProfit - $operationalExpenses - ($includePurchases ? $totalStockPurchases : 0.0);
        $netCashFlow = $totalRevenue - $operationalExpenses - $poExpenses;
        $avgOrderValue = $transactions->count() > 0 ? $totalRevenue / $transactions->count() : 0.0;

        $expenseBreakdown = $expenses
            ->groupBy(fn (Expense $e): string => $e->expenseCategory?->name ?? $e->category ?: 'Lainnya')
            ->map(function ($group, $catName) use ($totalExpenses, $isPoExpense): array {
                $catTotal = (float) $group->sum('amount');

                return [
                    'category' => (string) $catName,
                    'is_system' => $group->contains($isPoExpense),
                    'count' => $group->count(),
                    'total' => round($catTotal, 2),
                    'percent' => $totalExpenses > 0 ? round(($catTotal / $totalExpenses) * 100, 1) : 0.0,
                ];
            })
            ->sortByDesc('total')
            ->values();

        $marginRows = TransactionItem::query()
            ->whereHas('transaction', function ($q) use ($from, $to): void {
                $q->where('status', Transaction::STATUS_COMPLETED)
                    ->whereBetween('created_at', [$from->copy()->startOfDay(), $to->copy()->endOfDay()]);
            })
            ->selectRaw('product_id, product_name, product_type, unit, SUM(qty) as qty_sold, AVG(unit_cost) as avg_cost, AVG(unit_price) as avg_price, SUM(subtotal) as total_revenue, SUM(total_cost) as total_cost, SUM(margin_amount) as total_margin')
            ->groupBy('product_id', 'product_name', 'product_type', 'unit')
            ->orderByDesc('total_margin')
            ->get()
            ->map(fn ($row): array => [
                'product_id' => $row->product_id,
                'product_name' => $row->product_name,
                'product_type' => $row->product_type,
                'unit' => $row->unit,
                'qty_sold' => round((float) $row->qty_sold, 2),
                'avg_cost' => round((float) $row->avg_cost, 2),
                'avg_price' => round((float) $row->avg_price, 2),
                'total_revenue' => round((float) $row->total_revenue, 2),
                'total_cost' => round((float) $row->total_cost, 2),
                'total_margin' => round((float) $row->total_margin, 2),
                'margin_percent' => (float) $row->total_revenue > 0
                    ? round(((float) $row->total_margin / (float) $row->total_revenue) * 100, 1)
                    : 0.0,
            ]);

        $paymentBreakdown = $transactions
            ->groupBy('payment_method')
            ->map(fn ($group, $method): array => [
                'method' => (string) $method,
                'count' => $group->count(),
                'total' => round((float) $group->sum('total_amount'), 2),
            ])
            ->values();

        $movements = StockMovement::query()
            ->with(['product', 'creator'])
            ->whereBetween('created_at', [$from->copy()->startOfDay(), $to->copy()->endOfDay()])
            ->when($movementType !== '', fn ($q) => $q->where('type', $movementType))
            ->when($movementProductId > 0, fn ($q) => $q->where('product_id', $movementProductId))
            ->latest('id')
            ->limit(100)
            ->get()
            ->map(fn (StockMovement $m): array => [
                'id' => $m->id,
                'product_name' => $m->product->name,
                'unit' => $m->product->unit,
                'type' => $m->type,
                'qty_change' => (float) $m->qty_change,
                'stock_before' => (float) $m->stock_before,
                'stock_after' => (float) $m->stock_after,
                'unit_cost' => (float) $m->unit_cost,
                'total_cost' => (float) $m->total_cost,
                'notes' => $m->notes,
                'creator_name' => $m->creator?->name ?? '-',
                'created_at' => $m->created_at?->toIso8601String(),
            ]);

        $opnames = StockOpname::query()
            ->with('category')
            ->whereBetween('created_at', [$from->copy()->startOfDay(), $to->copy()->endOfDay()])
            ->latest('id')
            ->get()
            ->map(fn (StockOpname $o): array => [
                'id' => $o->id,
                'code' => $o->code,
                'category_name' => $o->category?->name ?? 'Semua Kategori',
                'status' => $o->status,
                'total_difference_value' => (float) $o->total_difference_value,
                'finalized_at' => $o->finalized_at?->toIso8601String(),
                'created_at' => $o->created_at?->toIso8601String(),
            ]);

        $trendChart = [];
        $daysDiff = min(30, max(1, (int) $from->diffInDays($to) + 1));
        $stepStart = $to->copy()->subDays($daysDiff - 1);
        for ($i = 0; $i < $daysDiff; $i++) {
            $d = $stepStart->copy()->addDays($i);
            $rev = (float) $transactions
                ->filter(fn (Transaction $t): bool => $t->created_at !== null && $t->created_at->isSameDay($d))
                ->sum('total_amount');
            $cost = (float) $transactions
                ->filter(fn (Transaction $t): bool => $t->created_at !== null && $t->created_at->isSameDay($d))
                ->sum('total_cost');
            $exp = (float) $operationalExpenseRows
                ->filter(fn (Expense $e): bool => $e->expense_date !== null && $e->expense_date->isSameDay($d))
                ->sum('amount');

            $trendChart[] = [
                'label' => $d->format('d/m'),
                'omzet' => $rev,
                'pengeluaran' => $exp,
                'laba' => $rev - $cost - $exp,
            ];
        }

        return Inertia::render('tenant/reports/index', [
            'filters' => [
                'period' => $period,
                'from' => $from->toDateString(),
                'to' => $to->toDateString(),
                'include_purchases' => $includePurchases,
                'movement_type' => $movementType,
                'movement_product_id' => $movementProductId > 0 ? (string) $movementProductId : '',
            ],
            'summary' => [
                'totalRevenue' => round($totalRevenue, 2),
                'totalDiscount' => round($totalDiscount, 2),
                'totalTax' => round($totalTax, 2),
                'totalCost' => round($totalCost, 2),
                'grossProfit' => round($grossProfit, 2),
                'totalExpenses' => round($totalExpenses, 2),
                'operationalExpenses' => round($operationalExpenses, 2),
                'poExpenses' => round($poExpenses, 2),
                'poCount' => $poExpenseRows->count(),
                'totalStockPurchases' => round($totalStockPurchases, 2),
                'netProfit' => round($netProfit, 2),
                'netCashFlow' => round($netCashFlow, 2),
                'avgOrderValue' => round($avgOrderValue, 2),
                'netMarginPercent' => $totalRevenue > 0 ? round(($netProfit / $totalRevenue) * 100, 1) : 0.0,
                'transactionsCount' => $transactions->count(),
            ],
            'marginRows' => $marginRows,
            'paymentBreakdown' => $paymentBreakdown,
            'expenseBreakdown' => $expenseBreakdown,
            'movements' => $movements,
            'opnames' => $opnames,
            'trendChart' => $trendChart,
            'products' => Product::query()->where('type', Product::TYPE_PRODUCT)->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        [$from, $to] = $this->resolvePeriod($request);
        $type = $request->string('type', 'margin')->value();

        $filename = "laporan-{$type}-{$from->toDateString()}-{$to->toDateString()}.csv";

        return response()->streamDownload(function () use ($from, $to, $type): void {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }

            if ($type === 'expenses') {
                fputcsv($out, ['Tanggal', 'Kategori', 'Judul', 'Nominal', 'Catatan']);
                Expense::query()
                    ->with('expenseCategory')
                    ->whereBetween('expense_date', [$from->toDateString(), $to->toDateString()])
                    ->latest('expense_date')
                    ->chunk(200, function ($rows) use ($out): void {
                        foreach ($rows as $row) {
                            fputcsv($out, [
                                $row->expense_date?->toDateString(),
                                $row->expenseCategory?->name ?? $row->category,
                                $row->title,
                                $row->amount,
                                $row->notes,
                            ]);
                        }
                    });
            } elseif ($type === 'movements') {
                fputcsv($out, ['Tanggal', 'Produk', 'Jenis', 'Perubahan', 'Stok Awal', 'Stok Akhir', 'HPP Satuan', 'Total Nilai', 'Catatan']);
                StockMovement::query()
                    ->with('product')
                    ->whereBetween('created_at', [$from->copy()->startOfDay(), $to->copy()->endOfDay()])
                    ->latest('id')
                    ->chunk(200, function ($rows) use ($out): void {
                        foreach ($rows as $row) {
                            fputcsv($out, [
                                $row->created_at?->toDateTimeString(),
                                $row->product->name,
                                $row->type,
                                $row->qty_change,
                                $row->stock_before,
                                $row->stock_after,
                                $row->unit_cost,
                                $row->total_cost,
                                $row->notes,
                            ]);
                        }
                    });
            } else {
                fputcsv($out, ['Nama Item', 'Tipe', 'Satuan', 'Qty Terjual', 'HPP Rata-rata', 'Harga Jual Rata-rata', 'Total Omzet', 'Total HPP', 'Margin Nominal', 'Margin (%)']);
                $rows = TransactionItem::query()
                    ->whereHas('transaction', function ($q) use ($from, $to): void {
                        $q->where('status', Transaction::STATUS_COMPLETED)
                            ->whereBetween('created_at', [$from->copy()->startOfDay(), $to->copy()->endOfDay()]);
                    })
                    ->selectRaw('product_name, product_type, unit, SUM(qty) as qty_sold, AVG(unit_cost) as avg_cost, AVG(unit_price) as avg_price, SUM(subtotal) as total_revenue, SUM(total_cost) as total_cost, SUM(margin_amount) as total_margin')
                    ->groupBy('product_name', 'product_type', 'unit')
                    ->orderByDesc('total_margin')
                    ->get();

                foreach ($rows as $row) {
                    $marginPct = (float) $row->total_revenue > 0
                        ? round(((float) $row->total_margin / (float) $row->total_revenue) * 100, 2)
                        : 0;
                    fputcsv($out, [
                        $row->product_name,
                        $row->product_type,
                        $row->unit,
                        $row->qty_sold,
                        round((float) $row->avg_cost, 2),
                        round((float) $row->avg_price, 2),
                        round((float) $row->total_revenue, 2),
                        round((float) $row->total_cost, 2),
                        round((float) $row->total_margin, 2),
                        $marginPct,
                    ]);
                }
            }

            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @return array{0: Carbon, 1: Carbon, 2: string}
     */
    private function resolvePeriod(Request $request): array
    {
        $period = $request->string('period', 'month')->value();

        return match ($period) {
            'today' => [Carbon::today(), Carbon::today(), 'today'],
            'week', '7days' => [Carbon::now()->startOfWeek(), Carbon::now()->endOfWeek(), 'week'],
            'year' => [Carbon::now()->startOfYear(), Carbon::now()->endOfYear(), 'year'],
            'custom' => [
                $request->filled('from') ? Carbon::parse($request->string('from')->value()) : Carbon::now()->startOfMonth(),
                $request->filled('to') ? Carbon::parse($request->string('to')->value()) : Carbon::today(),
                'custom',
            ],
            default => [Carbon::now()->startOfMonth(), Carbon::now()->endOfMonth(), 'month'],
        };
    }
}
