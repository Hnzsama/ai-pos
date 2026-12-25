<?php

namespace App\Http\Controllers\Supplier;

use App\Http\Controllers\Controller;
use App\Models\SupplierCategory;
use App\Models\SupplierProduct;
use App\Models\Unit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $products = $profile->products()
            ->with('units')
            ->latest('id')
            ->get()
            ->map(fn (SupplierProduct $p): array => [
                'id' => $p->id,
                'name' => $p->name,
                'sku' => $p->sku,
                'category_name' => $p->category_name,
                'unit' => $p->unit,
                'unit_qty' => (int) ($p->unit_qty ?: 1),
                'unit_note' => $p->unit_note,
                'price' => (float) $p->price,
                'min_order_qty' => (int) $p->min_order_qty,
                'stock' => (int) $p->stock,
                'image_url' => $p->imageUrl(),
                'description' => $p->description,
                'is_active' => (bool) $p->is_active,
                'extra_units' => $p->units->map(fn ($u): array => [
                    'id' => $u->id,
                    'unit' => $u->unit,
                    'unit_qty' => (int) ($u->unit_qty ?: 1),
                    'unit_note' => $u->unit_note,
                    'price' => (float) $u->price,
                ])->values()->all(),
            ]);

        return Inertia::render('supplier/catalog/index', [
            'products' => $products,
            'units' => Unit::query()->active()->get(['id', 'code', 'name', 'description']),
            'categories' => SupplierCategory::query()->active()->get(['id', 'slug', 'name', 'description']),
            'lowStockThreshold' => SupplierProduct::LOW_STOCK_THRESHOLD,
            'initialTab' => $request->query('tab') === 'low_stock' ? 'low_stock' : 'all',
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'sku' => ['nullable', 'string', 'max:80'],
            'category_name' => ['nullable', 'string', 'max:100'],
            'unit' => ['required', 'string', 'max:40'],
            'unit_qty' => ['nullable', 'integer', 'min:1', 'max:100000'],
            'unit_note' => ['nullable', 'string', 'max:120'],
            'price' => ['required', 'numeric', 'min:0'],
            'min_order_qty' => ['required', 'integer', 'min:1'],
            'stock' => ['required', 'integer', 'min:0'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['nullable', 'boolean'],
            'image' => ['nullable', 'image', 'max:4096'],
            'extra_units' => ['nullable', 'string'],
        ]);

        $imagePath = $request->hasFile('image')
            ? $request->file('image')?->store('supplier-products', 'public')
            : null;

        $created = $profile->products()->create([
            'name' => $validated['name'],
            'sku' => $validated['sku'] ?? null,
            'category_name' => $validated['category_name'] ?? null,
            'unit' => $validated['unit'],
            'unit_qty' => max(1, (int) ($validated['unit_qty'] ?? 1)),
            'unit_note' => $validated['unit_note'] ?? null,
            'price' => $validated['price'],
            'min_order_qty' => $validated['min_order_qty'],
            'stock' => $validated['stock'],
            'description' => $validated['description'] ?? null,
            'is_active' => $request->boolean('is_active', true),
            'image_path' => $imagePath,
        ]);

        $this->syncExtraUnits($created, $validated['extra_units'] ?? null);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Produk grosir berhasil ditambahkan.',
        ]);

        return back();
    }

    public function update(Request $request, SupplierProduct $supplierProduct): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $supplierProduct->supplier_profile_id !== $profile->id, 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'sku' => ['nullable', 'string', 'max:80'],
            'category_name' => ['nullable', 'string', 'max:100'],
            'unit' => ['required', 'string', 'max:40'],
            'unit_qty' => ['nullable', 'integer', 'min:1', 'max:100000'],
            'unit_note' => ['nullable', 'string', 'max:120'],
            'price' => ['required', 'numeric', 'min:0'],
            'min_order_qty' => ['required', 'integer', 'min:1'],
            'stock' => ['required', 'integer', 'min:0'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['nullable', 'boolean'],
            'image' => ['nullable', 'image', 'max:4096'],
            'extra_units' => ['nullable', 'string'],
        ]);

        $imagePath = $supplierProduct->image_path;
        if ($request->hasFile('image')) {
            if ($imagePath !== null) {
                Storage::disk('public')->delete($imagePath);
            }
            $imagePath = $request->file('image')?->store('supplier-products', 'public');
        }

        $supplierProduct->update([
            'name' => $validated['name'],
            'sku' => $validated['sku'] ?? null,
            'category_name' => $validated['category_name'] ?? null,
            'unit' => $validated['unit'],
            'unit_qty' => max(1, (int) ($validated['unit_qty'] ?? 1)),
            'unit_note' => $validated['unit_note'] ?? null,
            'price' => $validated['price'],
            'min_order_qty' => $validated['min_order_qty'],
            'stock' => $validated['stock'],
            'description' => $validated['description'] ?? null,
            'is_active' => $request->boolean('is_active', true),
            'image_path' => $imagePath,
        ]);

        if ($request->exists('extra_units')) {
            $this->syncExtraUnits($supplierProduct, $validated['extra_units'] ?? null);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Produk grosir berhasil diperbarui.',
        ]);

        return back();
    }

    public function restock(Request $request, SupplierProduct $supplierProduct): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $supplierProduct->supplier_profile_id !== $profile->id, 403);

        $validated = $request->validate([
            'stock' => ['required', 'integer', 'min:0', 'max:999999'],
        ]);

        $supplierProduct->update([
            'stock' => $validated['stock'],
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Stok {$supplierProduct->name} diperbarui menjadi {$validated['stock']} {$supplierProduct->unit}.",
        ]);

        return back();
    }

    public function destroy(Request $request, SupplierProduct $supplierProduct): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $supplierProduct->supplier_profile_id !== $profile->id, 403);

        if ($supplierProduct->image_path !== null) {
            Storage::disk('public')->delete($supplierProduct->image_path);
        }

        $supplierProduct->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Produk grosir berhasil dihapus.',
        ]);

        return back();
    }

    private function syncExtraUnits(SupplierProduct $product, ?string $rawJson): void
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
            $unitQty = max(1, (int) ($row['unit_qty'] ?? 1));
            $price = max(0, (float) ($row['price'] ?? 0));
            if ($unitName === '') {
                continue;
            }

            $existingId = isset($row['id']) && is_numeric($row['id']) ? (int) $row['id'] : null;
            if ($existingId !== null) {
                $existing = $product->units()->where('id', $existingId)->first();
                if ($existing !== null) {
                    $existing->update([
                        'unit' => $unitName,
                        'unit_qty' => $unitQty,
                        'unit_note' => isset($row['unit_note']) && trim((string) $row['unit_note']) !== '' ? trim((string) $row['unit_note']) : null,
                        'price' => $price,
                    ]);
                    $keepIds[] = $existing->id;

                    continue;
                }
            }

            $created = $product->units()->create([
                'unit' => $unitName,
                'unit_qty' => $unitQty,
                'unit_note' => isset($row['unit_note']) && trim((string) $row['unit_note']) !== '' ? trim((string) $row['unit_note']) : null,
                'price' => $price,
            ]);
            $keepIds[] = $created->id;
        }

        $product->units()->whereNotIn('id', $keepIds)->delete();
    }
}
