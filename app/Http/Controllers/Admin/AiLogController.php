<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiScanLog;
use App\Models\SupplierProfile;
use App\Models\Tenant;
use App\Support\DatePeriodResolver;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AiLogController extends Controller
{
    public function index(Request $request): Response
    {
        $resolved = DatePeriodResolver::resolve($request, 'all');
        $from = $resolved['from'];
        $to = $resolved['to'];

        $status = $request->string('status')->trim()->value();
        $accountType = $request->string('account_type')->trim()->value();
        $tenantId = $request->integer('tenant_id');
        $mode = $request->string('mode')->trim()->value();
        $provider = $request->string('provider')->trim()->value();
        $search = $request->string('search')->trim()->value();

        $allScoped = AiScanLog::withoutGlobalScopes()
            ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]));

        $totalScans = (clone $allScoped)->count();
        $successCount = (clone $allScoped)->where('status', AiScanLog::STATUS_SUCCESS)->count();
        $failedCount = (clone $allScoped)->where('status', AiScanLog::STATUS_FAILED)->count();
        $avgMs = (int) round((float) ((clone $allScoped)->whereNotNull('processing_ms')->avg('processing_ms') ?? 0));
        $scansToday = AiScanLog::withoutGlobalScopes()
            ->whereDate('created_at', today())
            ->count();

        $logs = AiScanLog::withoutGlobalScopes()
            ->with(['tenant:id,name', 'supplierProfile:id,name', 'user:id,name'])
            ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]))
            ->when($status !== '' && $status !== 'all', fn ($q) => $q->where('status', $status))
            ->when($accountType === 'tenant', fn ($q) => $q->whereNotNull('tenant_id'))
            ->when($accountType === 'supplier', fn ($q) => $q->whereNotNull('supplier_profile_id'))
            ->when($tenantId > 0, fn ($q) => $q->where('tenant_id', $tenantId))
            ->when($mode !== '' && $mode !== 'all', fn ($q) => $q->where('mode', $mode))
            ->when($provider !== '' && $provider !== 'all', fn ($q) => $q->where('provider', $provider))
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('error_message', 'like', "%{$search}%")
                        ->orWhere('mode', 'like', "%{$search}%")
                        ->orWhere('provider', 'like', "%{$search}%")
                        ->orWhereHas('tenant', fn ($t) => $t->where('name', 'like', "%{$search}%"))
                        ->orWhereHas('supplierProfile', fn ($s) => $s->where('name', 'like', "%{$search}%"))
                        ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%"));
                });
            })
            ->latest('id')
            ->paginate(20)
            ->withQueryString()
            ->through(function (AiScanLog $log): array {
                $isSupplier = $log->supplier_profile_id !== null && $log->tenant_id === null;
                $accountName = $log->tenant?->name ?? $log->supplierProfile?->name ?? 'Akun';
                $accountHref = $isSupplier
                    ? "/admin/suppliers/{$log->supplier_profile_id}"
                    : ($log->tenant_id ? "/admin/tenants/{$log->tenant_id}" : null);

                return [
                    'id' => $log->id,
                    'account_type' => $isSupplier ? 'supplier' : 'tenant',
                    'account_name' => $accountName,
                    'account_href' => $accountHref,
                    'user_id' => $log->user_id,
                    'user_name' => $log->user?->name ?? '-',
                    'mode' => $log->mode,
                    'provider' => $log->provider,
                    'status' => $log->status,
                    'detected_count' => is_array($log->detected_items) ? count($log->detected_items) : 0,
                    'error_message' => $log->error_message,
                    'processing_ms' => $log->processing_ms,
                    'created_at' => $log->created_at?->toIso8601String(),
                ];
            });

        $usageByTenant = Tenant::query()
            ->with(['activeSubscription.plan'])
            ->withCount([
                'aiScanLogs as scans_success_count' => fn ($q) => $q->where('status', AiScanLog::STATUS_SUCCESS),
                'aiScanLogs as scans_failed_count' => fn ($q) => $q->where('status', AiScanLog::STATUS_FAILED),
            ])
            ->get()
            ->map(function (Tenant $tenant): array {
                $sub = $tenant->activeSubscription;

                return [
                    'id' => $tenant->id,
                    'name' => $tenant->name,
                    'href' => "/admin/tenants/{$tenant->id}",
                    'plan_name' => $sub?->plan?->name ?? 'Tanpa Paket',
                    'ai_quota_limit' => $sub?->ai_quota_limit ?? 0,
                    'ai_quota_used' => $sub?->ai_quota_used ?? 0,
                    'scans_success_count' => (int) $tenant->scans_success_count,
                    'scans_failed_count' => (int) $tenant->scans_failed_count,
                ];
            })
            ->sortByDesc(fn (array $row): int => $row['scans_success_count'] + $row['scans_failed_count'])
            ->values();

        $usageBySupplier = SupplierProfile::query()
            ->with(['activeSubscription.plan'])
            ->withCount([
                'aiScanLogs as scans_success_count' => fn ($q) => $q->where('status', AiScanLog::STATUS_SUCCESS),
                'aiScanLogs as scans_failed_count' => fn ($q) => $q->where('status', AiScanLog::STATUS_FAILED),
            ])
            ->get()
            ->map(function (SupplierProfile $supplier): array {
                $sub = $supplier->activeSubscription;

                return [
                    'id' => $supplier->id,
                    'name' => $supplier->name,
                    'href' => "/admin/suppliers/{$supplier->id}",
                    'plan_name' => $sub?->plan?->name ?? 'Tanpa Paket',
                    'ai_quota_limit' => $sub?->ai_quota_limit ?? 0,
                    'ai_quota_used' => $sub?->ai_quota_used ?? 0,
                    'scans_success_count' => (int) $supplier->scans_success_count,
                    'scans_failed_count' => (int) $supplier->scans_failed_count,
                ];
            })
            ->sortByDesc(fn (array $row): int => $row['scans_success_count'] + $row['scans_failed_count'])
            ->values();

        $modes = AiScanLog::withoutGlobalScopes()
            ->whereNotNull('mode')
            ->distinct()
            ->orderBy('mode')
            ->pluck('mode')
            ->values();

        $providers = AiScanLog::withoutGlobalScopes()
            ->whereNotNull('provider')
            ->distinct()
            ->orderBy('provider')
            ->pluck('provider')
            ->values();

        return Inertia::render('admin/ai-logs/index', [
            'logs' => $logs,
            'usageByTenant' => $usageByTenant,
            'usageBySupplier' => $usageBySupplier,
            'tenants' => Tenant::query()->orderBy('name')->get(['id', 'name']),
            'modes' => $modes,
            'providers' => $providers,
            'summary' => [
                'total_scans' => $totalScans,
                'success_count' => $successCount,
                'failed_count' => $failedCount,
                'success_rate' => $totalScans > 0 ? round(($successCount / $totalScans) * 100, 1) : 0,
                'avg_processing_ms' => $avgMs,
                'scans_today' => $scansToday,
            ],
            'filters' => [
                'period' => $resolved['period'],
                'from' => $resolved['from_date'],
                'to' => $resolved['to_date'],
                'status' => $status,
                'account_type' => $accountType,
                'tenant_id' => $tenantId > 0 ? (string) $tenantId : '',
                'mode' => $mode,
                'provider' => $provider,
                'search' => $search,
            ],
        ]);
    }
}
