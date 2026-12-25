<?php

namespace App\Http\Middleware;

use App\Models\Invoice;
use App\Models\Product;
use App\Models\StoreNotification;
use App\Models\SupplierProduct;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $tenantData = null;
        $supplierData = null;
        $subscriptionData = null;
        $unreadNotifications = 0;
        $lowStockCount = 0;
        $pendingInvoicesCount = 0;

        if ($user !== null && $user->isSupplier() && $user->supplierProfile !== null) {
            $profile = $user->supplierProfile;
            $supplierData = [
                'id' => $profile->id,
                'name' => $profile->name,
                'pic_name' => $profile->pic_name,
                'whatsapp' => $profile->whatsapp,
                'supplier_type' => $profile->supplier_type,
                'address' => $profile->address,
                'latitude' => $profile->latitude,
                'longitude' => $profile->longitude,
                'midtrans_configured' => $profile->hasMidtransConfigured(),
            ];

            $lowStockCount = $profile->products()
                ->where('is_active', true)
                ->where('stock', '<=', SupplierProduct::LOW_STOCK_THRESHOLD)
                ->count();

            $pendingInvoicesCount = Invoice::withoutGlobalScopes()
                ->where('supplier_profile_id', $profile->id)
                ->where('status', Invoice::STATUS_PENDING)
                ->count();

            $sub = $profile->activeSubscription()->with('plan')->first();
            if ($sub !== null) {
                $subscriptionData = [
                    'id' => $sub->id,
                    'plan_name' => $sub->plan->name ?? 'Basic',
                    'status' => $sub->status,
                    'ends_at' => $sub->ends_at?->toIso8601String(),
                    'ai_quota_limit' => $sub->ai_quota_limit,
                    'ai_quota_used' => $sub->ai_quota_used,
                    'ai_quota_remaining' => $sub->remainingAiQuota(),
                    'is_unlimited_ai' => $sub->isUnlimitedAi(),
                    'has_ai_access' => $sub->hasRemainingAiQuota(),
                ];
            } else {
                $subscriptionData = [
                    'id' => null,
                    'plan_name' => 'Tanpa Paket',
                    'status' => 'none',
                    'ends_at' => null,
                    'ai_quota_limit' => 0,
                    'ai_quota_used' => 0,
                    'ai_quota_remaining' => 0,
                    'is_unlimited_ai' => false,
                    'has_ai_access' => false,
                ];
            }
        }

        if ($user !== null && $user->isTenant() && $user->tenant !== null) {
            $tenant = $user->tenant;
            $tenantData = [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'phone' => $tenant->phone,
                'address' => $tenant->address,
                'receipt_footer' => $tenant->receipt_footer,
                'default_tax_rate' => (float) $tenant->default_tax_rate,
                'logo_path' => $tenant->logo_path,
            ];

            $sub = $tenant->activeSubscription()->with('plan')->first();
            if ($sub !== null) {
                $subscriptionData = [
                    'id' => $sub->id,
                    'plan_name' => $sub->plan->name ?? 'Basic',
                    'status' => $sub->status,
                    'ends_at' => $sub->ends_at?->toIso8601String(),
                    'ai_quota_limit' => $sub->ai_quota_limit,
                    'ai_quota_used' => $sub->ai_quota_used,
                    'ai_quota_remaining' => $sub->remainingAiQuota(),
                    'is_unlimited_ai' => $sub->isUnlimitedAi(),
                    'has_ai_access' => $sub->hasRemainingAiQuota(),
                ];
            } else {
                $subscriptionData = [
                    'id' => null,
                    'plan_name' => 'Tanpa Paket',
                    'status' => 'none',
                    'ends_at' => null,
                    'ai_quota_limit' => 0,
                    'ai_quota_used' => 0,
                    'ai_quota_remaining' => 0,
                    'is_unlimited_ai' => false,
                    'has_ai_access' => false,
                ];
            }

            $unreadNotifications = StoreNotification::query()
                ->where('tenant_id', $tenant->id)
                ->where('is_read', false)
                ->count();

            $lowStockCount = Product::query()
                ->where('tenant_id', $tenant->id)
                ->where('type', Product::TYPE_PRODUCT)
                ->where('is_active', true)
                ->whereColumn('stock', '<=', 'min_stock')
                ->count();

            $pendingInvoicesCount = Invoice::query()
                ->where('tenant_id', $tenant->id)
                ->where('status', Invoice::STATUS_PENDING)
                ->count();
        }

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'tenant_id' => $user->tenant_id,
                    'supplier_profile_id' => $user->supplier_profile_id,
                    'is_active' => $user->is_active,
                    'email_verified_at' => $user->email_verified_at,
                    'created_at' => $user->created_at,
                    'updated_at' => $user->updated_at,
                ] : null,
            ],
            'tenant' => $tenantData,
            'supplier' => $supplierData,
            'subscription' => $subscriptionData,
            'unreadNotificationsCount' => $unreadNotifications,
            'lowStockCount' => $lowStockCount,
            'pendingInvoicesCount' => $pendingInvoicesCount,
            'aiVisionProvider' => config('ai.vision_provider', 'llamafile'),
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
