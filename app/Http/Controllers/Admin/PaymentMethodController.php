<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\PaymentMethod;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PaymentMethodController extends Controller
{
    public function index(): Response
    {
        $usage = Invoice::withoutGlobalScopes()
            ->where('status', Invoice::STATUS_PAID)
            ->whereNotNull('payment_method_code')
            ->get(['payment_method_code', 'amount', 'admin_fee'])
            ->groupBy('payment_method_code')
            ->map(fn ($group): array => [
                'count' => $group->count(),
                'total' => (int) $group->sum('amount'),
                'admin_fee' => (int) $group->sum('admin_fee'),
            ]);

        $methods = PaymentMethod::query()
            ->platform()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get(['id', 'code', 'name', 'group', 'fee_type', 'fee_value', 'is_active', 'sort_order'])
            ->map(function (PaymentMethod $m) use ($usage): array {
                $stats = $usage[$m->code] ?? ['count' => 0, 'total' => 0, 'admin_fee' => 0];

                return [
                    'id' => $m->id,
                    'code' => $m->code,
                    'name' => $m->name,
                    'group' => $m->group,
                    'fee_type' => $m->fee_type,
                    'fee_value' => (float) $m->fee_value,
                    'is_active' => (bool) $m->is_active,
                    'sort_order' => (int) $m->sort_order,
                    'paid_count' => $stats['count'],
                    'paid_total' => $stats['total'],
                    'paid_admin_fee' => $stats['admin_fee'],
                ];
            });

        return Inertia::render('admin/payment-methods/index', [
            'methods' => $methods,
            'summary' => [
                'total' => $methods->count(),
                'active' => $methods->where('is_active', true)->count(),
                'inactive' => $methods->where('is_active', false)->count(),
                'va_count' => $methods->where('group', 'va')->count(),
                'qris_count' => $methods->where('group', 'qris')->count(),
                'ewallet_count' => $methods->where('group', 'ewallet')->count(),
                'cstore_count' => $methods->where('group', 'cstore')->count(),
                'total_admin_collected' => (int) $methods->sum('paid_admin_fee'),
            ],
        ]);
    }

    public function update(Request $request, PaymentMethod $paymentMethod): RedirectResponse
    {
        abort_if($paymentMethod->supplier_profile_id !== null, 403);

        $validated = $request->validate([
            'fee_type' => ['required', 'in:fixed,percent'],
            'fee_value' => ['required', 'numeric', 'min:0'],
            'is_active' => ['required', 'boolean'],
        ]);

        $paymentMethod->update($validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Metode {$paymentMethod->name} berhasil diperbarui.",
        ]);

        return back();
    }
}
