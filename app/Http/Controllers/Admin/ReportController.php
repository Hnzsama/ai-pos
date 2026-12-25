<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\PaymentMethod;
use App\Models\Subscription;
use App\Support\DatePeriodResolver;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        $resolved = DatePeriodResolver::resolve($request, 'all');
        $from = $resolved['from'];
        $to = $resolved['to'];
        $accountType = $request->string('account_type')->trim()->value();

        $methodNames = PaymentMethod::query()
            ->platform()
            ->pluck('name', 'code')
            ->all();

        $baseQuery = Invoice::withoutGlobalScopes()
            ->with(['plan:id,name,price', 'tenant:id,name', 'supplierProfile:id,name'])
            ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]))
            ->when($accountType === 'tenant', fn ($q) => $q->whereNotNull('tenant_id'))
            ->when($accountType === 'supplier', fn ($q) => $q->whereNull('tenant_id')->whereNotNull('supplier_profile_id'));

        $allInPeriod = (clone $baseQuery)->get();
        $paidInvoices = $allInPeriod->where('status', Invoice::STATUS_PAID)->values();
        $pendingInvoices = $allInPeriod->where('status', Invoice::STATUS_PENDING)->values();

        $tenantRevenue = (int) $paidInvoices->whereNotNull('tenant_id')->sum('amount');
        $supplierRevenue = (int) $paidInvoices->whereNull('tenant_id')->whereNotNull('supplier_profile_id')->sum('amount');
        $totalRevenue = $tenantRevenue + $supplierRevenue;
        $totalAdminFee = (int) $paidInvoices->sum('admin_fee');
        $netRevenue = max(0, $totalRevenue - $totalAdminFee);
        $paidCount = $paidInvoices->count();
        $avgOrderValue = $paidCount > 0 ? (int) round($totalRevenue / $paidCount) : 0;

        $activePaidSubs = Subscription::withoutGlobalScopes()
            ->with('plan:id,name,price')
            ->where('status', Subscription::STATUS_ACTIVE)
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', now()))
            ->get()
            ->filter(fn (Subscription $s): bool => (int) ($s->plan?->price ?? 0) > 0);

        $mrr = (int) $activePaidSubs->sum(fn (Subscription $s): int => (int) ($s->plan?->price ?? 0));
        $activeTenantPaidCount = $activePaidSubs->whereNotNull('tenant_id')->pluck('tenant_id')->unique()->count();
        $activeSupplierPaidCount = $activePaidSubs->whereNull('tenant_id')->whereNotNull('supplier_profile_id')->pluck('supplier_profile_id')->unique()->count();

        $byPlan = $paidInvoices
            ->groupBy(fn (Invoice $i): string => $i->plan?->name ?? 'Paket AI')
            ->map(function ($group, $name) use ($totalRevenue): array {
                $rev = (int) $group->sum('amount');

                return [
                    'plan_name' => (string) $name,
                    'count' => $group->count(),
                    'revenue' => $rev,
                    'admin_fee' => (int) $group->sum('admin_fee'),
                    'share' => $totalRevenue > 0 ? round(($rev / $totalRevenue) * 100, 1) : 0,
                ];
            })
            ->sortByDesc('revenue')
            ->values();

        $byMethod = $paidInvoices
            ->groupBy(fn (Invoice $i): string => $i->payment_method_code
                ? ($methodNames[$i->payment_method_code] ?? strtoupper(str_replace('_', ' ', $i->payment_method_code)))
                : strtoupper((string) ($i->payment_gateway ?: 'manual')))
            ->map(function ($group, $name) use ($totalRevenue): array {
                $rev = (int) $group->sum('amount');

                return [
                    'method_name' => (string) $name,
                    'count' => $group->count(),
                    'revenue' => $rev,
                    'admin_fee' => (int) $group->sum('admin_fee'),
                    'share' => $totalRevenue > 0 ? round(($rev / $totalRevenue) * 100, 1) : 0,
                ];
            })
            ->sortByDesc('revenue')
            ->values();

        $topAccounts = $paidInvoices
            ->groupBy(function (Invoice $i): string {
                return $i->tenant_id !== null
                    ? 'tenant:'.$i->tenant_id
                    : 'supplier:'.$i->supplier_profile_id;
            })
            ->map(function ($group): array {
                /** @var Invoice $first */
                $first = $group->first();
                $isSupplier = $first->tenant_id === null;

                return [
                    'key' => $isSupplier ? 'supplier-'.$first->supplier_profile_id : 'tenant-'.$first->tenant_id,
                    'account_name' => $first->tenant?->name ?? $first->supplierProfile?->name ?? 'Akun',
                    'account_type' => $isSupplier ? 'supplier' : 'tenant',
                    'account_href' => $isSupplier
                        ? "/admin/suppliers/{$first->supplier_profile_id}"
                        : "/admin/tenants/{$first->tenant_id}",
                    'count' => $group->count(),
                    'revenue' => (int) $group->sum('amount'),
                    'last_paid_at' => $group->max('paid_at')?->toIso8601String(),
                ];
            })
            ->sortByDesc('revenue')
            ->take(10)
            ->values();

        $recentInvoices = $paidInvoices
            ->sortByDesc(fn (Invoice $i) => $i->paid_at ?? $i->created_at)
            ->take(20)
            ->values()
            ->map(function (Invoice $inv) use ($methodNames): array {
                $isSupplier = $inv->tenant_id === null;

                return [
                    'id' => $inv->id,
                    'invoice_number' => $inv->invoice_number,
                    'account_name' => $inv->tenant?->name ?? $inv->supplierProfile?->name ?? '-',
                    'account_type' => $isSupplier ? 'supplier' : 'tenant',
                    'plan_name' => $inv->plan?->name ?? 'Paket AI',
                    'method_name' => $inv->payment_method_code
                        ? ($methodNames[$inv->payment_method_code] ?? strtoupper(str_replace('_', ' ', $inv->payment_method_code)))
                        : strtoupper((string) ($inv->payment_gateway ?: 'manual')),
                    'admin_fee' => (int) $inv->admin_fee,
                    'amount' => (int) $inv->amount,
                    'paid_at' => ($inv->paid_at ?? $inv->created_at)?->toIso8601String(),
                ];
            });

        $trendChart = $this->buildTrendChart($paidInvoices, $from, $to);

        return Inertia::render('admin/reports/index', [
            'filters' => [
                'period' => $resolved['period'],
                'from' => $resolved['from_date'],
                'to' => $resolved['to_date'],
                'account_type' => $accountType,
            ],
            'summary' => [
                'totalRevenue' => $totalRevenue,
                'netRevenue' => $netRevenue,
                'tenantRevenue' => $tenantRevenue,
                'supplierRevenue' => $supplierRevenue,
                'totalAdminFee' => $totalAdminFee,
                'mrr' => $mrr,
                'arr' => $mrr * 12,
                'activePaidCount' => $activePaidSubs->count(),
                'activeTenantPaidCount' => $activeTenantPaidCount,
                'activeSupplierPaidCount' => $activeSupplierPaidCount,
                'paidInvoiceCount' => $paidCount,
                'pendingInvoiceCount' => $pendingInvoices->count(),
                'pendingTotal' => (int) $pendingInvoices->sum('amount'),
                'avgOrderValue' => $avgOrderValue,
            ],
            'byPlan' => $byPlan,
            'byMethod' => $byMethod,
            'topAccounts' => $topAccounts,
            'recentInvoices' => $recentInvoices,
            'trendChart' => $trendChart,
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $resolved = DatePeriodResolver::resolve($request, 'all');
        $from = $resolved['from'];
        $to = $resolved['to'];
        $accountType = $request->string('account_type')->trim()->value();

        $methodNames = PaymentMethod::query()
            ->platform()
            ->pluck('name', 'code')
            ->all();

        $invoices = Invoice::withoutGlobalScopes()
            ->with(['plan:id,name', 'tenant:id,name', 'supplierProfile:id,name'])
            ->where('status', Invoice::STATUS_PAID)
            ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]))
            ->when($accountType === 'tenant', fn ($q) => $q->whereNotNull('tenant_id'))
            ->when($accountType === 'supplier', fn ($q) => $q->whereNull('tenant_id')->whereNotNull('supplier_profile_id'))
            ->latest('paid_at')
            ->get();

        $filename = 'laporan-saas-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($invoices, $methodNames): void {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, [
                'No. Invoice',
                'Akun',
                'Tipe',
                'Paket',
                'Metode Pembayaran',
                'Subtotal',
                'Biaya Admin',
                'Total',
                'Tanggal Lunas',
            ]);

            foreach ($invoices as $inv) {
                $isSupplier = $inv->tenant_id === null;
                $subtotal = (int) ($inv->subtotal_amount > 0 ? $inv->subtotal_amount : $inv->amount);
                $method = $inv->payment_method_code
                    ? ($methodNames[$inv->payment_method_code] ?? strtoupper(str_replace('_', ' ', $inv->payment_method_code)))
                    : strtoupper((string) ($inv->payment_gateway ?: 'manual'));

                fputcsv($out, [
                    $inv->invoice_number,
                    $inv->tenant?->name ?? $inv->supplierProfile?->name ?? '-',
                    $isSupplier ? 'Supplier' : 'Tenant',
                    $inv->plan?->name ?? 'Paket AI',
                    $method,
                    $subtotal,
                    (int) $inv->admin_fee,
                    (int) $inv->amount,
                    ($inv->paid_at ?? $inv->created_at)?->timezone('Asia/Jakarta')->format('Y-m-d H:i') ?? '-',
                ]);
            }

            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @param  Collection<int, Invoice>  $paidInvoices
     * @return array<int, array{label: string, tenant: int, supplier: int}>
     */
    private function buildTrendChart($paidInvoices, ?CarbonInterface $from, ?CarbonInterface $to): array
    {
        if ($from && $to && $from->diffInDays($to) <= 31) {
            $chart = [];
            $cursor = Carbon::instance($from)->startOfDay();
            $end = Carbon::instance($to)->startOfDay();

            while ($cursor->lte($end)) {
                $key = $cursor->toDateString();
                $slice = $paidInvoices->filter(
                    fn (Invoice $inv): bool => ($inv->paid_at ?? $inv->created_at)?->toDateString() === $key,
                );
                $chart[] = [
                    'label' => $cursor->translatedFormat('d M'),
                    'tenant' => (int) $slice->whereNotNull('tenant_id')->sum('amount'),
                    'supplier' => (int) $slice->whereNull('tenant_id')->whereNotNull('supplier_profile_id')->sum('amount'),
                ];
                $cursor = $cursor->addDay();
            }

            return $chart;
        }

        $chart = [];
        for ($i = 5; $i >= 0; $i--) {
            $m = Carbon::now()->subMonths($i);
            $slice = $paidInvoices->filter(function (Invoice $inv) use ($m): bool {
                $dt = $inv->paid_at ?? $inv->created_at;

                return $dt !== null && $dt->year === $m->year && $dt->month === $m->month;
            });
            $chart[] = [
                'label' => $m->translatedFormat('M Y'),
                'tenant' => (int) $slice->whereNotNull('tenant_id')->sum('amount'),
                'supplier' => (int) $slice->whereNull('tenant_id')->whereNotNull('supplier_profile_id')->sum('amount'),
            ];
        }

        return $chart;
    }
}
