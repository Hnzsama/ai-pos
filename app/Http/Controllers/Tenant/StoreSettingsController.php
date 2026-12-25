<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class StoreSettingsController extends Controller
{
    public function edit(Request $request): Response
    {
        $tenant = $request->user()?->tenant;

        return Inertia::render('tenant/settings/store', [
            'store' => $tenant ? [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'owner_name' => $tenant->owner_name,
                'phone' => $tenant->phone,
                'email' => $tenant->email,
                'address' => $tenant->address,
                'latitude' => $tenant->latitude !== null ? (float) $tenant->latitude : null,
                'longitude' => $tenant->longitude !== null ? (float) $tenant->longitude : null,
                'receipt_footer' => $tenant->receipt_footer,
                'default_tax_rate' => (float) $tenant->default_tax_rate,
                'logo_url' => $tenant->logo_path ? Storage::url($tenant->logo_path) : null,
            ] : null,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null, 404);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'owner_name' => ['nullable', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string', 'max:500'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'receipt_footer' => ['nullable', 'string', 'max:300'],
            'default_tax_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'logo' => ['nullable', 'image', 'max:2048'],
        ]);

        $logoPath = $tenant->logo_path;
        if ($request->hasFile('logo')) {
            if ($logoPath !== null) {
                Storage::disk('public')->delete($logoPath);
            }
            $logoPath = $request->file('logo')?->store('logos', 'public');
        }

        $tenant->update([
            'name' => $validated['name'],
            'owner_name' => $validated['owner_name'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'email' => $validated['email'] ?? null,
            'address' => $validated['address'] ?? null,
            'latitude' => isset($validated['latitude']) && $validated['latitude'] !== '' ? (float) $validated['latitude'] : null,
            'longitude' => isset($validated['longitude']) && $validated['longitude'] !== '' ? (float) $validated['longitude'] : null,
            'receipt_footer' => $validated['receipt_footer'] ?? null,
            'default_tax_rate' => (float) $validated['default_tax_rate'],
            'logo_path' => $logoPath,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Pengaturan toko berhasil disimpan.',
        ]);

        return back();
    }
}
