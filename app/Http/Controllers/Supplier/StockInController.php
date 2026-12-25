<?php

namespace App\Http\Controllers\Supplier;

use App\Ai\Exceptions\AiRequestException;
use App\Http\Controllers\Controller;
use App\Models\AiScanLog;
use App\Models\SupplierCategory;
use App\Models\SupplierProduct;
use App\Models\Unit;
use App\Services\AiVisionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use InvalidArgumentException;

class StockInController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $products = $profile->products()
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(fn (SupplierProduct $p): array => [
                'id' => $p->id,
                'name' => $p->name,
                'sku' => $p->sku,
                'category_name' => $p->category_name,
                'unit' => $p->unit,
                'price' => (float) $p->price,
                'stock' => (int) $p->stock,
                'image_url' => $p->imageUrl(),
            ]);

        $recentScans = AiScanLog::withoutGlobalScopes()
            ->where('supplier_profile_id', $profile->id)
            ->latest('id')
            ->limit(10)
            ->get()
            ->map(fn (AiScanLog $log): array => [
                'id' => $log->id,
                'status' => $log->status,
                'provider' => $log->provider,
                'detected_count' => is_array($log->detected_items) ? count($log->detected_items) : 0,
                'processing_ms' => $log->processing_ms,
                'error_message' => $log->error_message,
                'created_at' => $log->created_at?->toIso8601String(),
            ]);

        return Inertia::render('supplier/stock-in/index', [
            'products' => $products,
            'units' => Unit::query()->active()->get(['id', 'code', 'name', 'description']),
            'categories' => SupplierCategory::query()->active()->get(['id', 'slug', 'name']),
            'recentScans' => $recentScans,
        ]);
    }

    public function analyze(Request $request, AiVisionService $visionService): JsonResponse
    {
        $validated = $request->validate([
            'mode' => ['nullable', 'in:stock_in,stock_out'],
            'image' => ['required', 'image', 'max:6144'],
        ]);

        $mode = ($validated['mode'] ?? 'stock_in') === 'stock_out' ? 'stock_out' : 'stock_in';

        $user = $request->user();
        $profile = $user?->supplierProfile;

        if ($user === null || $profile === null) {
            return response()->json(['message' => 'Profil supplier tidak ditemukan.'], 403);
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

        $catalogProducts = $profile->products()
            ->where('is_active', true)
            ->get();

        try {
            $items = $visionService->recognizeSupplierStockImage(
                supplierProfile: $profile,
                userId: $user->id,
                imageBinary: $binary,
                mimeType: $mimeType,
                catalogProducts: $catalogProducts,
                storedImagePath: $storedPath !== false ? $storedPath : null,
                mode: $mode,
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

    public function store(Request $request): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $validated = $request->validate([
            'mode' => ['nullable', 'in:stock_in,stock_out'],
            'used_ai' => ['nullable', 'boolean'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['nullable', 'integer'],
            'items.*.is_new' => ['nullable', 'boolean'],
            'items.*.suggested_name' => ['nullable', 'string', 'max:150'],
            'items.*.suggested_unit' => ['nullable', 'string', 'max:40'],
            'items.*.suggested_category' => ['nullable', 'string', 'max:100'],
            'items.*.price' => ['nullable', 'numeric', 'min:0'],
            'items.*.qty' => ['required', 'integer', 'min:1'],
        ]);

        $isStockOut = ($validated['mode'] ?? 'stock_in') === 'stock_out';

        try {
            $updatedCount = DB::transaction(function () use ($profile, $validated, $isStockOut): int {
                $count = 0;

                foreach ($validated['items'] as $entry) {
                    $qty = (int) $entry['qty'];
                    $isNew = ! $isStockOut && ! empty($entry['is_new']) && empty($entry['product_id']);

                    if ($isNew) {
                        $name = trim((string) ($entry['suggested_name'] ?? ''));
                        if ($name === '') {
                            throw new InvalidArgumentException('Nama produk baru wajib diisi.');
                        }

                        $unit = trim((string) ($entry['suggested_unit'] ?? 'pcs')) ?: 'pcs';
                        $category = trim((string) ($entry['suggested_category'] ?? '')) ?: $profile->supplier_type;
                        $price = isset($entry['price']) ? (float) $entry['price'] : 0.0;

                        $profile->products()->create([
                            'name' => $name,
                            'category_name' => $category,
                            'unit' => $unit,
                            'price' => $price,
                            'min_order_qty' => 1,
                            'stock' => $qty,
                            'is_active' => true,
                        ]);
                        $count++;

                        continue;
                    }

                    $productId = (int) ($entry['product_id'] ?? 0);
                    $product = $profile->products()->whereKey($productId)->lockForUpdate()->first();
                    if ($product === null) {
                        throw new InvalidArgumentException('Produk tidak ditemukan di katalog Anda.');
                    }

                    if ($isStockOut) {
                        if ($product->stock < $qty) {
                            throw new InvalidArgumentException("Stok {$product->name} tidak mencukupi (tersedia {$product->stock} {$product->unit}).");
                        }
                        $product->update([
                            'stock' => $product->stock - $qty,
                        ]);
                    } else {
                        $product->update([
                            'stock' => $product->stock + $qty,
                        ]);
                    }
                    $count++;
                }

                if (! empty($validated['used_ai'])) {
                    $sub = $profile->activeSubscription()->first();
                    if ($sub !== null && ! $sub->isUnlimitedAi()) {
                        $sub->increment('ai_quota_used');
                    }
                }

                return $count;
            });

            $modeLabel = $isStockOut ? 'Barang keluar' : 'Barang masuk';
            Inertia::flash('toast', [
                'type' => 'success',
                'message' => "{$modeLabel} berhasil dicatat ({$updatedCount} item diperbarui).",
            ]);
        } catch (InvalidArgumentException $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);
        }

        return back();
    }
}
