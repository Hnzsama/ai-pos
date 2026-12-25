<?php

namespace App\Http\Controllers\Supplier;

use App\Http\Controllers\Controller;
use App\Models\PaymentMethod;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PaymentMethodController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $configured = $profile->hasMidtransConfigured();

        if ($configured && ! PaymentMethod::query()->where('supplier_profile_id', $profile->id)->exists()) {
            $platformMethods = PaymentMethod::query()->platform()->get();
            foreach ($platformMethods as $pm) {
                PaymentMethod::query()->create([
                    'supplier_profile_id' => $profile->id,
                    'code' => $pm->code,
                    'name' => $pm->name,
                    'group' => $pm->group,
                    'fee_type' => $pm->fee_type,
                    'fee_value' => $pm->fee_value,
                    'is_active' => $pm->is_active,
                    'sort_order' => $pm->sort_order,
                ]);
            }
        }

        $methods = $configured
            ? PaymentMethod::query()
                ->where('supplier_profile_id', $profile->id)
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get(['id', 'code', 'name', 'group', 'fee_type', 'fee_value', 'is_active', 'sort_order'])
                ->map(fn (PaymentMethod $m): array => [
                    'id' => $m->id,
                    'code' => $m->code,
                    'name' => $m->name,
                    'group' => $m->group,
                    'fee_type' => $m->fee_type,
                    'fee_value' => (float) $m->fee_value,
                    'is_active' => (bool) $m->is_active,
                    'sort_order' => (int) $m->sort_order,
                ])
            : collect();

        return Inertia::render('supplier/payment-methods/index', [
            'midtransConfigured' => $configured,
            'midtransIsProduction' => (bool) $profile->midtrans_is_production,
            'methods' => $methods,
            'summary' => [
                'total' => $methods->count(),
                'active' => $methods->where('is_active', true)->count(),
                'va_count' => $methods->where('group', 'va')->count(),
                'qris_count' => $methods->where('group', 'qris')->count(),
                'ewallet_count' => $methods->where('group', 'ewallet')->count(),
                'cstore_count' => $methods->where('group', 'cstore')->count(),
            ],
        ]);
    }

    public function update(Request $request, PaymentMethod $paymentMethod): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $paymentMethod->supplier_profile_id !== $profile->id, 403);

        if (! $profile->hasMidtransConfigured()) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Aktifkan dan simpan konfigurasi Midtrans terlebih dahulu.',
            ]);

            return back();
        }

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
