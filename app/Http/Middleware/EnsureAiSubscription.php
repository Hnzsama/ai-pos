<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class EnsureAiSubscription
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user !== null && $user->isSupplier()) {
            $profile = $user->supplierProfile;
            if ($profile === null) {
                abort(403, 'Profil supplier tidak ditemukan.');
            }

            $subscription = $profile->activeSubscription()->first();
            $redirectRoute = 'supplier.subscription.index';
        } else {
            $tenant = $user?->tenant;
            if ($tenant === null) {
                abort(403, 'Tenant tidak ditemukan.');
            }

            $subscription = $tenant->activeSubscription()->first();
            $redirectRoute = 'tenant.subscription.index';
        }

        if ($subscription === null || ! $subscription->hasRemainingAiQuota()) {
            $message = $subscription === null || $subscription->ai_quota_limit === 0
                ? 'Fitur AI Camera hanya tersedia untuk paket langganan AI (Pro / Unlimited).'
                : 'Kuota scan AI bulan ini sudah habis. Silakan perpanjang atau upgrade paket Anda.';

            if ($request->expectsJson() || $request->is('*/analyze')) {
                return response()->json([
                    'message' => $message,
                    'upgrade_required' => true,
                ], 403);
            }

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $message,
            ]);

            return redirect()->route($redirectRoute);
        }

        return $next($request);
    }
}
