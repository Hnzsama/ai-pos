<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Services\StockService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class PosController extends Controller
{
    public function index(Request $request): Response
    {
        $products = Product::query()
            ->with(['category', 'units'])
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(fn (Product $p): array => [
                'id' => $p->id,
                'category_id' => $p->category_id,
                'category_name' => $p->category?->name,
                'type' => $p->type,
                'name' => $p->name,
                'sku' => $p->sku,
                'unit' => $p->unit,
                'cost_price' => (float) $p->cost_price,
                'selling_price' => (float) $p->selling_price,
                'stock' => (float) $p->stock,
                'min_stock' => (float) $p->min_stock,
                'image_url' => $p->image_path ? Storage::url($p->image_path) : null,
                'extra_units' => $p->units->map(fn ($u): array => [
                    'id' => $u->id,
                    'unit' => $u->unit,
                    'conversion_qty' => (float) $u->conversion_qty,
                    'selling_price' => (float) $u->selling_price,
                    'sku' => $u->sku,
                ])->values()->all(),
            ]);

        $period = (string) $request->query('period', 'month');
        if (! in_array($period, ['today', 'week', 'month', 'year', 'custom'], true)) {
            $period = 'month';
        }

        [$startDate, $endDate] = $this->resolveDateRange(
            $period,
            $request->query('from'),
            $request->query('to'),
        );

        $search = trim((string) $request->query('search', ''));
        $status = (string) $request->query('status', 'all');
        if (! in_array($status, ['all', Transaction::STATUS_COMPLETED, Transaction::STATUS_VOID], true)) {
            $status = 'all';
        }

        $paymentMethod = (string) $request->query('payment_method', 'all');
        if (! in_array($paymentMethod, ['all', 'cash', 'transfer', 'qris', 'debit'], true)) {
            $paymentMethod = 'all';
        }

        $hasHistoryParam = $request->hasAny(['period', 'from', 'to', 'search', 'status', 'payment_method']);
        $activeTab = (string) $request->query('tab', $hasHistoryParam ? 'riwayat' : 'kasir');
        if (! in_array($activeTab, ['kasir', 'riwayat'], true)) {
            $activeTab = 'kasir';
        }

        $historyQuery = Transaction::query()
            ->with(['items', 'user', 'voider'])
            ->whereBetween('created_at', [
                $startDate->copy()->startOfDay(),
                $endDate->copy()->endOfDay(),
            ]);

        if ($status !== 'all') {
            $historyQuery->where('status', $status);
        }

        if ($paymentMethod !== 'all') {
            $historyQuery->where('payment_method', $paymentMethod);
        }

        if ($search !== '') {
            $historyQuery->where(function ($q) use ($search): void {
                $like = '%'.$search.'%';
                $q->where('invoice_number', 'like', $like)
                    ->orWhere('customer_name', 'like', $like)
                    ->orWhere('customer_phone', 'like', $like)
                    ->orWhereHas('items', function ($itemQuery) use ($like): void {
                        $itemQuery->where('product_name', 'like', $like);
                    });
            });
        }

        $allMatching = (clone $historyQuery)
            ->latest('created_at')
            ->latest('id')
            ->limit(100)
            ->get();

        $completedMatching = $allMatching->where('status', Transaction::STATUS_COMPLETED);
        $voidMatching = $allMatching->where('status', Transaction::STATUS_VOID);

        $historySummary = [
            'total_count' => $allMatching->count(),
            'completed_count' => $completedMatching->count(),
            'void_count' => $voidMatching->count(),
            'total_revenue' => round((float) $completedMatching->sum('total_amount'), 2),
            'total_gross_profit' => round((float) $completedMatching->sum('gross_profit'), 2),
            'total_items_qty' => round((float) $completedMatching->sum(
                fn (Transaction $t): float => (float) $t->items->sum('qty'),
            ), 2),
        ];

        $recentTransactions = $allMatching
            ->map(fn (Transaction $t): array => [
                'id' => $t->id,
                'invoice_number' => $t->invoice_number,
                'cashier_name' => $t->user?->name,
                'customer_name' => $t->customer_name,
                'customer_phone' => $t->customer_phone,
                'subtotal' => (float) $t->subtotal,
                'discount_type' => $t->discount_type,
                'discount_value' => (float) $t->discount_value,
                'discount_amount' => (float) $t->discount_amount,
                'tax_rate' => (float) $t->tax_rate,
                'tax_amount' => (float) $t->tax_amount,
                'total_amount' => (float) $t->total_amount,
                'total_cost' => (float) $t->total_cost,
                'gross_profit' => (float) $t->gross_profit,
                'payment_method' => $t->payment_method,
                'amount_paid' => (float) $t->amount_paid,
                'change_amount' => (float) $t->change_amount,
                'status' => $t->status,
                'void_reason' => $t->void_reason,
                'voider_name' => $t->voider?->name,
                'voided_at' => $t->voided_at?->toIso8601String(),
                'notes' => $t->notes,
                'created_at' => $t->created_at?->toIso8601String(),
                'items_count' => $t->items->count(),
                'items_qty' => round((float) $t->items->sum('qty'), 2),
                'items' => $t->items->map(fn (TransactionItem $i): array => [
                    'id' => $i->id,
                    'product_name' => $i->product_name,
                    'product_type' => $i->product_type,
                    'unit' => $i->unit,
                    'qty' => (float) $i->qty,
                    'unit_cost' => (float) $i->unit_cost,
                    'unit_price' => (float) $i->unit_price,
                    'discount_amount' => (float) $i->discount_amount,
                    'subtotal' => (float) $i->subtotal,
                    'margin_amount' => (float) $i->margin_amount,
                ])->all(),
            ])
            ->values();

        return Inertia::render('tenant/pos/index', [
            'products' => $products,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'recentTransactions' => $recentTransactions,
            'historySummary' => $historySummary,
            'historyFilters' => [
                'period' => $period,
                'from' => $startDate->toDateString(),
                'to' => $endDate->toDateString(),
                'search' => $search,
                'status' => $status,
                'payment_method' => $paymentMethod,
            ],
            'activeTab' => $activeTab,
            'defaultTaxRate' => (float) ($request->user()?->tenant?->default_tax_rate ?? 0),
            'lastTransactionId' => $request->session()->get('lastTransactionId'),
        ]);
    }

    /**
     * @return array{0: Carbon, 1: Carbon}
     */
    private function resolveDateRange(string $period, mixed $from, mixed $to): array
    {
        $today = Carbon::today();

        return match ($period) {
            'today' => [$today, $today],
            'week' => [$today->copy()->startOfWeek(), $today->copy()->endOfWeek()],
            'year' => [$today->copy()->startOfYear(), $today->copy()->endOfYear()],
            'custom' => [
                $from ? Carbon::parse((string) $from) : $today->copy()->startOfMonth(),
                $to ? Carbon::parse((string) $to) : $today,
            ],
            default => [$today->copy()->startOfMonth(), $today->copy()->endOfMonth()],
        };
    }

    public function store(Request $request, StockService $stockService): RedirectResponse
    {
        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.product_unit_id' => ['nullable', 'integer', 'exists:product_units,id'],
            'items.*.qty' => ['required', 'numeric', 'gt:0'],
            'items.*.discount_type' => ['nullable', 'in:fixed,percent'],
            'items.*.discount_value' => ['nullable', 'numeric', 'min:0'],
            'customer_name' => ['nullable', 'string', 'max:120'],
            'customer_phone' => ['nullable', 'string', 'max:30'],
            'discount_type' => ['required', 'in:fixed,percent'],
            'discount_value' => ['nullable', 'numeric', 'min:0'],
            'tax_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'payment_method' => ['required', 'in:cash,transfer,qris,debit'],
            'amount_paid' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $transaction = DB::transaction(function () use ($request, $validated, $stockService): Transaction {
                $user = $request->user();
                $tenantId = $user?->tenant_id;

                $linePayloads = [];
                $subtotal = 0.0;
                $totalCost = 0.0;

                foreach ($validated['items'] as $itemInput) {
                    $product = Product::query()
                        ->with('units')
                        ->where('id', $itemInput['product_id'])
                        ->where('is_active', true)
                        ->firstOrFail();

                    $productUnit = null;
                    if (! empty($itemInput['product_unit_id'])) {
                        $productUnit = $product->units->firstWhere('id', (int) $itemInput['product_unit_id']);
                    }

                    $qty = (float) $itemInput['qty'];
                    $conversionQty = $productUnit !== null ? max(0.01, (float) $productUnit->conversion_qty) : 1.0;
                    $unitLabel = $productUnit !== null ? $productUnit->unit : $product->unit;
                    $unitCost = (float) $product->cost_price * $conversionQty;
                    $unitPrice = $productUnit !== null ? (float) $productUnit->selling_price : (float) $product->selling_price;
                    $baseQty = round($qty * $conversionQty, 4);
                    $grossLine = $qty * $unitPrice;

                    $itemDiscType = $itemInput['discount_type'] ?? 'fixed';
                    $itemDiscValue = (float) ($itemInput['discount_value'] ?? 0);
                    $itemDiscAmount = $itemDiscType === 'percent'
                        ? round($grossLine * min(100, $itemDiscValue) / 100, 2)
                        : min($grossLine, $itemDiscValue);

                    $lineSubtotal = max(0.0, round($grossLine - $itemDiscAmount, 2));
                    $lineCost = round($qty * $unitCost, 2);

                    $subtotal += $lineSubtotal;
                    $totalCost += $lineCost;

                    $linePayloads[] = [
                        'product' => $product,
                        'product_unit_id' => $productUnit?->id,
                        'unit' => $unitLabel,
                        'qty' => $qty,
                        'conversion_qty' => $conversionQty,
                        'base_qty' => $baseQty,
                        'unit_cost' => $unitCost,
                        'unit_price' => $unitPrice,
                        'discount_type' => $itemDiscType,
                        'discount_value' => $itemDiscValue,
                        'discount_amount' => $itemDiscAmount,
                        'subtotal' => $lineSubtotal,
                        'total_cost' => $lineCost,
                        'margin_amount' => round($lineSubtotal - $lineCost, 2),
                    ];
                }

                $orderDiscValue = (float) ($validated['discount_value'] ?? 0);
                $orderDiscAmount = $validated['discount_type'] === 'percent'
                    ? round($subtotal * min(100, $orderDiscValue) / 100, 2)
                    : min($subtotal, $orderDiscValue);

                $afterDiscount = max(0.0, round($subtotal - $orderDiscAmount, 2));
                $taxRate = (float) ($validated['tax_rate'] ?? 0);
                $taxAmount = round($afterDiscount * $taxRate / 100, 2);
                $totalAmount = round($afterDiscount + $taxAmount, 2);
                $amountPaid = $validated['payment_method'] === 'cash'
                    ? (float) $validated['amount_paid']
                    : $totalAmount;

                if ($validated['payment_method'] === 'cash' && $amountPaid < $totalAmount) {
                    throw new InvalidArgumentException('Nominal bayar tunai kurang dari total transaksi.');
                }

                $countToday = Transaction::query()
                    ->whereDate('created_at', Carbon::today()->toDateString())
                    ->count() + 1;
                $invoiceNumber = 'INV-'.Carbon::today()->format('Ymd').'-'.str_pad((string) $countToday, 4, '0', STR_PAD_LEFT);

                $transaction = Transaction::query()->create([
                    'tenant_id' => $tenantId,
                    'invoice_number' => $invoiceNumber,
                    'user_id' => $user?->id,
                    'customer_name' => $validated['customer_name'] ?? null,
                    'customer_phone' => $validated['customer_phone'] ?? null,
                    'subtotal' => $subtotal,
                    'discount_type' => $validated['discount_type'],
                    'discount_value' => $orderDiscValue,
                    'discount_amount' => $orderDiscAmount,
                    'tax_rate' => $taxRate,
                    'tax_amount' => $taxAmount,
                    'total_amount' => $totalAmount,
                    'total_cost' => $totalCost,
                    'gross_profit' => round($afterDiscount - $totalCost, 2),
                    'payment_method' => $validated['payment_method'],
                    'amount_paid' => $amountPaid,
                    'change_amount' => max(0.0, round($amountPaid - $totalAmount, 2)),
                    'status' => Transaction::STATUS_COMPLETED,
                    'notes' => $validated['notes'] ?? null,
                ]);

                foreach ($linePayloads as $payload) {
                    /** @var Product $product */
                    $product = $payload['product'];

                    TransactionItem::query()->create([
                        'transaction_id' => $transaction->id,
                        'product_id' => $product->id,
                        'product_unit_id' => $payload['product_unit_id'],
                        'product_name' => $product->name,
                        'product_type' => $product->type,
                        'unit' => $payload['unit'],
                        'qty' => $payload['qty'],
                        'conversion_qty' => $payload['conversion_qty'],
                        'unit_cost' => $payload['unit_cost'],
                        'unit_price' => $payload['unit_price'],
                        'discount_type' => $payload['discount_type'],
                        'discount_value' => $payload['discount_value'],
                        'discount_amount' => $payload['discount_amount'],
                        'subtotal' => $payload['subtotal'],
                        'total_cost' => $payload['total_cost'],
                        'margin_amount' => $payload['margin_amount'],
                    ]);

                    if ($product->isProduct()) {
                        $unitNote = $payload['conversion_qty'] > 1
                            ? " ({$payload['qty']} {$payload['unit']} = {$payload['base_qty']} {$product->unit})"
                            : '';

                        $stockService->adjustStock(
                            product: $product,
                            qtyChange: -$payload['base_qty'],
                            type: StockMovement::TYPE_SALE,
                            unitCost: (float) $product->cost_price,
                            referenceType: 'transaction',
                            referenceId: $transaction->id,
                            notes: 'Penjualan POS '.$invoiceNumber.$unitNote,
                            userId: $user?->id,
                        );
                    }
                }

                return $transaction;
            });
        } catch (InvalidArgumentException $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Transaksi '.$transaction->invoice_number.' berhasil disimpan.',
        ]);

        return back()->with('lastTransactionId', $transaction->id);
    }

    public function receiptPdf(Request $request, Transaction $transaction): SymfonyResponse
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null || $transaction->tenant_id !== $tenant->id, 403);

        $transaction->load(['items', 'user:id,name']);

        $paymentLabels = [
            'cash' => 'Tunai',
            'transfer' => 'Transfer',
            'qris' => 'QRIS',
            'debit' => 'Debit',
        ];

        $itemLines = $transaction->items->count();
        $extraRows = 0;
        foreach ($transaction->items as $item) {
            if ((float) $item->discount_amount > 0) {
                $extraRows++;
            }
            if (mb_strlen($item->product_name) > 26) {
                $extraRows++;
            }
        }
        $paperHeight = max(290, 225 + (($itemLines * 24) + ($extraRows * 10)));
        if ((float) $transaction->discount_amount > 0) {
            $paperHeight += 12;
        }
        if ((float) $transaction->tax_amount > 0) {
            $paperHeight += 12;
        }
        if ($transaction->notes) {
            $paperHeight += 18;
        }

        $pdf = Pdf::loadView('pdf.pos-receipt', [
            'transaction' => $transaction,
            'tenant' => $tenant,
            'paymentLabel' => $paymentLabels[$transaction->payment_method] ?? strtoupper((string) $transaction->payment_method),
            'createdAtFormatted' => ($transaction->created_at ?? now())->timezone('Asia/Jakarta')->format('d/m/Y H:i'),
        ])->setPaper([0, 0, 226.77, $paperHeight], 'portrait');

        return $pdf->download("Struk-{$transaction->invoice_number}.pdf");
    }

    public function update(Request $request, Transaction $transaction): RedirectResponse
    {
        $validated = $request->validate([
            'customer_name' => ['nullable', 'string', 'max:120'],
            'customer_phone' => ['nullable', 'string', 'max:30'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $transaction->update([
            'customer_name' => $validated['customer_name'] ?? null,
            'customer_phone' => $validated['customer_phone'] ?? null,
            'notes' => $validated['notes'] ?? null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Catatan transaksi '.$transaction->invoice_number.' berhasil diperbarui.',
        ]);

        return back();
    }

    public function void(Request $request, Transaction $transaction, StockService $stockService): RedirectResponse
    {
        $validated = $request->validate([
            'void_reason' => ['required', 'string', 'max:300'],
        ]);

        if ($transaction->status === Transaction::STATUS_VOID) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Transaksi ini sudah dibatalkan sebelumnya.',
            ]);

            return back();
        }

        DB::transaction(function () use ($request, $transaction, $validated, $stockService): void {
            $transaction->load('items.product');

            $transaction->update([
                'status' => Transaction::STATUS_VOID,
                'void_reason' => $validated['void_reason'],
                'voided_by' => $request->user()?->id,
                'voided_at' => now(),
            ]);

            foreach ($transaction->items as $item) {
                if ($item->product_type === Product::TYPE_PRODUCT && $item->product !== null) {
                    $restoreQty = round((float) $item->qty * max(0.01, (float) ($item->conversion_qty ?: 1)), 4);
                    $stockService->adjustStock(
                        product: $item->product,
                        qtyChange: $restoreQty,
                        type: StockMovement::TYPE_VOID,
                        unitCost: (float) $item->product->cost_price,
                        referenceType: 'transaction_void',
                        referenceId: $transaction->id,
                        notes: 'Void '.$transaction->invoice_number.': '.$validated['void_reason'],
                        userId: $request->user()?->id,
                    );
                }
            }
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Transaksi '.$transaction->invoice_number.' berhasil dibatalkan dan stok dikembalikan.',
        ]);

        return back();
    }
}
