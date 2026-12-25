<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiScanLog;
use App\Models\Invoice;
use App\Models\Subscription;
use App\Models\SupplierProfile;
use App\Models\Tenant;
use App\Models\User;
use App\Support\DatePeriodResolver;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $resolved = DatePeriodResolver::resolve($request, 'month');
        $from = $resolved['from'];
        $to = $resolved['to'];

        $totalTenants = Tenant::query()->count();
        $activeTenants = Tenant::query()->where('is_active', true)->count();
        $totalSuppliers = SupplierProfile::query()->count();
        $activeSuppliers = SupplierProfile::query()->where('is_active', true)->count();
        $totalUsers = User::query()->count();

        $newTenants = Tenant::query()
            ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]))
            ->count();
        $newSuppliers = SupplierProfile::query()
            ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]))
            ->count();

        $activeSubscriptions = Subscription::withoutGlobalScopes()
            ->where('status', Subscription::STATUS_ACTIVE)
            ->where(function ($query): void {
                $query->whereNull('ends_at')->orWhere('ends_at', '>', now());
            })
            ->with('plan')
            ->get();

        $paidAiTenants = $activeSubscriptions
            ->filter(fn (Subscription $sub): bool => $sub->tenant_id !== null && ($sub->ai_quota_limit === -1 || $sub->ai_quota_limit > 0))
            ->pluck('tenant_id')
            ->unique()
            ->count();

        $paidAiSuppliers = $activeSubscriptions
            ->filter(fn (Subscription $sub): bool => $sub->supplier_profile_id !== null && ($sub->ai_quota_limit === -1 || $sub->ai_quota_limit > 0))
            ->pluck('supplier_profile_id')
            ->unique()
            ->count();

        $freeTenants = max(0, $activeTenants - $paidAiTenants);
        $mrr = (int) $activeSubscriptions
            ->filter(fn (Subscription $s): bool => (int) ($s->plan?->price ?? 0) > 0)
            ->sum(fn (Subscription $s): int => (int) ($s->plan?->price ?? 0));

        // Period-scoped invoices & revenue
        $paidInvoicesQuery = Invoice::withoutGlobalScopes()
            ->with('plan')
            ->where('status', Invoice::STATUS_PAID)
            ->when($from && $to, fn ($q) => $q->whereBetween('paid_at', [$from, $to]));
        $paidInvoices = $paidInvoicesQuery->get();

        $periodRevenue = (int) $paidInvoices->sum('amount');
        $periodTenantRevenue = (int) $paidInvoices->whereNotNull('tenant_id')->sum('amount');
        $periodSupplierRevenue = (int) $paidInvoices->whereNotNull('supplier_profile_id')->sum('amount');
        $periodAdminFee = (int) $paidInvoices->sum('admin_fee');
        $periodPaidCount = $paidInvoices->count();

        $pendingInvoicesCount = Invoice::withoutGlobalScopes()
            ->where('status', Invoice::STATUS_PENDING)
            ->count();

        $pendingApprovals = Subscription::withoutGlobalScopes()
            ->where('status', Subscription::STATUS_PENDING)
            ->count();

        // Period-scoped AI scans
        $aiScansPeriodQuery = AiScanLog::withoutGlobalScopes()
            ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]));
        $aiScansPeriod = (clone $aiScansPeriodQuery)->count();
        $aiScansSuccess = (clone $aiScansPeriodQuery)->where('status', AiScanLog::STATUS_SUCCESS)->count();
        $aiScansFailed = (clone $aiScansPeriodQuery)->where('status', AiScanLog::STATUS_FAILED)->count();
        $totalAiScans = AiScanLog::withoutGlobalScopes()->count();

        $recentSubscriptions = Subscription::withoutGlobalScopes()
            ->with(['tenant', 'supplierProfile', 'plan'])
            ->latest('id')
            ->limit(8)
            ->get()
            ->map(fn (Subscription $sub): array => [
                'id' => $sub->id,
                'tenant_name' => $sub->tenant?->name
                    ?? ($sub->supplierProfile !== null ? $sub->supplierProfile->name.' (Supplier)' : 'Akun'),
                'account_type' => $sub->tenant_id !== null ? 'tenant' : 'supplier',
                'plan_name' => $sub->plan?->name ?? 'Paket',
                'status' => $sub->status,
                'amount_paid' => (int) $sub->amount_paid,
                'created_at' => $sub->created_at?->toIso8601String(),
            ]);

        $recentInvoices = Invoice::withoutGlobalScopes()
            ->with(['tenant', 'supplierProfile', 'plan'])
            ->latest('id')
            ->limit(8)
            ->get()
            ->map(fn (Invoice $inv): array => [
                'id' => $inv->id,
                'invoice_number' => $inv->invoice_number,
                'account_name' => $inv->tenant?->name
                    ?? ($inv->supplierProfile !== null ? $inv->supplierProfile->name.' (Supplier)' : 'Akun'),
                'plan_name' => $inv->plan?->name ?? 'Paket',
                'amount' => (int) $inv->amount,
                'admin_fee' => (int) $inv->admin_fee,
                'status' => $inv->status,
                'created_at' => $inv->created_at?->toIso8601String(),
            ]);

        // Plan distribution from paid invoices in selected period
        $planBreakdown = $paidInvoices
            ->groupBy(fn (Invoice $i): string => $i->plan?->name ?? 'Paket')
            ->map(fn ($group, $name): array => [
                'name' => (string) $name,
                'count' => $group->count(),
                'revenue' => (int) $group->sum('amount'),
            ])
            ->sortByDesc('revenue')
            ->values();

        // Dynamic chart: daily if range <= 31 days, monthly otherwise
        $chartData = [];
        $allPaidForChart = Invoice::withoutGlobalScopes()
            ->where('status', Invoice::STATUS_PAID)
            ->get(['paid_at', 'amount', 'tenant_id', 'supplier_profile_id']);

        if ($from && $to && $from->diffInDays($to) <= 31) {
            $days = max(1, (int) $from->diffInDays($to) + 1);
            for ($i = 0; $i < $days; $i++) {
                $day = $from->copy()->addDays($i);
                $slice = $allPaidForChart->filter(fn (Invoice $inv): bool => $inv->paid_at !== null && $inv->paid_at->isSameDay($day));
                $scans = AiScanLog::withoutGlobalScopes()->whereDate('created_at', $day->toDateString())->count();
                $chartData[] = [
                    'label' => $day->format('d/m'),
                    'revenue' => (int) $slice->sum('amount'),
                    'scans' => $scans,
                ];
            }
        } else {
            for ($i = 5; $i >= 0; $i--) {
                $month = Carbon::now()->subMonths($i);
                $slice = $allPaidForChart->filter(
                    fn (Invoice $inv): bool => $inv->paid_at !== null
                        && $inv->paid_at->year === $month->year
                        && $inv->paid_at->month === $month->month,
                );
                $scans = AiScanLog::withoutGlobalScopes()
                    ->whereBetween('created_at', [$month->copy()->startOfMonth(), $month->copy()->endOfMonth()])
                    ->count();
                $chartData[] = [
                    'label' => $month->translatedFormat('M Y'),
                    'revenue' => (int) $slice->sum('amount'),
                    'scans' => $scans,
                ];
            }
        }

        return Inertia::render('admin/dashboard', [
            'filters' => [
                'period' => $resolved['period'],
                'from' => $resolved['from_date'],
                'to' => $resolved['to_date'],
            ],
            'stats' => [
                'totalTenants' => $totalTenants,
                'activeTenants' => $activeTenants,
                'newTenants' => $newTenants,
                'totalSuppliers' => $totalSuppliers,
                'activeSuppliers' => $activeSuppliers,
                'newSuppliers' => $newSuppliers,
                'totalUsers' => $totalUsers,
                'paidAiTenants' => $paidAiTenants,
                'paidAiSuppliers' => $paidAiSuppliers,
                'freeTenants' => $freeTenants,
                'mrr' => $mrr,
                'periodRevenue' => $periodRevenue,
                'periodTenantRevenue' => $periodTenantRevenue,
                'periodSupplierRevenue' => $periodSupplierRevenue,
                'periodAdminFee' => $periodAdminFee,
                'periodPaidCount' => $periodPaidCount,
                'pendingInvoicesCount' => $pendingInvoicesCount,
                'pendingApprovals' => $pendingApprovals,
                'totalAiScans' => $totalAiScans,
                'aiScansPeriod' => $aiScansPeriod,
                'aiScansSuccess' => $aiScansSuccess,
                'aiScansFailed' => $aiScansFailed,
                'aiSuccessRate' => $aiScansPeriod > 0 ? round(($aiScansSuccess / $aiScansPeriod) * 100, 1) : 100.0,
            ],
            'planBreakdown' => $planBreakdown,
            'recentSubscriptions' => $recentSubscriptions,
            'recentInvoices' => $recentInvoices,
            'chartData' => $chartData,
        ]);
    }
}
