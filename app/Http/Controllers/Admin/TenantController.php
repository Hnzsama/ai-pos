<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiScanLog;
use App\Models\Invoice;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\Transaction;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TenantController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->value();
        $status = $request->string('status')->trim()->value();
        $planFilter = $request->string('plan_type')->trim()->value();

        $allActiveSubs = Subscription::withoutGlobalScopes()
            ->with('plan')
            ->where('status', Subscription::STATUS_ACTIVE)
            ->whereNotNull('tenant_id')
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', now()))
            ->get();

        $paidTenantIds = $allActiveSubs
            ->filter(fn (Subscription $s): bool => (int) ($s->plan?->price ?? 0) > 0)
            ->pluck('tenant_id')
            ->unique()
            ->values();

        $tenants = Tenant::query()
            ->with(['activeSubscription.plan'])
            ->withCount(['products', 'transactions', 'aiScanLogs'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('owner_name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->when($status === 'active', fn ($q) => $q->where('is_active', true))
            ->when($status === 'suspended', fn ($q) => $q->where('is_active', false))
            ->when($planFilter === 'paid', fn ($q) => $q->whereIn('id', $paidTenantIds))
            ->when($planFilter === 'free', fn ($q) => $q->whereNotIn('id', $paidTenantIds))
            ->latest('id')
            ->paginate(15)
            ->withQueryString()
            ->through(function (Tenant $tenant): array {
                $sub = $tenant->activeSubscription;

                return [
                    'id' => $tenant->id,
                    'name' => $tenant->name,
                    'owner_name' => $tenant->owner_name,
                    'email' => $tenant->email,
                    'phone' => $tenant->phone,
                    'is_active' => $tenant->is_active,
                    'products_count' => $tenant->products_count,
                    'transactions_count' => $tenant->transactions_count,
                    'ai_scan_logs_count' => $tenant->ai_scan_logs_count,
                    'plan_name' => $sub?->plan?->name ?? 'Tanpa Paket',
                    'is_paid_plan' => (int) ($sub?->plan?->price ?? 0) > 0,
                    'ai_quota_limit' => $sub?->ai_quota_limit ?? 0,
                    'ai_quota_used' => $sub?->ai_quota_used ?? 0,
                    'ends_at' => $sub?->ends_at?->toIso8601String(),
                    'created_at' => $tenant->created_at?->toIso8601String(),
                ];
            });

        $totalTenants = Tenant::query()->count();
        $activeTenants = Tenant::query()->where('is_active', true)->count();
        $suspendedTenants = $totalTenants - $activeTenants;
        $paidCount = $paidTenantIds->count();

        return Inertia::render('admin/tenants/index', [
            'tenants' => $tenants,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'plan_type' => $planFilter,
            ],
            'summary' => [
                'total' => $totalTenants,
                'active' => $activeTenants,
                'suspended' => $suspendedTenants,
                'paid_ai' => $paidCount,
                'free_or_none' => max(0, $totalTenants - $paidCount),
                'total_products' => (int) Tenant::query()->withCount('products')->get()->sum('products_count'),
                'total_transactions' => (int) Tenant::query()->withCount('transactions')->get()->sum('transactions_count'),
                'total_ai_scans' => AiScanLog::withoutGlobalScopes()->whereNotNull('tenant_id')->count(),
            ],
            'plans' => Plan::query()->where('is_active', true)->orderBy('sort_order')->get(),
        ]);
    }

    public function show(Tenant $tenant): Response
    {
        $tenant->load(['users', 'activeSubscription.plan'])
            ->loadCount(['products', 'suppliers', 'transactions']);

        $subscriptions = Subscription::withoutGlobalScopes()
            ->where('tenant_id', $tenant->id)
            ->with(['plan', 'approver'])
            ->latest('id')
            ->get();

        $recentAiLogs = AiScanLog::withoutGlobalScopes()
            ->where('tenant_id', $tenant->id)
            ->with('user')
            ->latest('id')
            ->limit(20)
            ->get();

        $invoices = Invoice::withoutGlobalScopes()
            ->where('tenant_id', $tenant->id)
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

        $totalRevenue = (float) Transaction::withoutGlobalScopes()
            ->where('tenant_id', $tenant->id)
            ->where('status', Transaction::STATUS_COMPLETED)
            ->sum('total_amount');

        return Inertia::render('admin/tenants/show', [
            'tenant' => $tenant,
            'totalRevenue' => $totalRevenue,
            'subscriptions' => $subscriptions,
            'invoices' => $invoices,
            'recentAiLogs' => $recentAiLogs,
            'plans' => Plan::query()->where('is_active', true)->orderBy('sort_order')->get(),
        ]);
    }

    public function toggleStatus(Tenant $tenant): RedirectResponse
    {
        $tenant->is_active = ! $tenant->is_active;
        $tenant->save();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $tenant->is_active
                ? "Tenant {$tenant->name} berhasil diaktifkan kembali."
                : "Tenant {$tenant->name} berhasil dinonaktifkan (suspended).",
        ]);

        return back();
    }
}
