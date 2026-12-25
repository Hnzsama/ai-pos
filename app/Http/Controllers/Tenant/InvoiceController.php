<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Plan;
use App\Models\Subscription;
use App\Services\InvoiceService;
use App\Services\MidtransService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class InvoiceController extends Controller
{
    public function index(
        Request $request,
        MidtransService $midtrans,
        InvoiceService $invoiceService,
    ): Response {
        $tenant = $request->user()?->tenant;
        if ($tenant !== null) {
            $invoiceService->generateDueInvoiceForTenant($tenant);
        }

        $statusFilter = (string) $request->query('status', 'all');
        if (! in_array($statusFilter, ['all', Invoice::STATUS_PENDING, Invoice::STATUS_PAID, Invoice::STATUS_EXPIRED, Invoice::STATUS_FAILED, Invoice::STATUS_CANCELLED], true)) {
            $statusFilter = 'all';
        }

        $allInvoices = Invoice::query()
            ->with('plan')
            ->latest('id')
            ->get();

        $summary = [
            'pending_count' => $allInvoices->where('status', Invoice::STATUS_PENDING)->count(),
            'pending_amount' => (int) $allInvoices->where('status', Invoice::STATUS_PENDING)->sum('amount'),
            'paid_count' => $allInvoices->where('status', Invoice::STATUS_PAID)->count(),
            'paid_amount' => (int) $allInvoices->where('status', Invoice::STATUS_PAID)->sum('amount'),
        ];

        $invoices = $allInvoices
            ->when($statusFilter !== 'all', fn ($col) => $col->where('status', $statusFilter))
            ->map(fn (Invoice $inv): array => [
                'id' => $inv->id,
                'invoice_number' => $inv->invoice_number,
                'plan_id' => $inv->plan_id,
                'plan_name' => $inv->plan?->name ?? 'Langganan AI',
                'plan_duration_days' => $inv->plan?->duration_days ?? 30,
                'amount' => (int) $inv->amount,
                'status' => $inv->status,
                'payment_gateway' => $inv->payment_gateway,
                'payment_type' => $inv->payment_type,
                'midtrans_order_id' => $inv->midtrans_order_id,
                'midtrans_transaction_id' => $inv->midtrans_transaction_id,
                'midtrans_redirect_url' => $inv->midtrans_redirect_url,
                'has_snap_url' => ! empty($inv->midtrans_redirect_url),
                'due_at' => $inv->due_at?->toIso8601String(),
                'paid_at' => $inv->paid_at?->toIso8601String(),
                'created_at' => $inv->created_at?->toIso8601String(),
            ])
            ->values();

        $plans = Plan::query()
            ->where('is_active', true)
            ->where('price', '>', 0)
            ->orderBy('sort_order')
            ->get(['id', 'name', 'description', 'price', 'duration_days', 'ai_quota']);

        return Inertia::render('tenant/invoices/index', [
            'invoices' => $invoices,
            'summary' => $summary,
            'filters' => [
                'status' => $statusFilter,
            ],
            'plans' => $plans,
            'midtransConfigured' => $midtrans->isConfigured(),
        ]);
    }

    public function store(Request $request, InvoiceService $invoiceService): RedirectResponse
    {
        $validated = $request->validate([
            'plan_id' => ['required', 'exists:plans,id'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        $tenant = $request->user()?->tenant;
        abort_if($tenant === null, 403);

        $hasPending = Invoice::query()
            ->where('status', Invoice::STATUS_PENDING)
            ->exists();

        if ($hasPending) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Masih ada tagihan yang menunggu pembayaran. Selesaikan atau batalkan terlebih dahulu.',
            ]);

            return back();
        }

        $plan = Plan::query()->where('is_active', true)->findOrFail($validated['plan_id']);
        $invoice = $invoiceService->createInvoiceForPlan(
            tenant: $tenant,
            plan: $plan,
            note: $validated['note'] ?? null,
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Tagihan {$invoice->invoice_number} berhasil dibuat dan notifikasi telah dikirim.",
        ]);

        return back();
    }

    public function pay(
        Request $request,
        Invoice $invoice,
        MidtransService $midtrans,
    ): HttpResponse {
        if ($invoice->status !== Invoice::STATUS_PENDING) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Tagihan ini tidak dalam status menunggu pembayaran.',
            ]);

            return back();
        }

        $redirectUrl = $invoice->midtrans_redirect_url;

        if (! is_string($redirectUrl) || $redirectUrl === '') {
            $tenant = $request->user()?->tenant;
            $plan = $invoice->plan;

            if ($tenant !== null && $plan !== null && $midtrans->isConfigured()) {
                $snap = $midtrans->createSnapTransaction($invoice, $tenant, $plan);
                if ($snap !== null) {
                    $invoice->update([
                        'midtrans_snap_token' => $snap['token'],
                        'midtrans_redirect_url' => $snap['redirect_url'],
                    ]);
                    $redirectUrl = $snap['redirect_url'];
                }
            }
        }

        if (is_string($redirectUrl) && $redirectUrl !== '') {
            return Inertia::location($redirectUrl);
        }

        Inertia::flash('toast', [
            'type' => 'error',
            'message' => 'Link pembayaran Midtrans belum tersedia. Pastikan MIDTRANS_SERVER_KEY sudah dikonfigurasi atau hubungi admin.',
        ]);

        return back();
    }

    public function cancel(Invoice $invoice): RedirectResponse
    {
        if ($invoice->status !== Invoice::STATUS_PENDING) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Hanya tagihan berstatus menunggu yang dapat dibatalkan.',
            ]);

            return back();
        }

        DB::transaction(function () use ($invoice): void {
            $invoice->update(['status' => Invoice::STATUS_CANCELLED]);

            if ($invoice->subscription_id !== null) {
                Subscription::query()
                    ->where('id', $invoice->subscription_id)
                    ->where('status', Subscription::STATUS_PENDING)
                    ->update(['status' => Subscription::STATUS_REJECTED]);
            }
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Tagihan {$invoice->invoice_number} dibatalkan.",
        ]);

        return back();
    }
}
