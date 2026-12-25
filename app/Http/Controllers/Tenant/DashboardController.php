<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\Product;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Services\InvoiceService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request, InvoiceService $invoiceService): Response
    {
        $tenant = $request->user()?->tenant;
        if ($tenant !== null) {
            $invoiceService->generateDueInvoiceForTenant($tenant);
        }

        [$from, $to, $period, $periodLabel] = $this->resolvePeriod($request);

        $periodStart = $from->copy()->startOfDay();
        $periodEnd = $to->copy()->endOfDay();

        $periodTransactions = Transaction::query()
            ->where('status', Transaction::STATUS_COMPLETED)
            ->whereBetween('created_at', [$periodStart, $periodEnd]);

        $revenue = (float) (clone $periodTransactions)->sum('total_amount');
        $cost = (float) (clone $periodTransactions)->sum('total_cost');
        $discountTotal = (float) (clone $periodTransactions)->sum('discount_amount');
        $grossProfit = $revenue - $cost;
        $transactionsCount = (int) (clone $periodTransactions)->count();

        $expenses = (float) Expense::query()
            ->whereBetween('expense_date', [$from->toDateString(), $to->toDateString()])
            ->sum('amount');

        $netProfit = $grossProfit - $expenses;

        $itemsSold = (float) TransactionItem::query()
            ->whereHas('transaction', function ($q) use ($periodStart, $periodEnd): void {
                $q->where('status', Transaction::STATUS_COMPLETED)
                    ->whereBetween('created_at', [$periodStart, $periodEnd]);
            })
            ->sum('qty');

        $voidCount = (int) Transaction::query()
            ->where('status', Transaction::STATUS_VOID)
            ->whereBetween('created_at', [$periodStart, $periodEnd])
            ->count();

        $avgOrderValue = $transactionsCount > 0 ? round($revenue / $transactionsCount, 2) : 0.0;
        $grossMarginPercent = $revenue > 0 ? round(($grossProfit / $revenue) * 100, 1) : 0.0;
        $netMarginPercent = $revenue > 0 ? round(($netProfit / $revenue) * 100, 1) : 0.0;

        $lowStockProducts = Product::query()
            ->with('supplier')
            ->where('type', Product::TYPE_PRODUCT)
            ->where('is_active', true)
            ->whereColumn('stock', '<=', 'min_stock')
            ->orderBy('stock')
            ->limit(6)
            ->get()
            ->map(fn (Product $p): array => [
                'id' => $p->id,
                'name' => $p->name,
                'unit' => $p->unit,
                'stock' => (float) $p->stock,
                'min_stock' => (float) $p->min_stock,
                'supplier_name' => $p->supplier?->name,
                'supplier_whatsapp' => $p->supplier?->formattedWhatsapp(),
            ]);

        $recentTransactions = Transaction::query()
            ->with('user')
            ->where('status', Transaction::STATUS_COMPLETED)
            ->whereBetween('created_at', [$periodStart, $periodEnd])
            ->latest('created_at')
            ->latest('id')
            ->limit(6)
            ->get()
            ->map(fn (Transaction $t): array => [
                'id' => $t->id,
                'invoice_number' => $t->invoice_number,
                'customer_name' => $t->customer_name,
                'cashier_name' => $t->user?->name,
                'total_amount' => (float) $t->total_amount,
                'gross_profit' => (float) $t->gross_profit,
                'payment_method' => $t->payment_method,
                'created_at' => $t->created_at?->toIso8601String(),
            ]);

        [$trendChart, $trendGranularity] = $this->buildTrendChart($from, $to, $period);

        $paymentBreakdown = Transaction::query()
            ->where('status', Transaction::STATUS_COMPLETED)
            ->whereBetween('created_at', [$periodStart, $periodEnd])
            ->select('payment_method', DB::raw('COUNT(*) as count'), DB::raw('SUM(total_amount) as total'))
            ->groupBy('payment_method')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row): array => [
                'method' => (string) $row->payment_method,
                'count' => (int) $row->count,
                'total' => (float) $row->total,
                'percent' => $revenue > 0 ? round(((float) $row->total / $revenue) * 100, 1) : 0.0,
            ])
            ->values();

        $topProducts = TransactionItem::query()
            ->whereHas('transaction', function ($q) use ($periodStart, $periodEnd): void {
                $q->where('status', Transaction::STATUS_COMPLETED)
                    ->whereBetween('created_at', [$periodStart, $periodEnd]);
            })
            ->select(
                'product_name',
                DB::raw('SUM(qty) as qty_sold'),
                DB::raw('SUM(subtotal) as revenue'),
                DB::raw('SUM(margin_amount) as margin'),
            )
            ->groupBy('product_name')
            ->orderByDesc('qty_sold')
            ->limit(5)
            ->get()
            ->map(fn ($row): array => [
                'name' => (string) $row->product_name,
                'qty' => (float) $row->qty_sold,
                'revenue' => (float) $row->revenue,
                'margin' => (float) $row->margin,
            ])
            ->values();

        $expenseBreakdown = Expense::query()
            ->leftJoin('expense_categories', 'expenses.expense_category_id', '=', 'expense_categories.id')
            ->whereBetween('expenses.expense_date', [$from->toDateString(), $to->toDateString()])
            ->select(
                DB::raw('COALESCE(expense_categories.name, expenses.category, \'Lainnya\') as category_name'),
                DB::raw('COUNT(expenses.id) as count'),
                DB::raw('SUM(expenses.amount) as total'),
            )
            ->groupBy('category_name')
            ->orderByDesc('total')
            ->limit(6)
            ->get()
            ->map(fn ($row): array => [
                'category' => (string) $row->category_name,
                'count' => (int) $row->count,
                'total' => (float) $row->total,
                'percent' => $expenses > 0 ? round(((float) $row->total / $expenses) * 100, 1) : 0.0,
            ])
            ->values();

        $pendingInvoicesQuery = Invoice::query()
            ->with('plan')
            ->where('status', Invoice::STATUS_PENDING)
            ->orderBy('due_at');

        $pendingInvoices = [
            'count' => (int) (clone $pendingInvoicesQuery)->count(),
            'totalAmount' => (int) (clone $pendingInvoicesQuery)->sum('amount'),
            'latest' => ($latestPending = (clone $pendingInvoicesQuery)->first())
                ? [
                    'id' => $latestPending->id,
                    'invoice_number' => $latestPending->invoice_number,
                    'plan_name' => $latestPending->plan?->name ?? 'Langganan AI',
                    'amount' => (int) $latestPending->amount,
                    'due_at' => $latestPending->due_at?->toIso8601String(),
                ]
                : null,
        ];

        return Inertia::render('tenant/dashboard', [
            'filters' => [
                'period' => $period,
                'from' => $from->toDateString(),
                'to' => $to->toDateString(),
                'label' => $periodLabel,
                'trendLabel' => $trendGranularity,
            ],
            'summary' => [
                'revenue' => $revenue,
                'cogs' => $cost,
                'discountTotal' => $discountTotal,
                'expenses' => $expenses,
                'grossProfit' => $grossProfit,
                'netProfit' => $netProfit,
                'grossMarginPercent' => $grossMarginPercent,
                'netMarginPercent' => $netMarginPercent,
                'transactionsCount' => $transactionsCount,
                'voidCount' => $voidCount,
                'itemsSold' => $itemsSold,
                'avgOrderValue' => $avgOrderValue,
            ],
            'lowStockProducts' => $lowStockProducts,
            'pendingInvoices' => $pendingInvoices,
            'recentTransactions' => $recentTransactions,
            'trendChart' => $trendChart,
            'paymentBreakdown' => $paymentBreakdown,
            'topProducts' => $topProducts,
            'expenseBreakdown' => $expenseBreakdown,
        ]);
    }

    /**
     * Build an adaptive trend series that strictly follows the active period filter.
     *
     * @return array{0: list<array{label: string, omzet: float, pengeluaran: float, laba: float}>, 1: string}
     */
    private function buildTrendChart(Carbon $from, Carbon $to, string $period): array
    {
        $periodStart = $from->copy()->startOfDay();
        $periodEnd = $to->copy()->endOfDay();
        $daySpan = (int) $from->diffInDays($to) + 1;

        // Single day (today or 1-day custom range): group by 2-hour buckets.
        if ($period === 'today' || $daySpan === 1) {
            $transactions = Transaction::query()
                ->where('status', Transaction::STATUS_COMPLETED)
                ->whereBetween('created_at', [$periodStart, $periodEnd])
                ->get(['created_at', 'total_amount', 'total_cost']);

            $expenses = Expense::query()
                ->whereDate('expense_date', $from->toDateString())
                ->get(['created_at', 'amount']);

            $buckets = [];
            for ($hour = 0; $hour < 24; $hour += 2) {
                $buckets[$hour] = [
                    'label' => sprintf('%02d:00', $hour),
                    'omzet' => 0.0,
                    'pengeluaran' => 0.0,
                    'laba' => 0.0,
                ];
            }

            foreach ($transactions as $t) {
                $h = (int) floor(($t->created_at?->hour ?? 0) / 2) * 2;
                $buckets[$h]['omzet'] += (float) $t->total_amount;
                $buckets[$h]['laba'] += (float) $t->total_amount - (float) $t->total_cost;
            }

            foreach ($expenses as $e) {
                $h = (int) floor(($e->created_at?->hour ?? 0) / 2) * 2;
                $buckets[$h]['pengeluaran'] += (float) $e->amount;
                $buckets[$h]['laba'] -= (float) $e->amount;
            }

            return [array_values(array_map(fn (array $row): array => [
                'label' => $row['label'],
                'omzet' => round($row['omzet'], 2),
                'pengeluaran' => round($row['pengeluaran'], 2),
                'laba' => round($row['laba'], 2),
            ], $buckets)), 'Per 2 jam'];
        }

        // Long range (> 31 days or yearly): group by month.
        if ($period === 'year' || $daySpan > 31) {
            $transactions = Transaction::query()
                ->where('status', Transaction::STATUS_COMPLETED)
                ->whereBetween('created_at', [$periodStart, $periodEnd])
                ->get(['created_at', 'total_amount', 'total_cost']);

            $expenses = Expense::query()
                ->whereBetween('expense_date', [$from->toDateString(), $to->toDateString()])
                ->get(['expense_date', 'amount']);

            $buckets = [];
            $cursor = $from->copy()->startOfMonth();
            $endMonth = $to->copy()->startOfMonth();
            while ($cursor->lte($endMonth)) {
                $key = $cursor->format('Y-m');
                $buckets[$key] = [
                    'label' => $cursor->translatedFormat('M'),
                    'omzet' => 0.0,
                    'pengeluaran' => 0.0,
                    'laba' => 0.0,
                ];
                $cursor->addMonth();
            }

            foreach ($transactions as $t) {
                $key = $t->created_at?->format('Y-m');
                if ($key !== null && isset($buckets[$key])) {
                    $buckets[$key]['omzet'] += (float) $t->total_amount;
                    $buckets[$key]['laba'] += (float) $t->total_amount - (float) $t->total_cost;
                }
            }

            foreach ($expenses as $e) {
                $key = $e->expense_date?->format('Y-m');
                if ($key !== null && isset($buckets[$key])) {
                    $buckets[$key]['pengeluaran'] += (float) $e->amount;
                    $buckets[$key]['laba'] -= (float) $e->amount;
                }
            }

            return [array_values(array_map(fn (array $row): array => [
                'label' => $row['label'],
                'omzet' => round($row['omzet'], 2),
                'pengeluaran' => round($row['pengeluaran'], 2),
                'laba' => round($row['laba'], 2),
            ], $buckets)), 'Per bulan'];
        }

        // Week / Month / Custom (2–31 days): group by day.
        $transactions = Transaction::query()
            ->where('status', Transaction::STATUS_COMPLETED)
            ->whereBetween('created_at', [$periodStart, $periodEnd])
            ->get(['created_at', 'total_amount', 'total_cost']);

        $expenses = Expense::query()
            ->whereBetween('expense_date', [$from->toDateString(), $to->toDateString()])
            ->get(['expense_date', 'amount']);

        $buckets = [];
        $cursor = $from->copy();
        while ($cursor->lte($to)) {
            $key = $cursor->toDateString();
            $buckets[$key] = [
                'label' => $daySpan <= 7 ? $cursor->translatedFormat('D') : $cursor->format('d'),
                'omzet' => 0.0,
                'pengeluaran' => 0.0,
                'laba' => 0.0,
            ];
            $cursor->addDay();
        }

        foreach ($transactions as $t) {
            $key = $t->created_at?->toDateString();
            if ($key !== null && isset($buckets[$key])) {
                $buckets[$key]['omzet'] += (float) $t->total_amount;
                $buckets[$key]['laba'] += (float) $t->total_amount - (float) $t->total_cost;
            }
        }

        foreach ($expenses as $e) {
            $key = $e->expense_date?->toDateString();
            if ($key !== null && isset($buckets[$key])) {
                $buckets[$key]['pengeluaran'] += (float) $e->amount;
                $buckets[$key]['laba'] -= (float) $e->amount;
            }
        }

        return [array_values(array_map(fn (array $row): array => [
            'label' => $row['label'],
            'omzet' => round($row['omzet'], 2),
            'pengeluaran' => round($row['pengeluaran'], 2),
            'laba' => round($row['laba'], 2),
        ], $buckets)), 'Harian'];
    }

    /**
     * @return array{0: Carbon, 1: Carbon, 2: string, 3: string}
     */
    private function resolvePeriod(Request $request): array
    {
        $period = $request->string('period', 'today')->value();

        return match ($period) {
            'week' => [Carbon::now()->startOfWeek(), Carbon::now()->endOfWeek(), 'week', 'Minggu Ini'],
            'month' => [Carbon::now()->startOfMonth(), Carbon::now()->endOfMonth(), 'month', 'Bulan Ini'],
            'year' => [Carbon::now()->startOfYear(), Carbon::now()->endOfYear(), 'year', 'Tahun Ini'],
            'custom' => [
                $request->filled('from') ? Carbon::parse($request->string('from')->value()) : Carbon::today(),
                $request->filled('to') ? Carbon::parse($request->string('to')->value()) : Carbon::today(),
                'custom',
                'Rentang Tanggal',
            ],
            default => [Carbon::today(), Carbon::today(), 'today', 'Hari Ini'],
        };
    }
}
