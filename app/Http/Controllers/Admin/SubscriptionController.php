<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\PaymentMethod;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Services\StockService;
use App\Support\DatePeriodResolver;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class SubscriptionController extends Controller
{
    public function index(Request $request): Response
    {
        $resolved = DatePeriodResolver::resolve($request, 'all');
        $from = $resolved['from'];
        $to = $resolved['to'];

        $status = $request->string('status')->trim()->value();
        $accountType = $request->string('account_type')->trim()->value();
        $planId = $request->string('plan_id')->trim()->value();
        $search = $request->string('search')->trim()->value();

        $allActive = Subscription::withoutGlobalScopes()
            ->with('plan')
            ->where('status', Subscription::STATUS_ACTIVE)
            ->where(function ($q): void {
                $q->whereNull('ends_at')->orWhere('ends_at', '>', now());
            })
            ->get();

        $summary = [
            'total' => Subscription::withoutGlobalScopes()->count(),
            'active' => $allActive->count(),
            'pending' => Subscription::withoutGlobalScopes()
                ->where('status', Subscription::STATUS_PENDING)
                ->count(),
            'expiring_soon' => $allActive
                ->filter(fn (Subscription $s): bool => $s->ends_at !== null && $s->ends_at->lte(now()->addDays(7)))
                ->count(),
            'ended' => Subscription::withoutGlobalScopes()
                ->whereIn('status', [
                    Subscription::STATUS_EXPIRED,
                    Subscription::STATUS_CANCELLED,
                    Subscription::STATUS_REJECTED,
                ])
                ->count(),
            'mrr_active' => (int) $allActive->sum(fn (Subscription $s): int => $s->plan?->price ?? 0),
            'revenue_period' => (int) Subscription::withoutGlobalScopes()
                ->whereIn('status', [Subscription::STATUS_ACTIVE, Subscription::STATUS_EXPIRED])
                ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]))
                ->sum('amount_paid'),
            'tenant_active' => $allActive->whereNotNull('tenant_id')->pluck('tenant_id')->unique()->count(),
            'supplier_active' => $allActive->whereNotNull('supplier_profile_id')->pluck('supplier_profile_id')->unique()->count(),
        ];

        $subscriptions = Subscription::withoutGlobalScopes()
            ->with([
                'tenant:id,name',
                'supplierProfile:id,name',
                'plan:id,name,price,duration_days,ai_quota',
                'approver:id,name',
                'invoices' => fn ($q) => $q->latest('id')->limit(1),
            ])
            ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]))
            ->when($status === 'expiring_soon', function ($q): void {
                $q->where('status', Subscription::STATUS_ACTIVE)
                    ->whereNotNull('ends_at')
                    ->whereBetween('ends_at', [now(), now()->addDays(7)]);
            })
            ->when($status !== '' && $status !== 'all' && $status !== 'expiring_soon', fn ($q) => $q->where('status', $status))
            ->when($accountType === 'tenant', fn ($q) => $q->whereNotNull('tenant_id'))
            ->when($accountType === 'supplier', fn ($q) => $q->whereNotNull('supplier_profile_id'))
            ->when($planId !== '' && $planId !== 'all', fn ($q) => $q->where('plan_id', (int) $planId))
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('payment_note', 'like', "%{$search}%")
                        ->orWhere('admin_note', 'like', "%{$search}%")
                        ->orWhereHas('tenant', fn ($t) => $t->where('name', 'like', "%{$search}%"))
                        ->orWhereHas('supplierProfile', fn ($s) => $s->where('name', 'like', "%{$search}%"))
                        ->orWhereHas('plan', fn ($p) => $p->where('name', 'like', "%{$search}%"));
                });
            })
            ->latest('id')
            ->paginate(15)
            ->withQueryString()
            ->through(function (Subscription $sub): array {
                $isSupplier = $sub->supplier_profile_id !== null && $sub->tenant_id === null;
                $accountName = $sub->tenant?->name ?? $sub->supplierProfile?->name ?? 'Akun';
                $accountHref = $isSupplier
                    ? "/admin/suppliers/{$sub->supplier_profile_id}"
                    : ($sub->tenant_id ? "/admin/tenants/{$sub->tenant_id}" : null);
                $daysRemaining = $sub->ends_at !== null
                    ? (int) now()->startOfDay()->diffInDays($sub->ends_at->copy()->startOfDay(), false)
                    : null;
                $latestInvoice = $sub->invoices->first();

                return [
                    'id' => $sub->id,
                    'tenant_id' => $sub->tenant_id,
                    'supplier_profile_id' => $sub->supplier_profile_id,
                    'account_type' => $isSupplier ? 'supplier' : 'tenant',
                    'account_name' => $accountName,
                    'account_href' => $accountHref,
                    'plan_id' => $sub->plan_id,
                    'plan_name' => $sub->plan?->name ?? 'Paket',
                    'plan_price' => $sub->plan?->price ?? 0,
                    'duration_days' => $sub->plan?->duration_days ?? 30,
                    'status' => $sub->status,
                    'amount_paid' => $sub->amount_paid,
                    'starts_at' => $sub->starts_at?->toIso8601String(),
                    'ends_at' => $sub->ends_at?->toIso8601String(),
                    'days_remaining' => $daysRemaining,
                    'ai_quota_limit' => $sub->ai_quota_limit,
                    'ai_quota_used' => $sub->ai_quota_used,
                    'payment_proof_url' => $sub->payment_proof_path ? Storage::url($sub->payment_proof_path) : null,
                    'payment_note' => $sub->payment_note,
                    'admin_note' => $sub->admin_note,
                    'approver_name' => $sub->approver?->name,
                    'approved_at' => $sub->approved_at?->toIso8601String(),
                    'created_at' => $sub->created_at?->toIso8601String(),
                    'latest_invoice' => $latestInvoice ? [
                        'id' => $latestInvoice->id,
                        'invoice_number' => $latestInvoice->invoice_number,
                        'status' => $latestInvoice->status,
                        'payment_method' => $latestInvoice->payment_method,
                    ] : null,
                ];
            });

        return Inertia::render('admin/subscriptions/index', [
            'subscriptions' => $subscriptions,
            'summary' => $summary,
            'filters' => [
                'period' => $resolved['period'],
                'from' => $resolved['from_date'],
                'to' => $resolved['to_date'],
                'status' => $status,
                'account_type' => $accountType,
                'plan_id' => $planId,
                'search' => $search,
            ],
            'tenants' => Tenant::query()->orderBy('name')->get(['id', 'name']),
            'plans' => Plan::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'price', 'duration_days', 'ai_quota']),
        ]);
    }

    public function approve(Request $request, Subscription $subscription, StockService $stockService): RedirectResponse
    {
        $validated = $request->validate([
            'admin_note' => ['nullable', 'string', 'max:500'],
        ]);

        DB::transaction(function () use ($subscription, $request, $validated, $stockService): void {
            $plan = $subscription->plan;

            Subscription::withoutGlobalScopes()
                ->where('tenant_id', $subscription->tenant_id)
                ->where('id', '!=', $subscription->id)
                ->where('status', Subscription::STATUS_ACTIVE)
                ->update(['status' => Subscription::STATUS_EXPIRED]);

            $subscription->update([
                'status' => Subscription::STATUS_ACTIVE,
                'starts_at' => now(),
                'ends_at' => now()->addDays($plan->duration_days),
                'ai_quota_limit' => $plan->ai_quota,
                'ai_quota_used' => 0,
                'admin_note' => $validated['admin_note'] ?? 'Disetujui oleh admin.',
                'approved_by' => $request->user()?->id,
                'approved_at' => now(),
            ]);

            $stockService->notifySubscriptionStatus(
                $subscription->tenant,
                'Langganan '.$plan->name.' Aktif',
                "Pembayaran Anda telah disetujui. Paket {$plan->name} aktif hingga ".now()->addDays($plan->duration_days)->format('d M Y').'.',
            );
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Langganan berhasil disetujui dan diaktifkan.',
        ]);

        return back();
    }

    public function reject(Request $request, Subscription $subscription, StockService $stockService): RedirectResponse
    {
        $validated = $request->validate([
            'admin_note' => ['required', 'string', 'max:500'],
        ]);

        $subscription->update([
            'status' => Subscription::STATUS_REJECTED,
            'admin_note' => $validated['admin_note'],
            'approved_by' => $request->user()?->id,
            'approved_at' => now(),
        ]);

        $stockService->notifySubscriptionStatus(
            $subscription->tenant,
            'Pengajuan Langganan Ditolak',
            'Alasan: '.$validated['admin_note'],
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Pengajuan langganan telah ditolak.',
        ]);

        return back();
    }

    public function assignManual(Request $request, StockService $stockService): RedirectResponse
    {
        $validated = $request->validate([
            'tenant_id' => ['required', 'exists:tenants,id'],
            'plan_id' => ['required', 'exists:plans,id'],
            'admin_note' => ['nullable', 'string', 'max:500'],
        ]);

        DB::transaction(function () use ($validated, $request, $stockService): void {
            $tenant = Tenant::query()->findOrFail($validated['tenant_id']);
            $plan = Plan::query()->findOrFail($validated['plan_id']);

            Subscription::withoutGlobalScopes()
                ->where('tenant_id', $tenant->id)
                ->where('status', Subscription::STATUS_ACTIVE)
                ->update(['status' => Subscription::STATUS_EXPIRED]);

            Subscription::withoutGlobalScopes()->create([
                'tenant_id' => $tenant->id,
                'plan_id' => $plan->id,
                'status' => Subscription::STATUS_ACTIVE,
                'amount_paid' => $plan->price,
                'starts_at' => now(),
                'ends_at' => now()->addDays($plan->duration_days),
                'ai_quota_limit' => $plan->ai_quota,
                'ai_quota_used' => 0,
                'admin_note' => $validated['admin_note'] ?? 'Aktivasi manual oleh admin.',
                'approved_by' => $request->user()?->id,
                'approved_at' => now(),
            ]);

            $stockService->notifySubscriptionStatus(
                $tenant,
                'Paket '.$plan->name.' Diaktifkan',
                "Admin telah mengaktifkan paket {$plan->name} untuk toko Anda hingga ".now()->addDays($plan->duration_days)->format('d M Y').'.',
            );
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Paket langganan tenant berhasil diaktifkan secara manual.',
        ]);

        return back();
    }

    public function revoke(Subscription $subscription): RedirectResponse
    {
        $subscription->update([
            'status' => Subscription::STATUS_CANCELLED,
            'ends_at' => now(),
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Langganan berhasil dicabut.',
        ]);

        return back();
    }

    public function receiptPdf(Subscription $subscription): SymfonyResponse
    {
        $subscription->load([
            'tenant',
            'supplierProfile',
            'plan',
            'invoices' => fn ($q) => $q->latest('id')->limit(1),
        ]);

        $invoice = $subscription->invoices->first();
        $isSupplier = $subscription->supplier_profile_id !== null && $subscription->tenant_id === null;

        $method = $invoice?->payment_method_code
            ? PaymentMethod::query()->platform()->where('code', $invoice->payment_method_code)->first()
            : null;

        $subtotal = $invoice
            ? (int) ($invoice->subtotal_amount > 0 ? $invoice->subtotal_amount : $invoice->amount)
            : (int) ($subscription->amount_paid ?: ($subscription->plan?->price ?? 0));
        $adminFee = $invoice ? (int) $invoice->admin_fee : 0;
        $total = $invoice ? (int) $invoice->amount : (int) $subscription->amount_paid;
        $aiQuota = (int) ($subscription->ai_quota_limit ?? $subscription->plan?->ai_quota ?? 0);

        $paidAt = ($invoice?->paid_at ?? $subscription->approved_at ?? $subscription->starts_at ?? $subscription->created_at ?? now())
            ->timezone('Asia/Jakarta');

        $accountName = $subscription->tenant?->name ?? $subscription->supplierProfile?->name ?? 'Akun';
        $accountPic = $subscription->tenant?->owner_name ?? $subscription->supplierProfile?->pic_name ?? '-';
        $accountEmail = $subscription->tenant?->email ?? $subscription->supplierProfile?->email ?? '-';
        $accountPhone = $subscription->tenant?->phone ?? $subscription->supplierProfile?->whatsapp ?? '-';

        $invoiceNumber = $invoice?->invoice_number ?? 'SUB-'.str_pad((string) $subscription->id, 6, '0', STR_PAD_LEFT);
        $methodName = $method?->name
            ?? ($invoice?->payment_method_code ? strtoupper(str_replace('_', ' ', (string) $invoice->payment_method_code)) : null)
            ?? ($isSupplier ? 'Pembayaran Platform' : 'Aktivasi Platform');

        $displayInvoice = $invoice ?? new Invoice([
            'invoice_number' => $invoiceNumber,
            'status' => $subscription->status === Subscription::STATUS_ACTIVE ? Invoice::STATUS_PAID : $subscription->status,
            'amount' => $total,
        ]);

        $pdf = Pdf::loadView('pdf.subscription-receipt', [
            'invoice' => $displayInvoice,
            'supplierName' => $accountName,
            'supplierPic' => $accountPic,
            'supplierEmail' => $accountEmail,
            'supplierPhone' => $accountPhone,
            'methodName' => $methodName,
            'planName' => $subscription->plan?->name ?? 'Paket AI',
            'durationDays' => (int) ($subscription->plan?->duration_days ?? 30),
            'aiQuotaLabel' => $aiQuota === -1 ? 'Unlimited' : number_format($aiQuota, 0, ',', '.').' scan',
            'subtotal' => $subtotal,
            'adminFee' => $adminFee,
            'total' => $total,
            'paidDateShort' => $paidAt->format('d M Y'),
            'paidAtFormatted' => $paidAt->format('d M Y, H:i').' WIB',
            'endsAtFormatted' => $subscription->ends_at ? $subscription->ends_at->timezone('Asia/Jakarta')->format('d M Y') : '-',
            'printedAt' => now()->timezone('Asia/Jakarta')->format('d M Y, H:i').' WIB',
        ])->setPaper([0, 0, 595, 430], 'portrait');

        return $pdf->stream("Struk-{$invoiceNumber}.pdf");
    }
}
