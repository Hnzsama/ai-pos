<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Plan;
use App\Models\Subscription;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PlanController extends Controller
{
    public function index(): Response
    {
        $activeSubsByPlan = Subscription::withoutGlobalScopes()
            ->where('status', Subscription::STATUS_ACTIVE)
            ->where(function ($q): void {
                $q->whereNull('ends_at')->orWhere('ends_at', '>', now());
            })
            ->get(['plan_id'])
            ->countBy('plan_id');

        $revenueByPlan = Invoice::withoutGlobalScopes()
            ->where('status', Invoice::STATUS_PAID)
            ->get(['plan_id', 'amount'])
            ->groupBy('plan_id')
            ->map(fn ($group): int => (int) $group->sum('amount'));

        $plans = Plan::query()
            ->withCount('subscriptions')
            ->orderBy('target_role')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(function (Plan $plan) use ($activeSubsByPlan, $revenueByPlan): array {
                $activeCount = (int) ($activeSubsByPlan[$plan->id] ?? 0);

                return [
                    'id' => $plan->id,
                    'name' => $plan->name,
                    'slug' => $plan->slug,
                    'target_role' => $plan->target_role ?? Plan::ROLE_TENANT,
                    'description' => $plan->description,
                    'price' => (int) $plan->price,
                    'duration_days' => (int) $plan->duration_days,
                    'ai_quota' => (int) $plan->ai_quota,
                    'features' => $plan->features ?? [],
                    'is_active' => (bool) $plan->is_active,
                    'sort_order' => (int) $plan->sort_order,
                    'subscriptions_count' => (int) $plan->subscriptions_count,
                    'active_subscriptions_count' => $activeCount,
                    'paid_revenue' => (int) ($revenueByPlan[$plan->id] ?? 0),
                ];
            });

        $totalMrr = (int) $plans->sum(fn (array $p): int => $p['price'] * $p['active_subscriptions_count']);

        return Inertia::render('admin/plans/index', [
            'plans' => $plans,
            'summary' => [
                'total_plans' => $plans->count(),
                'active_plans' => $plans->where('is_active', true)->count(),
                'tenant_plans' => $plans->where('target_role', Plan::ROLE_TENANT)->count(),
                'supplier_plans' => $plans->where('target_role', Plan::ROLE_SUPPLIER)->count(),
                'total_active_subs' => (int) $plans->sum('active_subscriptions_count'),
                'total_mrr' => $totalMrr,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'target_role' => ['required', Rule::in([Plan::ROLE_TENANT, Plan::ROLE_SUPPLIER])],
            'description' => ['nullable', 'string', 'max:500'],
            'price' => ['required', 'integer', 'min:0'],
            'duration_days' => ['required', 'integer', 'min:1', 'max:3650'],
            'ai_quota' => ['required', 'integer', 'min:-1'],
            'features' => ['nullable', 'array'],
            'features.*' => ['string', 'max:200'],
            'is_active' => ['boolean'],
            'sort_order' => ['integer', 'min:0'],
        ]);

        $slug = Str::slug($validated['name']);
        if (Plan::query()->where('slug', $slug)->exists()) {
            $slug .= '-'.Str::lower(Str::random(4));
        }

        Plan::query()->create([
            'name' => $validated['name'],
            'slug' => $slug,
            'target_role' => $validated['target_role'],
            'description' => $validated['description'] ?? null,
            'price' => $validated['price'],
            'duration_days' => $validated['duration_days'],
            'ai_quota' => $validated['ai_quota'],
            'features' => array_values(array_filter($validated['features'] ?? [])),
            'is_active' => $validated['is_active'] ?? true,
            'sort_order' => $validated['sort_order'] ?? 0,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Paket langganan berhasil ditambahkan.',
        ]);

        return back();
    }

    public function update(Request $request, Plan $plan): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'target_role' => ['required', Rule::in([Plan::ROLE_TENANT, Plan::ROLE_SUPPLIER])],
            'description' => ['nullable', 'string', 'max:500'],
            'price' => ['required', 'integer', 'min:0'],
            'duration_days' => ['required', 'integer', 'min:1', 'max:3650'],
            'ai_quota' => ['required', 'integer', 'min:-1'],
            'features' => ['nullable', 'array'],
            'features.*' => ['string', 'max:200'],
            'is_active' => ['boolean'],
            'sort_order' => ['integer', 'min:0'],
        ]);

        $plan->update([
            'name' => $validated['name'],
            'target_role' => $validated['target_role'],
            'description' => $validated['description'] ?? null,
            'price' => $validated['price'],
            'duration_days' => $validated['duration_days'],
            'ai_quota' => $validated['ai_quota'],
            'features' => array_values(array_filter($validated['features'] ?? [])),
            'is_active' => $validated['is_active'] ?? true,
            'sort_order' => $validated['sort_order'] ?? 0,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Paket langganan berhasil diperbarui.',
        ]);

        return back();
    }

    public function destroy(Plan $plan): RedirectResponse
    {
        if ($plan->subscriptions()->exists()) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Paket tidak dapat dihapus karena masih digunakan. Nonaktifkan saja.',
            ]);

            return back();
        }

        $plan->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Paket langganan berhasil dihapus.',
        ]);

        return back();
    }
}
