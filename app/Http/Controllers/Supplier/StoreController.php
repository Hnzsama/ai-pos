<?php

namespace App\Http\Controllers\Supplier;

use App\Http\Controllers\Controller;
use App\Models\PurchaseOrder;
use App\Models\SupplierStore;
use App\Models\Tenant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StoreController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $linkedTenantIds = $profile->linkedSuppliers()->pluck('tenant_id');
        $orderedTenantIds = $profile->purchaseOrders()->pluck('tenant_id');
        $tenantIds = $linkedTenantIds->merge($orderedTenantIds)->unique()->values();

        $poByTenant = $profile->purchaseOrders()
            ->latest('id')
            ->get()
            ->groupBy('tenant_id');

        $registeredStores = Tenant::query()
            ->whereIn('id', $tenantIds)
            ->orderBy('name')
            ->get()
            ->map(function (Tenant $tenant) use ($profile, $poByTenant): array {
                $orders = $poByTenant->get($tenant->id, collect());
                $validOrders = $orders->where('status', '!=', PurchaseOrder::STATUS_CANCELLED);
                $unpaidAmount = (float) $validOrders
                    ->where('payment_status', PurchaseOrder::PAYMENT_UNPAID)
                    ->sum('total_amount');

                $rawPhone = preg_replace('/\D+/', '', (string) $tenant->phone) ?? '';
                $formattedWa = str_starts_with($rawPhone, '0') ? '62'.substr($rawPhone, 1) : $rawPhone;

                $lastOrder = $validOrders->sortByDesc('id')->first() ?? $orders->sortByDesc('id')->first();

                return [
                    'key' => 'tenant-'.$tenant->id,
                    'id' => $tenant->id,
                    'manual_store_id' => null,
                    'is_registered' => true,
                    'name' => $tenant->name,
                    'owner_name' => $tenant->owner_name,
                    'phone' => $tenant->phone,
                    'whatsapp' => $formattedWa !== '' ? $formattedWa : null,
                    'address' => $tenant->address,
                    'latitude' => $tenant->latitude,
                    'longitude' => $tenant->longitude,
                    'distance_km' => $profile->distanceKmFrom($tenant->latitude, $tenant->longitude),
                    'notes' => null,
                    'orders_count' => $validOrders->count(),
                    'completed_orders_count' => $orders->where('status', PurchaseOrder::STATUS_RECEIVED)->count(),
                    'total_spent' => (float) $validOrders->sum('total_amount'),
                    'unpaid_amount' => $unpaidAmount,
                    'has_purchased' => $validOrders->isNotEmpty(),
                    'last_order_at' => $lastOrder?->created_at?->toIso8601String(),
                    'recent_orders' => $orders->take(5)->map(fn (PurchaseOrder $o): array => [
                        'id' => $o->id,
                        'order_number' => $o->order_number,
                        'status' => $o->status,
                        'payment_status' => $o->payment_status,
                        'total_amount' => (float) $o->total_amount,
                        'created_at' => $o->created_at?->toIso8601String(),
                    ])->values()->all(),
                ];
            });

        $manualStores = $profile->manualStores()
            ->orderBy('name')
            ->get()
            ->map(fn (SupplierStore $store): array => [
                'key' => 'manual-'.$store->id,
                'id' => $store->id,
                'manual_store_id' => $store->id,
                'is_registered' => false,
                'name' => $store->name,
                'owner_name' => $store->owner_name,
                'phone' => $store->whatsapp,
                'whatsapp' => $store->formattedWhatsapp() !== '' ? $store->formattedWhatsapp() : null,
                'address' => $store->address,
                'latitude' => $store->latitude,
                'longitude' => $store->longitude,
                'distance_km' => $profile->distanceKmFrom($store->latitude, $store->longitude),
                'notes' => $store->notes,
                'orders_count' => 0,
                'completed_orders_count' => 0,
                'total_spent' => 0.0,
                'unpaid_amount' => 0.0,
                'has_purchased' => false,
                'last_order_at' => null,
                'recent_orders' => [],
            ]);

        $stores = $registeredStores->concat($manualStores)->sortBy('name')->values();

        return Inertia::render('supplier/stores/index', [
            'stores' => $stores,
            'hasSupplierLocation' => $profile->latitude !== null && $profile->longitude !== null,
            'supplierLocation' => [
                'latitude' => $profile->latitude,
                'longitude' => $profile->longitude,
                'address' => $profile->address,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'owner_name' => ['nullable', 'string', 'max:100'],
            'whatsapp' => ['required', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $profile->manualStores()->create([
            'name' => $validated['name'],
            'owner_name' => $validated['owner_name'] ?? null,
            'whatsapp' => $validated['whatsapp'],
            'address' => $validated['address'] ?? null,
            'latitude' => isset($validated['latitude']) && $validated['latitude'] !== '' ? (float) $validated['latitude'] : null,
            'longitude' => isset($validated['longitude']) && $validated['longitude'] !== '' ? (float) $validated['longitude'] : null,
            'notes' => $validated['notes'] ?? null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Toko manual berhasil ditambahkan. Hubungi toko langsung lewat WhatsApp.',
        ]);

        return back();
    }

    public function update(Request $request, SupplierStore $supplierStore): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $supplierStore->supplier_profile_id !== $profile->id, 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'owner_name' => ['nullable', 'string', 'max:100'],
            'whatsapp' => ['required', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:500'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $supplierStore->update([
            'name' => $validated['name'],
            'owner_name' => $validated['owner_name'] ?? null,
            'whatsapp' => $validated['whatsapp'],
            'address' => $validated['address'] ?? null,
            'latitude' => isset($validated['latitude']) && $validated['latitude'] !== '' ? (float) $validated['latitude'] : null,
            'longitude' => isset($validated['longitude']) && $validated['longitude'] !== '' ? (float) $validated['longitude'] : null,
            'notes' => $validated['notes'] ?? null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Data toko manual berhasil diperbarui.',
        ]);

        return back();
    }

    public function destroy(Request $request, SupplierStore $supplierStore): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $supplierStore->supplier_profile_id !== $profile->id, 403);

        $supplierStore->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Toko manual berhasil dihapus.',
        ]);

        return back();
    }
}
