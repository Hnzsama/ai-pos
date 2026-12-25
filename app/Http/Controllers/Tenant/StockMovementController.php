<?php

namespace App\Http\Controllers\Tenant;

use App\Ai\Exceptions\AiRequestException;
use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StockMovement;
use App\Services\AiVisionService;
use App\Services\StockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class StockMovementController extends Controller
{
    public function index(Request $request): Response
    {
        $products = Product::query()
            ->with(['category', 'supplier'])
            ->where('type', Product::TYPE_PRODUCT)
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(fn (Product $p): array => [
                'id' => $p->id,
                'name' => $p->name,
                'sku' => $p->sku,
                'unit' => $p->unit,
                'stock' => (float) $p->stock,
                'min_stock' => (float) $p->min_stock,
                'cost_price' => (float) $p->cost_price,
                'selling_price' => (float) $p->selling_price,
                'category_name' => $p->category?->name,
                'supplier_name' => $p->supplier?->name,
                'image_url' => $p->image_path ? Storage::url($p->image_path) : null,
            ]);

        $recentMovements = StockMovement::query()
            ->with(['product', 'creator'])
            ->latest('id')
            ->limit(25)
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

        return Inertia::render('tenant/stock/index', [
            'products' => $products,
            'recentMovements' => $recentMovements,
            'initialMode' => $request->string('mode', 'stock_in')->value() === 'stock_out' ? 'stock_out' : 'stock_in',
            'preselectedProductId' => $request->integer('product_id') ?: null,
        ]);
    }

    public function analyze(Request $request, AiVisionService $visionService): JsonResponse
    {
        $validated = $request->validate([
            'mode' => ['required', 'in:stock_in,stock_out'],
            'image' => ['required', 'image', 'max:6144'],
        ]);

        $user = $request->user();
        $tenant = $user?->tenant;

        if ($user === null || $tenant === null) {
            return response()->json(['message' => 'Tenant tidak ditemukan.'], 403);
        }

        $file = $request->file('image');
        if ($file === null) {
            return response()->json(['message' => 'File gambar wajib diunggah.'], 422);
        }

        $binary = file_get_contents($file->getRealPath());
        if ($binary === false) {
            return response()->json(['message' => 'Gagal membaca file gambar.'], 422);
        }

        $mimeType = $file->getMimeType() ?: 'image/jpeg';
        $storedPath = $file->store('ai-scans', 'public');

        $catalogProducts = Product::query()
            ->where('type', Product::TYPE_PRODUCT)
            ->where('is_active', true)
            ->get();

        try {
            $items = $visionService->recognizeStockImage(
                tenant: $tenant,
                userId: $user->id,
                mode: $validated['mode'],
                imageBinary: $binary,
                mimeType: $mimeType,
                catalogProducts: $catalogProducts,
                storedImagePath: $storedPath !== false ? $storedPath : null,
            );

            return response()->json([
                'items' => $items,
                'provider' => $visionService->provider(),
            ]);
        } catch (AiRequestException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'items' => [],
            ], 502);
        }
    }

    public function store(Request $request, StockService $stockService): RedirectResponse
    {
        $validated = $request->validate([
            'mode' => ['required', 'in:stock_in,stock_out'],
            'used_ai' => ['boolean'],
            'cost_method' => ['nullable', 'in:keep,average,last'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['nullable', 'exists:products,id'],
            'items.*.is_new' => ['nullable', 'boolean'],
            'items.*.suggested_name' => ['nullable', 'string', 'max:150'],
            'items.*.suggested_unit' => ['nullable', 'string', 'max:40'],
            'items.*.selling_price' => ['nullable', 'numeric', 'min:0'],
            'items.*.qty' => ['required', 'numeric', 'gt:0'],
            'items.*.unit_cost' => ['nullable', 'numeric', 'min:0'],
        ]);

        try {
            DB::transaction(function () use ($request, $validated, $stockService): void {
                $user = $request->user();
                $tenant = $user?->tenant;
                $isStockIn = $validated['mode'] === StockMovement::TYPE_STOCK_IN;
                $costMethod = $validated['cost_method'] ?? 'average';

                foreach ($validated['items'] as $entry) {
                    $isNew = ! empty($entry['is_new']) && empty($entry['product_id']);
                    $unitCost = isset($entry['unit_cost']) ? (float) $entry['unit_cost'] : 0.0;

                    if ($isNew) {
                        $name = trim((string) ($entry['suggested_name'] ?? ''));
                        if ($name === '') {
                            throw new InvalidArgumentException('Nama barang baru wajib diisi.');
                        }
                        $unit = trim((string) ($entry['suggested_unit'] ?? 'pcs')) ?: 'pcs';
                        $sellingPrice = isset($entry['selling_price']) && (float) $entry['selling_price'] > 0
                            ? (float) $entry['selling_price']
                            : $unitCost;

                        $product = Product::query()->create([
                            'tenant_id' => $tenant?->id,
                            'type' => Product::TYPE_PRODUCT,
                            'name' => $name,
                            'unit' => $unit,
                            'cost_price' => $unitCost,
                            'selling_price' => $sellingPrice,
                            'stock' => 0,
                            'min_stock' => 5,
                            'is_active' => true,
                        ]);
                    } else {
                        if (empty($entry['product_id'])) {
                            throw new InvalidArgumentException('Pilih produk atau lengkapi nama barang baru.');
                        }
                        $product = Product::query()
                            ->where('id', $entry['product_id'])
                            ->where('type', Product::TYPE_PRODUCT)
                            ->firstOrFail();

                        if (! isset($entry['unit_cost'])) {
                            $unitCost = (float) $product->cost_price;
                        }
                    }

                    $qty = (float) $entry['qty'];

                    $stockService->adjustStock(
                        product: $product,
                        qtyChange: $isStockIn ? $qty : -$qty,
                        type: $validated['mode'],
                        unitCost: $unitCost,
                        referenceType: ! empty($validated['used_ai']) ? 'ai_scan' : 'manual',
                        referenceId: null,
                        notes: $validated['notes'] ?? ($isStockIn ? 'Barang masuk' : 'Barang keluar'),
                        userId: $user?->id,
                        costMethod: $isStockIn ? $costMethod : 'keep',
                    );
                }

                if (! empty($validated['used_ai']) && $tenant !== null) {
                    $sub = $tenant->activeSubscription()->lockForUpdate()->first();
                    if ($sub !== null && ! $sub->isUnlimitedAi()) {
                        $sub->increment('ai_quota_used');
                    }
                }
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
            'message' => $validated['mode'] === 'stock_in'
                ? 'Barang masuk berhasil disimpan dan stok diperbarui.'
                : 'Barang keluar berhasil disimpan dan stok diperbarui.',
        ]);

        return back();
    }
}
