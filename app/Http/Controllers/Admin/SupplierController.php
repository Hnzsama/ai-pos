<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\PurchaseOrder;
use App\Models\Subscription;
use App\Models\SupplierProduct;
use App\Models\SupplierProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SupplierController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->string('status', 'all')->value();
        $planFilter = $request->string('plan_type', 'all')->value();

        $allActiveSubs = Subscription::withoutGlobalScopes()
            ->with('plan')
            ->where('status', Subscription::STATUS_ACTIVE)
            ->whereNotNull('supplier_profile_id')
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', now()))
            ->get();

        $paidSupplierIds = $allActiveSubs
            ->filter(fn (Subscription $s): bool => (int) ($s->plan?->price ?? 0) > 0)
            ->pluck('supplier_profile_id')
            ->unique()
            ->values();

        $suppliers = SupplierProfile::query()
            ->with(['activeSubscription.plan', 'users' => fn ($q) => $q->limit(1)])
            ->withCount(['products', 'purchaseOrders'])
            ->when($status === 'active', fn ($q) => $q->where('is_active', true))
            ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->when($planFilter === 'paid', fn ($q) => $q->whereIn('id', $paidSupplierIds))
            ->when($planFilter === 'free', fn ($q) => $q->whereNotIn('id', $paidSupplierIds))
            ->latest('id')
            ->get()
            ->map(function (SupplierProfile $sp): array {
                $sub = $sp->activeSubscription;

                return [
                    'id' => $sp->id,
                    'name' => $sp->name,
                    'pic_name' => $sp->pic_name,
                    'email' => $sp->email ?? $sp->users->first()?->email,
                    'whatsapp' => $sp->whatsapp,
                    'supplier_type' => $sp->supplier_type,
                    'products_count' => $sp->products_count,
                    'orders_count' => $sp->purchase_orders_count,
                    'plan_name' => $sub?->plan?->name ?? 'Tanpa Paket',
                    'is_paid_plan' => (int) ($sub?->plan?->price ?? 0) > 0,
                    'midtrans_enabled' => $sp->hasMidtransConfigured(),
                    'is_active' => (bool) $sp->is_active,
                    'created_at' => $sp->created_at?->toIso8601String(),
                ];
            });

        $totalSuppliers = SupplierProfile::query()->count();
        $activeSuppliers = SupplierProfile::query()->where('is_active', true)->count();
        $paidCount = $paidSupplierIds->count();

        return Inertia::render('admin/suppliers/index', [
            'suppliers' => $suppliers,
            'filters' => [
                'status' => $status,
                'plan_type' => $planFilter,
            ],
            'summary' => [
                'total' => $totalSuppliers,
                'active' => $activeSuppliers,
                'inactive' => $totalSuppliers - $activeSuppliers,
                'paid_ai' => $paidCount,
                'free_or_none' => max(0, $totalSuppliers - $paidCount),
                'total_products' => SupplierProduct::query()->count(),
                'total_orders' => PurchaseOrder::query()->count(),
                'midtrans_enabled_count' => SupplierProfile::query()->where('midtrans_enabled', true)->count(),
            ],
        ]);
    }

    public function show(SupplierProfile $supplierProfile): Response
    {
        $supplierProfile->load(['users', 'activeSubscription.plan', 'shippingRates'])
            ->loadCount(['products', 'purchaseOrders']);

        $subscriptions = Subscription::withoutGlobalScopes()
            ->where('supplier_profile_id', $supplierProfile->id)
            ->with(['plan', 'approver'])
            ->latest('id')
            ->get();

        $invoices = Invoice::withoutGlobalScopes()
            ->where('supplier_profile_id', $supplierProfile->id)
            ->with('plan')
            ->latest('id')
            ->get()
            ->map(fn (Invoice $inv): array => [
                'id' => $inv->id,
                'invoice_number' => $inv->invoice_number,
                'plan_name' => $inv->plan?->name ?? 'Paket',
                'amount' => (int) $inv->amount,
                'admin_fee' => (int) $inv->admin_fee,
                'status' => $inv->status,
                'paid_at' => $inv->paid_at?->toIso8601String(),
                'created_at' => $inv->created_at?->toIso8601String(),
            ]);

        $totalPoValue = (float) PurchaseOrder::query()
            ->where('supplier_profile_id', $supplierProfile->id)
            ->where('status', '!=', PurchaseOrder::STATUS_CANCELLED)
            ->sum('total_amount');

        return Inertia::render('admin/suppliers/show', [
            'supplier' => [
                'id' => $supplierProfile->id,
                'name' => $supplierProfile->name,
                'pic_name' => $supplierProfile->pic_name,
                'email' => $supplierProfile->email,
                'whatsapp' => $supplierProfile->whatsapp,
                'supplier_type' => $supplierProfile->supplier_type,
                'address' => $supplierProfile->address,
                'bank_name' => $supplierProfile->bank_name,
                'bank_account' => $supplierProfile->bank_account,
                'bank_holder' => $supplierProfile->bank_holder,
                'midtrans_enabled' => $supplierProfile->hasMidtransConfigured(),
                'midtrans_is_production' => (bool) $supplierProfile->midtrans_is_production,
                'is_active' => (bool) $supplierProfile->is_active,
                'products_count' => $supplierProfile->products_count,
                'orders_count' => $supplierProfile->purchase_orders_count,
                'total_po_value' => $totalPoValue,
                'active_plan_name' => $supplierProfile->activeSubscription?->plan?->name ?? 'Tanpa Paket',
                'active_plan_ends_at' => $supplierProfile->activeSubscription?->ends_at?->toIso8601String(),
                'created_at' => $supplierProfile->created_at?->toIso8601String(),
                'users' => $supplierProfile->users->map(fn ($u): array => [
                    'id' => $u->id,
                    'name' => $u->name,
                    'email' => $u->email,
                    'is_active' => (bool) $u->is_active,
                ])->values()->all(),
                'shipping_rates' => $supplierProfile->shippingRates->map(fn ($r): array => [
                    'id' => $r->id,
                    'label' => $r->label,
                    'min_km' => (float) $r->min_km,
                    'max_km' => $r->max_km !== null ? (float) $r->max_km : null,
                    'price' => (float) $r->price,
                ])->values()->all(),
            ],
            'subscriptions' => $subscriptions,
            'invoices' => $invoices,
        ]);
    }

    public function toggleStatus(SupplierProfile $supplierProfile): RedirectResponse
    {
        $supplierProfile->update(['is_active' => ! $supplierProfile->is_active]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $supplierProfile->is_active
                ? "Supplier {$supplierProfile->name} diaktifkan."
                : "Supplier {$supplierProfile->name} disuspend.",
        ]);

        return back();
    }
}
