<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\Supplier;
use App\Models\Unit;
use App\Services\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->value();
        $type = $request->string('type')->trim()->value();
        $categoryId = $request->integer('category_id');
        $lowStockOnly = $request->boolean('low_stock');

        $products = Product::query()
            ->with(['category', 'supplier', 'units'])
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%");
                });
            })
            ->when(in_array($type, [Product::TYPE_PRODUCT, Product::TYPE_SERVICE], true), fn ($q) => $q->where('type', $type))
            ->when($categoryId > 0, fn ($q) => $q->where('category_id', $categoryId))
            ->when($lowStockOnly, fn ($q) => $q->where('type', Product::TYPE_PRODUCT)->whereColumn('stock', '<=', 'min_stock'))
            ->orderBy('name')
            ->get()
            ->map(fn (Product $p): array => [
                'id' => $p->id,
                'category_id' => $p->category_id,
                'category_name' => $p->category?->name,
                'supplier_id' => $p->supplier_id,
                'supplier_name' => $p->supplier?->name,
                'supplier_whatsapp' => $p->supplier?->formattedWhatsapp(),
                'type' => $p->type,
                'name' => $p->name,
                'sku' => $p->sku,
                'unit' => $p->unit,
                'cost_price' => (float) $p->cost_price,
                'selling_price' => (float) $p->selling_price,
                'margin_amount' => $p->marginAmount(),
                'margin_percent' => $p->marginPercent(),
                'stock' => (float) $p->stock,
                'min_stock' => (float) $p->min_stock,
                'is_low_stock' => $p->isLowStock(),
                'image_url' => $p->image_path ? Storage::url($p->image_path) : null,
                'is_active' => $p->is_active,
                'extra_units' => $p->units->map(fn ($u): array => [
                    'id' => $u->id,
                    'unit' => $u->unit,
                    'conversion_qty' => (float) $u->conversion_qty,
                    'selling_price' => (float) $u->selling_price,
                    'sku' => $u->sku,
                ])->values()->all(),
            ]);

        return Inertia::render('tenant/products/index', [
            'products' => $products,
            'categories' => Category::query()->orderBy('name')->get(['id', 'name']),
            'suppliers' => Supplier::query()->orderBy('name')->get(['id', 'name', 'supplier_type']),
            'units' => Unit::query()->active()->get(['id', 'code', 'name', 'description']),
            'filters' => [
                'search' => $search,
                'type' => $type,
                'category_id' => $categoryId > 0 ? (string) $categoryId : '',
                'low_stock' => $lowStockOnly,
            ],
        ]);
    }

    public function store(Request $request, StockService $stockService): RedirectResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'in:product,service'],
            'name' => ['required', 'string', 'max:150'],
            'sku' => ['nullable', 'string', 'max:100'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'supplier_id' => ['nullable', 'exists:suppliers,id'],
            'unit' => ['required', 'string', 'max:40'],
            'cost_price' => ['required', 'numeric', 'min:0'],
            'selling_price' => ['required', 'numeric', 'min:0'],
            'stock' => ['nullable', 'numeric', 'min:0'],
            'min_stock' => ['nullable', 'numeric', 'min:0'],
            'image' => ['nullable', 'image', 'max:4096'],
            'is_active' => ['boolean'],
            'extra_units' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($request, $validated, $stockService): void {
            $imagePath = $request->hasFile('image')
                ? $request->file('image')?->store('products', 'public')
                : null;

            $initialStock = $validated['type'] === Product::TYPE_PRODUCT
                ? (float) ($validated['stock'] ?? 0)
                : 0.0;

            $product = Product::query()->create([
                'type' => $validated['type'],
                'name' => $validated['name'],
                'sku' => $validated['sku'] ?? null,
                'category_id' => $validated['category_id'] ?? null,
                'supplier_id' => $validated['supplier_id'] ?? null,
                'unit' => $validated['unit'],
                'cost_price' => (float) $validated['cost_price'],
                'selling_price' => (float) $validated['selling_price'],
                'stock' => 0,
                'min_stock' => $validated['type'] === Product::TYPE_PRODUCT ? (float) ($validated['min_stock'] ?? 0) : 0,
                'image_path' => $imagePath,
                'is_active' => $validated['is_active'] ?? true,
            ]);

            if ($product->isProduct() && $initialStock > 0) {
                $stockService->adjustStock(
                    product: $product,
                    qtyChange: $initialStock,
                    type: StockMovement::TYPE_STOCK_IN,
                    unitCost: (float) $validated['cost_price'],
                    referenceType: 'initial_stock',
                    referenceId: $product->id,
                    notes: 'Stok awal saat tambah produk',
                    userId: $request->user()?->id,
                );
            }

            $this->syncExtraUnits($product, $validated['extra_units'] ?? null);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Produk / jasa berhasil ditambahkan.',
        ]);

        return back();
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'in:product,service'],
            'name' => ['required', 'string', 'max:150'],
            'sku' => ['nullable', 'string', 'max:100'],
            'category_id' => ['nullable', 'exists:categories,id'],
            'supplier_id' => ['nullable', 'exists:suppliers,id'],
            'unit' => ['required', 'string', 'max:40'],
            'cost_price' => ['required', 'numeric', 'min:0'],
            'selling_price' => ['required', 'numeric', 'min:0'],
            'min_stock' => ['nullable', 'numeric', 'min:0'],
            'image' => ['nullable', 'image', 'max:4096'],
            'is_active' => ['boolean'],
            'extra_units' => ['nullable', 'string'],
        ]);

        $imagePath = $product->image_path;
        if ($request->hasFile('image')) {
            if ($imagePath !== null) {
                Storage::disk('public')->delete($imagePath);
            }
            $imagePath = $request->file('image')?->store('products', 'public');
        }

        $product->update([
            'type' => $validated['type'],
            'name' => $validated['name'],
            'sku' => $validated['sku'] ?? null,
            'category_id' => $validated['category_id'] ?? null,
            'supplier_id' => $validated['supplier_id'] ?? null,
            'unit' => $validated['unit'],
            'cost_price' => (float) $validated['cost_price'],
            'selling_price' => (float) $validated['selling_price'],
            'min_stock' => $validated['type'] === Product::TYPE_PRODUCT ? (float) ($validated['min_stock'] ?? 0) : 0,
            'stock' => $validated['type'] === Product::TYPE_SERVICE ? 0 : $product->stock,
            'image_path' => $imagePath,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        if ($request->exists('extra_units')) {
            $this->syncExtraUnits($product, $validated['extra_units'] ?? null);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Produk / jasa berhasil diperbarui.',
        ]);

        return back();
    }

    public function destroy(Product $product): RedirectResponse
    {
        $product->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Produk / jasa berhasil dihapus.',
        ]);

        return back();
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:80'],
        ]);

        Category::query()->firstOrCreate([
            'tenant_id' => $request->user()?->tenant_id,
            'name' => trim($validated['name']),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Kategori berhasil ditambahkan.',
        ]);

        return back();
    }

    private function syncExtraUnits(Product $product, ?string $rawJson): void
    {
        if ($rawJson === null) {
            return;
        }

        $decoded = json_decode($rawJson, true);
        if (! is_array($decoded)) {
            return;
        }

        $keepIds = [];
        foreach ($decoded as $row) {
            if (! is_array($row)) {
                continue;
            }
            $unitName = trim((string) ($row['unit'] ?? ''));
            $conversion = (float) ($row['conversion_qty'] ?? 0);
            $price = (float) ($row['selling_price'] ?? 0);
            if ($unitName === '' || $conversion <= 0) {
                continue;
            }

            $existingId = isset($row['id']) && is_numeric($row['id']) ? (int) $row['id'] : null;
            if ($existingId !== null) {
                $existing = $product->units()->where('id', $existingId)->first();
                if ($existing !== null) {
                    $existing->update([
                        'unit' => $unitName,
                        'conversion_qty' => $conversion,
                        'selling_price' => max(0, $price),
                        'sku' => isset($row['sku']) && trim((string) $row['sku']) !== '' ? trim((string) $row['sku']) : null,
                    ]);
                    $keepIds[] = $existing->id;

                    continue;
                }
            }

            $created = $product->units()->create([
                'unit' => $unitName,
                'conversion_qty' => $conversion,
                'selling_price' => max(0, $price),
                'sku' => isset($row['sku']) && trim((string) $row['sku']) !== '' ? trim((string) $row['sku']) : null,
            ]);
            $keepIds[] = $created->id;
        }

        $product->units()->whereNotIn('id', $keepIds)->delete();
    }
}
