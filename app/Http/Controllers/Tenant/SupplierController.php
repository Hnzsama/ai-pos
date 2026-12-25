<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Supplier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SupplierController extends Controller
{
    public function index(Request $request): Response
    {
        $tenant = $request->user()?->tenant;
        $storeLat = $tenant?->latitude !== null ? (float) $tenant->latitude : null;
        $storeLng = $tenant?->longitude !== null ? (float) $tenant->longitude : null;

        $search = $request->string('search')->trim()->value();
        $supplierType = $request->string('supplier_type')->trim()->value();

        $suppliers = Supplier::query()
            ->with('supplierProfile')
            ->withCount('products')
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('pic_name', 'like', "%{$search}%")
                        ->orWhere('supplier_type', 'like', "%{$search}%");
                });
            })
            ->when($supplierType !== '', fn ($q) => $q->where('supplier_type', $supplierType))
            ->orderBy('name')
            ->get()
            ->map(fn (Supplier $s): array => [
                'id' => $s->id,
                'name' => $s->name,
                'pic_name' => $s->pic_name,
                'whatsapp' => $s->whatsapp,
                'formatted_whatsapp' => $s->formattedWhatsapp(),
                'supplier_type' => $s->supplier_type,
                'address' => $s->address,
                'latitude' => $s->latitude !== null ? (float) $s->latitude : null,
                'longitude' => $s->longitude !== null ? (float) $s->longitude : null,
                'distance_km' => $s->distanceKmFrom($storeLat, $storeLng),
                'notes' => $s->notes,
                'products_count' => $s->products_count,
                'is_registered' => $s->supplier_profile_id !== null,
                'midtrans_enabled' => $s->supplierProfile?->hasMidtransConfigured() ?? false,
            ]);

        $types = Supplier::query()
            ->whereNotNull('supplier_type')
            ->where('supplier_type', '!=', '')
            ->distinct()
            ->orderBy('supplier_type')
            ->pluck('supplier_type');

        return Inertia::render('tenant/suppliers/index', [
            'suppliers' => $suppliers,
            'supplierTypes' => $types,
            'storeLocation' => [
                'latitude' => $storeLat,
                'longitude' => $storeLng,
                'address' => $tenant?->address,
            ],
            'filters' => [
                'search' => $search,
                'supplier_type' => $supplierType,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'pic_name' => ['nullable', 'string', 'max:100'],
            'whatsapp' => ['required', 'string', 'max:30'],
            'supplier_type' => ['nullable', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:500'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        Supplier::query()->create([
            ...$validated,
            'latitude' => isset($validated['latitude']) && $validated['latitude'] !== '' ? (float) $validated['latitude'] : null,
            'longitude' => isset($validated['longitude']) && $validated['longitude'] !== '' ? (float) $validated['longitude'] : null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Supplier berhasil ditambahkan.',
        ]);

        return back();
    }

    public function update(Request $request, Supplier $supplier): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'pic_name' => ['nullable', 'string', 'max:100'],
            'whatsapp' => ['required', 'string', 'max:30'],
            'supplier_type' => ['nullable', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:500'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $supplier->update([
            ...$validated,
            'latitude' => isset($validated['latitude']) && $validated['latitude'] !== '' ? (float) $validated['latitude'] : null,
            'longitude' => isset($validated['longitude']) && $validated['longitude'] !== '' ? (float) $validated['longitude'] : null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Supplier berhasil diperbarui.',
        ]);

        return back();
    }

    public function destroy(Supplier $supplier): RedirectResponse
    {
        $supplier->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Supplier berhasil dihapus.',
        ]);

        return back();
    }
}
