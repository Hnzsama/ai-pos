<?php

namespace App\Http\Controllers\Supplier;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ProfileSettingsController extends Controller
{
    public function edit(Request $request): Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $shippingRates = $profile->shippingRates()
            ->get()
            ->map(fn ($rate): array => [
                'id' => $rate->id,
                'min_km' => (float) $rate->min_km,
                'max_km' => $rate->max_km !== null ? (float) $rate->max_km : null,
                'price' => (int) $rate->price,
                'label' => $rate->label,
            ])
            ->values();

        return Inertia::render('supplier/settings/profile', [
            'profile' => [
                'name' => $profile->name,
                'pic_name' => $profile->pic_name,
                'whatsapp' => $profile->whatsapp,
                'email' => $profile->email,
                'supplier_type' => $profile->supplier_type,
                'address' => $profile->address,
                'latitude' => $profile->latitude,
                'longitude' => $profile->longitude,
                'bank_name' => $profile->bank_name,
                'bank_account' => $profile->bank_account,
                'bank_holder' => $profile->bank_holder,
                'midtrans_enabled' => (bool) $profile->midtrans_enabled,
                'midtrans_is_production' => (bool) $profile->midtrans_is_production,
                'midtrans_client_key' => $profile->midtrans_client_key,
                'has_midtrans_server_key' => is_string($profile->midtrans_server_key) && $profile->midtrans_server_key !== '',
                'notes' => $profile->notes,
            ],
            'shippingRates' => $shippingRates,
            'webhookUrl' => route('webhooks.midtrans'),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'pic_name' => ['nullable', 'string', 'max:120'],
            'whatsapp' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'supplier_type' => ['nullable', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:500'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'bank_name' => ['nullable', 'string', 'max:80'],
            'bank_account' => ['nullable', 'string', 'max:80'],
            'bank_holder' => ['nullable', 'string', 'max:120'],
            'midtrans_enabled' => ['nullable', 'boolean'],
            'midtrans_is_production' => ['nullable', 'boolean'],
            'midtrans_client_key' => ['nullable', 'string', 'max:150'],
            'midtrans_server_key' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:500'],
            'shipping_rates' => ['nullable', 'array'],
            'shipping_rates.*.min_km' => ['required', 'numeric', 'min:0'],
            'shipping_rates.*.max_km' => ['nullable', 'numeric', 'min:0'],
            'shipping_rates.*.price' => ['required', 'integer', 'min:0'],
            'shipping_rates.*.label' => ['nullable', 'string', 'max:100'],
        ]);

        $data = [
            'name' => $validated['name'],
            'pic_name' => $validated['pic_name'] ?? null,
            'whatsapp' => $validated['whatsapp'] ?? null,
            'email' => $validated['email'] ?? null,
            'supplier_type' => $validated['supplier_type'] ?? null,
            'address' => $validated['address'] ?? null,
            'latitude' => $validated['latitude'] ?? null,
            'longitude' => $validated['longitude'] ?? null,
            'bank_name' => $validated['bank_name'] ?? null,
            'bank_account' => $validated['bank_account'] ?? null,
            'bank_holder' => $validated['bank_holder'] ?? null,
            'midtrans_enabled' => $request->boolean('midtrans_enabled'),
            'midtrans_is_production' => $request->boolean('midtrans_is_production'),
            'midtrans_client_key' => $validated['midtrans_client_key'] ?? null,
            'notes' => $validated['notes'] ?? null,
        ];

        if (! empty($validated['midtrans_server_key'])) {
            $data['midtrans_server_key'] = $validated['midtrans_server_key'];
        }

        DB::transaction(function () use ($profile, $data, $validated): void {
            $profile->update($data);

            if (array_key_exists('shipping_rates', $validated)) {
                $profile->shippingRates()->delete();
                $rows = collect($validated['shipping_rates'] ?? [])
                    ->sortBy(fn (array $row): float => (float) $row['min_km'])
                    ->values()
                    ->map(fn (array $row, int $idx): array => [
                        'min_km' => (float) $row['min_km'],
                        'max_km' => isset($row['max_km']) && $row['max_km'] !== '' && $row['max_km'] !== null
                            ? (float) $row['max_km']
                            : null,
                        'price' => (int) $row['price'],
                        'label' => $row['label'] ?? null,
                        'sort_order' => $idx + 1,
                    ])
                    ->all();

                if ($rows !== []) {
                    $profile->shippingRates()->createMany($rows);
                }
            }
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Profil & tarif ongkir supplier berhasil diperbarui.',
        ]);

        return back();
    }
}
