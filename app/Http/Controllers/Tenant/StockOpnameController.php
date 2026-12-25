<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\StockOpname;
use App\Models\StockOpnameItem;
use App\Services\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class StockOpnameController extends Controller
{
    public function index(): Response
    {
        $opnames = StockOpname::query()
            ->with(['category', 'creator'])
            ->withCount('items')
            ->latest('id')
            ->get()
            ->map(fn (StockOpname $o): array => [
                'id' => $o->id,
                'code' => $o->code,
                'category_name' => $o->category?->name ?? 'Semua Kategori',
                'status' => $o->status,
                'items_count' => $o->items_count,
                'total_difference_value' => (float) $o->total_difference_value,
                'notes' => $o->notes,
                'creator_name' => $o->creator?->name ?? '-',
                'finalized_at' => $o->finalized_at?->toIso8601String(),
                'created_at' => $o->created_at?->toIso8601String(),
            ]);

        return Inertia::render('tenant/opname/index', [
            'opnames' => $opnames,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'category_id' => ['nullable', 'exists:categories,id'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $opname = DB::transaction(function () use ($request, $validated): StockOpname {
            $count = StockOpname::query()->count() + 1;
            $code = 'OPN-'.Carbon::today()->format('Ymd').'-'.str_pad((string) $count, 3, '0', STR_PAD_LEFT);

            $opname = StockOpname::query()->create([
                'code' => $code,
                'category_id' => $validated['category_id'] ?? null,
                'status' => StockOpname::STATUS_DRAFT,
                'notes' => $validated['notes'] ?? null,
                'created_by' => $request->user()?->id,
            ]);

            $products = Product::query()
                ->where('type', Product::TYPE_PRODUCT)
                ->where('is_active', true)
                ->when(! empty($validated['category_id']), fn ($q) => $q->where('category_id', $validated['category_id']))
                ->orderBy('name')
                ->get();

            foreach ($products as $product) {
                StockOpnameItem::query()->create([
                    'stock_opname_id' => $opname->id,
                    'product_id' => $product->id,
                    'system_stock' => $product->stock,
                    'physical_stock' => $product->stock,
                    'difference' => 0,
                    'unit_cost' => $product->cost_price,
                    'difference_value' => 0,
                ]);
            }

            return $opname;
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Sesi stok opname '.$opname->code.' dibuat sebagai draft.',
        ]);

        return redirect()->route('tenant.opname.show', $opname);
    }

    public function show(StockOpname $opname): Response
    {
        $opname->load(['category', 'creator', 'items.product']);

        return Inertia::render('tenant/opname/show', [
            'opname' => [
                'id' => $opname->id,
                'code' => $opname->code,
                'category_name' => $opname->category?->name ?? 'Semua Kategori',
                'status' => $opname->status,
                'notes' => $opname->notes,
                'total_difference_value' => (float) $opname->total_difference_value,
                'finalized_at' => $opname->finalized_at?->toIso8601String(),
                'created_at' => $opname->created_at?->toIso8601String(),
                'items' => $opname->items->map(fn (StockOpnameItem $item): array => [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'product_name' => $item->product->name,
                    'unit' => $item->product->unit,
                    'system_stock' => (float) $item->system_stock,
                    'physical_stock' => (float) $item->physical_stock,
                    'difference' => (float) $item->difference,
                    'unit_cost' => (float) $item->unit_cost,
                    'difference_value' => (float) $item->difference_value,
                    'reason' => $item->reason,
                ])->all(),
            ],
        ]);
    }

    public function update(Request $request, StockOpname $opname): RedirectResponse
    {
        if ($opname->status !== StockOpname::STATUS_DRAFT) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Opname yang sudah difinalisasi tidak dapat diubah.',
            ]);

            return back();
        }

        $validated = $request->validate([
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array'],
            'items.*.id' => ['required', 'exists:stock_opname_items,id'],
            'items.*.physical_stock' => ['required', 'numeric', 'min:0'],
            'items.*.reason' => ['nullable', 'string', 'max:300'],
        ]);

        DB::transaction(function () use ($opname, $validated): void {
            $totalDiffValue = 0.0;

            foreach ($validated['items'] as $itemData) {
                $item = StockOpnameItem::query()
                    ->where('stock_opname_id', $opname->id)
                    ->where('id', $itemData['id'])
                    ->firstOrFail();

                $physical = (float) $itemData['physical_stock'];
                $difference = round($physical - (float) $item->system_stock, 2);
                $diffValue = round($difference * (float) $item->unit_cost, 2);

                $item->update([
                    'physical_stock' => $physical,
                    'difference' => $difference,
                    'difference_value' => $diffValue,
                    'reason' => $itemData['reason'] ?? null,
                ]);

                $totalDiffValue += $diffValue;
            }

            $opname->update([
                'notes' => $validated['notes'] ?? $opname->notes,
                'total_difference_value' => round($totalDiffValue, 2),
            ]);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Draft stok opname berhasil disimpan.',
        ]);

        return back();
    }

    public function destroy(StockOpname $opname): RedirectResponse
    {
        if ($opname->status !== StockOpname::STATUS_DRAFT) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Opname yang sudah difinalisasi tidak dapat dihapus.',
            ]);

            return back();
        }

        DB::transaction(function () use ($opname): void {
            $opname->items()->delete();
            $opname->delete();
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Draft stok opname '.$opname->code.' berhasil dihapus.',
        ]);

        return back();
    }

    public function finalize(Request $request, StockOpname $opname, StockService $stockService): RedirectResponse
    {
        if ($opname->status !== StockOpname::STATUS_DRAFT) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Opname sudah difinalisasi sebelumnya.',
            ]);

            return back();
        }

        DB::transaction(function () use ($request, $opname, $stockService): void {
            $opname->load('items.product');

            $totalDiffValue = 0.0;
            foreach ($opname->items as $item) {
                $difference = round((float) $item->physical_stock - (float) $item->system_stock, 2);
                $totalDiffValue += round($difference * (float) $item->unit_cost, 2);

                if ($difference != 0.0) {
                    $stockService->adjustStock(
                        product: $item->product,
                        qtyChange: $difference,
                        type: StockMovement::TYPE_OPNAME,
                        unitCost: (float) $item->unit_cost,
                        referenceType: 'stock_opname',
                        referenceId: $opname->id,
                        notes: 'Opname '.$opname->code.($item->reason ? ': '.$item->reason : ''),
                        userId: $request->user()?->id,
                    );
                }
            }

            $opname->update([
                'status' => StockOpname::STATUS_FINALIZED,
                'total_difference_value' => round($totalDiffValue, 2),
                'finalized_at' => now(),
            ]);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Stok opname '.$opname->code.' berhasil diterapkan ke stok sistem.',
        ]);

        return back();
    }
}
