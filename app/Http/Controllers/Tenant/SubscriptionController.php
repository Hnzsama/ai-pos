<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Plan;
use App\Models\Subscription;
use App\Services\MidtransService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class SubscriptionController extends Controller
{
    public function index(Request $request, MidtransService $midtrans): Response
    {
        $tenant = $request->user()?->tenant;
        $activeSub = $tenant?->activeSubscription()->with('plan')->first();

        $plans = Plan::query()
            ->forTenant()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        $history = Subscription::query()
            ->with('plan')
            ->latest('id')
            ->get()
            ->map(fn (Subscription $sub): array => [
                'id' => $sub->id,
                'plan_name' => $sub->plan->name,
                'status' => $sub->status,
                'amount_paid' => $sub->amount_paid,
                'starts_at' => $sub->starts_at?->toIso8601String(),
                'ends_at' => $sub->ends_at?->toIso8601String(),
                'ai_quota_limit' => $sub->ai_quota_limit,
                'ai_quota_used' => $sub->ai_quota_used,
                'payment_proof_url' => $sub->payment_proof_path ? Storage::url($sub->payment_proof_path) : null,
                'payment_note' => $sub->payment_note,
                'admin_note' => $sub->admin_note,
                'created_at' => $sub->created_at?->toIso8601String(),
            ]);

        $invoices = Invoice::query()
            ->with('plan')
            ->latest('id')
            ->get()
            ->map(fn (Invoice $inv): array => [
                'id' => $inv->id,
                'invoice_number' => $inv->invoice_number,
                'plan_name' => $inv->plan->name,
                'amount' => $inv->amount,
                'status' => $inv->status,
                'payment_gateway' => $inv->payment_gateway,
                'payment_type' => $inv->payment_type,
                'midtrans_order_id' => $inv->midtrans_order_id,
                'midtrans_redirect_url' => $inv->midtrans_redirect_url,
                'due_at' => $inv->due_at?->toIso8601String(),
                'paid_at' => $inv->paid_at?->toIso8601String(),
                'created_at' => $inv->created_at?->toIso8601String(),
            ]);

        $hasPendingInvoice = Invoice::query()
            ->where('status', Invoice::STATUS_PENDING)
            ->exists();

        return Inertia::render('tenant/subscription/index', [
            'plans' => $plans,
            'history' => $history,
            'invoices' => $invoices,
            'midtransConfigured' => $midtrans->isConfigured(),
            'currentPlanId' => $activeSub?->plan_id,
            'currentPlanPrice' => (int) ($activeSub?->plan?->price ?? 0),
            'hasPendingInvoice' => $hasPendingInvoice,
        ]);
    }

    public function requestUpgrade(Request $request, MidtransService $midtrans): RedirectResponse
    {
        $validated = $request->validate([
            'plan_id' => ['required', 'exists:plans,id'],
            'payment_note' => ['nullable', 'string', 'max:500'],
            'payment_proof' => ['nullable', 'image', 'max:4096'],
        ]);

        $user = $request->user();
        $tenant = $user?->tenant;
        abort_if($tenant === null, 403);

        $plan = Plan::query()->forTenant()->findOrFail($validated['plan_id']);

        $activeSub = $tenant->activeSubscription()->with('plan')->first();

        if ($activeSub !== null && $activeSub->plan_id === $plan->id) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => "Paket {$plan->name} saat ini sudah aktif di toko Anda.",
            ]);

            return back();
        }

        if ($activeSub !== null && $activeSub->plan !== null && $plan->price <= $activeSub->plan->price) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => "Anda sedang menggunakan paket {$activeSub->plan->name} yang lebih tinggi atau setara.",
            ]);

            return back();
        }

        $hasPending = Subscription::query()
            ->where('status', Subscription::STATUS_PENDING)
            ->exists();

        if ($hasPending) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Anda masih memiliki tagihan langganan yang menunggu pembayaran.',
            ]);

            return back();
        }

        $proofPath = $request->hasFile('payment_proof')
            ? $request->file('payment_proof')?->store('payment-proofs', 'public')
            : null;

        /** @var Invoice $invoice */
        $invoice = DB::transaction(function () use ($plan, $tenant, $proofPath, $validated): Invoice {
            $subscription = Subscription::query()->create([
                'tenant_id' => $tenant->id,
                'plan_id' => $plan->id,
                'status' => Subscription::STATUS_PENDING,
                'amount_paid' => $plan->price,
                'ai_quota_limit' => $plan->ai_quota,
                'ai_quota_used' => 0,
                'payment_proof_path' => $proofPath,
                'payment_note' => $validated['payment_note'] ?? 'Tagihan dibuat untuk pembayaran Midtrans.',
            ]);

            $invoiceNumber = 'TAG-'.Carbon::today()->format('Ymd').'-'.Str::upper(Str::random(6));
            $orderId = $invoiceNumber.'-'.$tenant->id;

            return Invoice::query()->create([
                'tenant_id' => $tenant->id,
                'subscription_id' => $subscription->id,
                'plan_id' => $plan->id,
                'invoice_number' => $invoiceNumber,
                'amount' => $plan->price,
                'status' => Invoice::STATUS_PENDING,
                'payment_gateway' => 'midtrans',
                'midtrans_order_id' => $orderId,
                'due_at' => now()->addHours(24),
            ]);
        });

        $snap = $midtrans->createSnapTransaction($invoice, $tenant, $plan);
        if ($snap !== null) {
            $invoice->update([
                'midtrans_snap_token' => $snap['token'],
                'midtrans_redirect_url' => $snap['redirect_url'],
            ]);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => "Tagihan {$invoice->invoice_number} dibuat. Silakan lanjutkan pembayaran via Midtrans.",
            ]);
        } else {
            Inertia::flash('toast', [
                'type' => 'success',
                'message' => "Tagihan {$invoice->invoice_number} berhasil dibuat. Midtrans belum dikonfigurasi, silakan tunggu konfirmasi admin.",
            ]);
        }

        return back();
    }
}
