<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiScanLog;
use App\Models\PurchaseOrder;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $role = $request->string('role', 'all')->value();
        $status = $request->string('status', 'all')->value();

        $users = User::query()
            ->with(['tenant', 'supplierProfile'])
            ->when(in_array($role, [User::ROLE_ADMIN, User::ROLE_TENANT, User::ROLE_SUPPLIER], true), fn ($q) => $q->where('role', $role))
            ->when($status === 'active', fn ($q) => $q->where('is_active', true))
            ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->latest('id')
            ->get()
            ->map(fn (User $u): array => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'role' => $u->role,
                'entity_name' => $u->tenant?->name ?? $u->supplierProfile?->name,
                'is_active' => (bool) $u->is_active,
                'is_self' => $u->id === $request->user()?->id,
                'created_at' => $u->created_at?->toIso8601String(),
            ]);

        return Inertia::render('admin/users/index', [
            'users' => $users,
            'filters' => [
                'role' => $role,
                'status' => $status,
            ],
            'summary' => [
                'total' => User::query()->count(),
                'tenants' => User::query()->where('role', User::ROLE_TENANT)->count(),
                'suppliers' => User::query()->where('role', User::ROLE_SUPPLIER)->count(),
                'admins' => User::query()->where('role', User::ROLE_ADMIN)->count(),
            ],
        ]);
    }

    public function show(Request $request, User $user): Response
    {
        $user->load(['tenant.activeSubscription.plan', 'supplierProfile.activeSubscription.plan']);

        $transactionsCount = Transaction::withoutGlobalScopes()->where('user_id', $user->id)->count();
        $poCount = PurchaseOrder::query()->where('created_by', $user->id)->count();
        $aiScansCount = AiScanLog::withoutGlobalScopes()->where('user_id', $user->id)->count();

        $recentAiLogs = AiScanLog::withoutGlobalScopes()
            ->where('user_id', $user->id)
            ->latest('id')
            ->limit(10)
            ->get()
            ->map(fn (AiScanLog $log): array => [
                'id' => $log->id,
                'mode' => $log->mode,
                'provider' => $log->provider,
                'status' => $log->status,
                'processing_ms' => $log->processing_ms,
                'created_at' => $log->created_at?->toIso8601String(),
            ]);

        $entity = null;
        if ($user->tenant !== null) {
            $entity = [
                'type' => 'tenant',
                'id' => $user->tenant->id,
                'name' => $user->tenant->name,
                'plan_name' => $user->tenant->activeSubscription?->plan?->name ?? 'Tanpa Paket',
                'href' => "/admin/tenants/{$user->tenant->id}",
            ];
        } elseif ($user->supplierProfile !== null) {
            $entity = [
                'type' => 'supplier',
                'id' => $user->supplierProfile->id,
                'name' => $user->supplierProfile->name,
                'plan_name' => $user->supplierProfile->activeSubscription?->plan?->name ?? 'Tanpa Paket',
                'href' => "/admin/suppliers/{$user->supplierProfile->id}",
            ];
        }

        return Inertia::render('admin/users/show', [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'is_active' => (bool) $user->is_active,
                'is_self' => $user->id === $request->user()?->id,
                'email_verified_at' => $user->email_verified_at?->toIso8601String(),
                'created_at' => $user->created_at?->toIso8601String(),
                'updated_at' => $user->updated_at?->toIso8601String(),
            ],
            'entity' => $entity,
            'stats' => [
                'transactions_count' => $transactionsCount,
                'purchase_orders_count' => $poCount,
                'ai_scans_count' => $aiScansCount,
            ],
            'recentAiLogs' => $recentAiLogs,
        ]);
    }

    public function toggleStatus(Request $request, User $user): RedirectResponse
    {
        if ($user->id === $request->user()?->id) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Tidak dapat menonaktifkan akun admin yang sedang login.',
            ]);

            return back();
        }

        $user->update(['is_active' => ! $user->is_active]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => $user->is_active
                ? "Akun {$user->email} diaktifkan."
                : "Akun {$user->email} dinonaktifkan.",
        ]);

        return back();
    }
}
