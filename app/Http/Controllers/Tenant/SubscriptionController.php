<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\PaymentMethod;
use App\Models\Plan;
use App\Models\Subscription;
use App\Services\MidtransService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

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

        $paymentMethods = PaymentMethod::query()
            ->platform()
            ->active()
            ->get(['id', 'code', 'name', 'group', 'fee_type', 'fee_value']);

        $methodNames = PaymentMethod::query()->platform()->pluck('name', 'code')->all();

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
                'subtotal_amount' => (int) ($inv->subtotal_amount > 0 ? $inv->subtotal_amount : $inv->amount),
                'admin_fee' => (int) $inv->admin_fee,
                'amount' => (int) $inv->amount,
                'status' => $inv->status,
                'payment_gateway' => $inv->payment_gateway,
                'payment_type' => $inv->payment_type,
                'payment_method_name' => $inv->payment_method_code
                    ? ($methodNames[$inv->payment_method_code] ?? strtoupper(str_replace('_', ' ', $inv->payment_method_code)))
                    : ($inv->payment_type ?: strtoupper((string) $inv->payment_gateway)),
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
            'paymentMethods' => $paymentMethods,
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
            'payment_method_code' => ['required', 'string', 'max:40'],
            'payment_note' => ['nullable', 'string', 'max:500'],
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

        $hasPending = Invoice::query()
            ->where('status', Invoice::STATUS_PENDING)
            ->exists();

        if ($hasPending) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Selesaikan atau batalkan tagihan yang sedang menunggu pembayaran terlebih dahulu.',
            ]);

            return back();
        }

        $method = PaymentMethod::query()
            ->platform()
            ->active()
            ->where('code', $validated['payment_method_code'])
            ->first();

        if ($method === null) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Silakan pilih metode pembayaran yang tersedia.',
            ]);

            return back();
        }

        $subtotal = (int) $plan->price;
        $adminFee = $method->calculateFee($subtotal);
        $grossAmount = $subtotal + $adminFee;
        $orderId = 'SUB-TEN-'.now()->format('YmdHis').'-'.Str::upper(Str::random(4));

        $charge = $midtrans->chargeCoreApi(
            orderId: $orderId,
            grossAmount: $grossAmount,
            methodCode: $method->code,
            itemName: "Langganan {$plan->name} ({$plan->duration_days} hari)",
            customer: [
                'first_name' => $tenant->owner_name ?: $tenant->name,
                'email' => $tenant->email ?: ($user?->email ?? 'tenant@aipos.test'),
                'phone' => $tenant->phone ?: '',
            ],
        );

        if (! $charge['ok']) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $charge['message'] ?? 'Gagal membuat transaksi Midtrans.',
            ]);

            return back();
        }

        /** @var Invoice $invoice */
        $invoice = DB::transaction(function () use ($plan, $tenant, $method, $subtotal, $adminFee, $grossAmount, $orderId, $charge, $validated): Invoice {
            $subscription = Subscription::query()->create([
                'tenant_id' => $tenant->id,
                'plan_id' => $plan->id,
                'status' => Subscription::STATUS_PENDING,
                'amount_paid' => $grossAmount,
                'ai_quota_limit' => $plan->ai_quota,
                'ai_quota_used' => 0,
                'payment_note' => $validated['payment_note'] ?? null,
            ]);

            $expiresAt = ! empty($charge['expiry_time'])
                ? Carbon::parse((string) $charge['expiry_time'], 'Asia/Jakarta')->utc()
                : now()->addHours(24);

            return Invoice::query()->create([
                'tenant_id' => $tenant->id,
                'subscription_id' => $subscription->id,
                'plan_id' => $plan->id,
                'invoice_number' => $orderId,
                'amount' => $grossAmount,
                'subtotal_amount' => $subtotal,
                'admin_fee' => $adminFee,
                'status' => Invoice::STATUS_PENDING,
                'payment_gateway' => 'midtrans_core',
                'payment_type' => $method->group,
                'payment_method_code' => $method->code,
                'midtrans_order_id' => $orderId,
                'midtrans_transaction_id' => $charge['transaction_id'] ?? null,
                'va_number' => $charge['va_number'] ?? null,
                'bill_key' => $charge['bill_key'] ?? null,
                'biller_code' => $charge['biller_code'] ?? null,
                'qr_code_url' => $charge['qr_code_url'] ?? null,
                'qr_string' => $charge['qr_string'] ?? null,
                'payment_expires_at' => $expiresAt,
                'midtrans_status' => $charge['transaction_status'] ?? 'pending',
                'due_at' => $expiresAt,
            ]);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Tagihan {$invoice->invoice_number} dibuat. Silakan selesaikan pembayaran.",
        ]);

        return redirect()->route('tenant.subscription.invoices.show', $invoice->id);
    }

    public function showInvoice(Request $request, Invoice $invoice, MidtransService $midtrans): Response
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null || $invoice->tenant_id !== $tenant->id, 403);

        $invoice->load('plan');

        $paymentMethods = PaymentMethod::query()
            ->platform()
            ->active()
            ->get(['id', 'code', 'name', 'group', 'fee_type', 'fee_value']);

        if (
            $invoice->status === Invoice::STATUS_PENDING
            && empty($invoice->va_number)
            && empty($invoice->qr_code_url)
            && empty($invoice->bill_key)
        ) {
            $fallbackMethod = $invoice->payment_method_code
                ? $paymentMethods->firstWhere('code', $invoice->payment_method_code)
                : ($paymentMethods->firstWhere('code', 'qris') ?? $paymentMethods->first());

            if ($fallbackMethod !== null) {
                $subtotal = (int) ($invoice->subtotal_amount > 0 ? $invoice->subtotal_amount : ($invoice->plan?->price ?? $invoice->amount));
                $adminFee = $fallbackMethod->calculateFee($subtotal);
                $grossAmount = $subtotal + $adminFee;
                $orderId = 'SUB-TEN-'.now()->format('YmdHis').'-'.Str::upper(Str::random(4));

                $charge = $midtrans->chargeCoreApi(
                    orderId: $orderId,
                    grossAmount: $grossAmount,
                    methodCode: $fallbackMethod->code,
                    itemName: 'Langganan '.($invoice->plan?->name ?? 'Paket AI'),
                    customer: [
                        'first_name' => $tenant->owner_name ?: $tenant->name,
                        'email' => $tenant->email ?: ($request->user()?->email ?? 'tenant@aipos.test'),
                        'phone' => $tenant->phone ?: '',
                    ],
                );

                if ($charge['ok']) {
                    $expiresAt = ! empty($charge['expiry_time'])
                        ? Carbon::parse((string) $charge['expiry_time'], 'Asia/Jakarta')->utc()
                        : now()->addHours(24);

                    $invoice->update([
                        'invoice_number' => $orderId,
                        'amount' => $grossAmount,
                        'subtotal_amount' => $subtotal,
                        'admin_fee' => $adminFee,
                        'payment_gateway' => 'midtrans_core',
                        'payment_type' => $fallbackMethod->group,
                        'payment_method_code' => $fallbackMethod->code,
                        'midtrans_order_id' => $orderId,
                        'midtrans_transaction_id' => $charge['transaction_id'] ?? null,
                        'midtrans_redirect_url' => null,
                        'va_number' => $charge['va_number'] ?? null,
                        'bill_key' => $charge['bill_key'] ?? null,
                        'biller_code' => $charge['biller_code'] ?? null,
                        'qr_code_url' => $charge['qr_code_url'] ?? null,
                        'qr_string' => $charge['qr_string'] ?? null,
                        'payment_expires_at' => $expiresAt,
                        'midtrans_status' => $charge['transaction_status'] ?? 'pending',
                        'due_at' => $expiresAt,
                    ]);

                    Subscription::withoutGlobalScopes()
                        ->where('id', $invoice->subscription_id)
                        ->update(['amount_paid' => $grossAmount]);

                    $invoice->refresh()->load('plan');
                }
            }
        }

        $method = $invoice->payment_method_code
            ? PaymentMethod::query()->platform()->where('code', $invoice->payment_method_code)->first()
            : null;

        return Inertia::render('tenant/subscription/payment', [
            'invoice' => [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'status' => $invoice->status,
                'midtrans_status' => $invoice->midtrans_status,
                'payment_type' => $invoice->payment_type,
                'payment_method_code' => $invoice->payment_method_code,
                'payment_method_name' => $method?->name ?? strtoupper(str_replace('_', ' ', (string) $invoice->payment_method_code)),
                'subtotal_amount' => (int) ($invoice->subtotal_amount > 0 ? $invoice->subtotal_amount : $invoice->amount),
                'admin_fee' => (int) $invoice->admin_fee,
                'amount' => (int) $invoice->amount,
                'va_number' => $invoice->va_number,
                'bill_key' => $invoice->bill_key,
                'biller_code' => $invoice->biller_code,
                'qr_url' => $invoice->qr_code_url,
                'qr_string' => $invoice->qr_string,
                'payment_expires_at' => $invoice->payment_expires_at?->toIso8601String(),
                'paid_at' => $invoice->paid_at?->toIso8601String(),
                'created_at' => $invoice->created_at?->toIso8601String(),
                'plan' => [
                    'name' => $invoice->plan?->name ?? 'Paket AI',
                    'duration_days' => (int) ($invoice->plan?->duration_days ?? 30),
                    'ai_quota' => (int) ($invoice->plan?->ai_quota ?? 0),
                ],
            ],
            'paymentMethods' => $paymentMethods,
        ]);
    }

    public function changePaymentMethod(Request $request, Invoice $invoice, MidtransService $midtrans): RedirectResponse
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null || $invoice->tenant_id !== $tenant->id, 403);

        if ($invoice->status !== Invoice::STATUS_PENDING) {
            return back();
        }

        $validated = $request->validate([
            'payment_method_code' => ['required', 'string', 'max:40'],
        ]);

        $method = PaymentMethod::query()
            ->platform()
            ->active()
            ->where('code', $validated['payment_method_code'])
            ->first();

        if ($method === null) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Metode pembayaran tidak tersedia.']);

            return back();
        }

        if ($invoice->midtrans_order_id) {
            $midtrans->cancelTransaction($invoice->midtrans_order_id);
        }

        $invoice->load('plan');
        $subtotal = (int) ($invoice->subtotal_amount > 0 ? $invoice->subtotal_amount : ($invoice->plan?->price ?? $invoice->amount));
        $adminFee = $method->calculateFee($subtotal);
        $grossAmount = $subtotal + $adminFee;
        $newOrderId = 'SUB-TEN-'.now()->format('YmdHis').'-'.Str::upper(Str::random(4));

        $charge = $midtrans->chargeCoreApi(
            orderId: $newOrderId,
            grossAmount: $grossAmount,
            methodCode: $method->code,
            itemName: 'Langganan '.($invoice->plan?->name ?? 'Paket AI'),
            customer: [
                'first_name' => $tenant->owner_name ?: $tenant->name,
                'email' => $tenant->email ?: ($request->user()?->email ?? 'tenant@aipos.test'),
                'phone' => $tenant->phone ?: '',
            ],
        );

        if (! $charge['ok']) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $charge['message'] ?? 'Gagal mengganti metode pembayaran.',
            ]);

            return back();
        }

        $expiresAt = ! empty($charge['expiry_time'])
            ? Carbon::parse((string) $charge['expiry_time'], 'Asia/Jakarta')->utc()
            : now()->addHours(24);

        DB::transaction(function () use ($invoice, $method, $subtotal, $adminFee, $grossAmount, $newOrderId, $charge, $expiresAt): void {
            $invoice->update([
                'invoice_number' => $newOrderId,
                'amount' => $grossAmount,
                'subtotal_amount' => $subtotal,
                'admin_fee' => $adminFee,
                'payment_gateway' => 'midtrans_core',
                'payment_type' => $method->group,
                'payment_method_code' => $method->code,
                'midtrans_order_id' => $newOrderId,
                'midtrans_transaction_id' => $charge['transaction_id'] ?? null,
                'va_number' => $charge['va_number'] ?? null,
                'bill_key' => $charge['bill_key'] ?? null,
                'biller_code' => $charge['biller_code'] ?? null,
                'qr_code_url' => $charge['qr_code_url'] ?? null,
                'qr_string' => $charge['qr_string'] ?? null,
                'payment_expires_at' => $expiresAt,
                'midtrans_status' => $charge['transaction_status'] ?? 'pending',
                'due_at' => $expiresAt,
            ]);

            Subscription::withoutGlobalScopes()
                ->where('id', $invoice->subscription_id)
                ->update(['amount_paid' => $grossAmount]);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Metode pembayaran berhasil diganti ke {$method->name}.",
        ]);

        return back();
    }

    public function checkStatus(Request $request, Invoice $invoice, MidtransService $midtrans): JsonResponse
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null || $invoice->tenant_id !== $tenant->id, 403);

        if ($invoice->status === Invoice::STATUS_PAID) {
            return response()->json(['status' => 'paid', 'activated' => true]);
        }

        if ($invoice->status !== Invoice::STATUS_PENDING || ! $invoice->midtrans_order_id) {
            return response()->json(['status' => $invoice->status, 'activated' => false]);
        }

        $result = $midtrans->checkTransactionStatus($invoice->midtrans_order_id);
        if (! $result['ok']) {
            return response()->json(['status' => 'pending', 'activated' => false]);
        }

        $txStatus = (string) ($result['transaction_status'] ?? 'pending');
        $fraudStatus = (string) ($result['fraud_status'] ?? '');

        $isPaid = $txStatus === 'settlement' || ($txStatus === 'capture' && ($fraudStatus === '' || $fraudStatus === 'accept'));

        if ($isPaid) {
            DB::transaction(function () use ($invoice, $tenant, $txStatus): void {
                $invoice->update([
                    'status' => Invoice::STATUS_PAID,
                    'midtrans_status' => $txStatus,
                    'paid_at' => now(),
                ]);

                $sub = Subscription::withoutGlobalScopes()->with('plan')->find($invoice->subscription_id);
                if ($sub !== null) {
                    Subscription::withoutGlobalScopes()
                        ->where('tenant_id', $tenant->id)
                        ->where('id', '!=', $sub->id)
                        ->where('status', Subscription::STATUS_ACTIVE)
                        ->update(['status' => Subscription::STATUS_EXPIRED]);

                    $duration = (int) ($sub->plan?->duration_days ?? 30);
                    $sub->update([
                        'status' => Subscription::STATUS_ACTIVE,
                        'starts_at' => now(),
                        'ends_at' => now()->addDays($duration),
                        'approved_at' => now(),
                    ]);
                }
            });

            return response()->json(['status' => 'paid', 'midtrans_status' => $txStatus, 'activated' => true]);
        }

        if (in_array($txStatus, ['expire', 'cancel', 'deny'], true)) {
            $newStatus = $txStatus === 'expire'
                ? Invoice::STATUS_EXPIRED
                : ($txStatus === 'cancel' ? Invoice::STATUS_CANCELLED : Invoice::STATUS_FAILED);

            $invoice->update(['status' => $newStatus, 'midtrans_status' => $txStatus]);
            Subscription::withoutGlobalScopes()
                ->where('id', $invoice->subscription_id)
                ->where('status', Subscription::STATUS_PENDING)
                ->update(['status' => Subscription::STATUS_CANCELLED]);

            return response()->json(['status' => $newStatus, 'midtrans_status' => $txStatus, 'activated' => false]);
        }

        $invoice->update(['midtrans_status' => $txStatus]);

        return response()->json(['status' => 'pending', 'midtrans_status' => $txStatus, 'activated' => false]);
    }

    public function cancelInvoice(Request $request, Invoice $invoice): RedirectResponse
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null || $invoice->tenant_id !== $tenant->id, 403);

        if ($invoice->status !== Invoice::STATUS_PENDING) {
            return back();
        }

        DB::transaction(function () use ($invoice): void {
            $invoice->update(['status' => Invoice::STATUS_CANCELLED]);
            Subscription::withoutGlobalScopes()
                ->where('id', $invoice->subscription_id)
                ->where('status', Subscription::STATUS_PENDING)
                ->update(['status' => Subscription::STATUS_CANCELLED]);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Tagihan dibatalkan. Silakan pilih paket atau metode pembayaran lain.',
        ]);

        return redirect()->route('tenant.subscription.index');
    }

    public function receiptPdf(Request $request, Invoice $invoice): SymfonyResponse
    {
        $tenant = $request->user()?->tenant;
        abort_if($tenant === null || $invoice->tenant_id !== $tenant->id, 403);
        abort_if($invoice->status !== Invoice::STATUS_PAID, 404);

        $invoice->load('plan');
        $subscription = Subscription::withoutGlobalScopes()->find($invoice->subscription_id);
        $method = $invoice->payment_method_code
            ? PaymentMethod::query()->platform()->where('code', $invoice->payment_method_code)->first()
            : null;

        $subtotal = (int) ($invoice->subtotal_amount > 0 ? $invoice->subtotal_amount : $invoice->amount);
        $adminFee = (int) $invoice->admin_fee;
        $total = (int) $invoice->amount;
        $aiQuota = (int) ($invoice->plan?->ai_quota ?? 0);

        $paidAt = ($invoice->paid_at ?? now())->timezone('Asia/Jakarta');

        $pdf = Pdf::loadView('pdf.subscription-receipt', [
            'invoice' => $invoice,
            'supplierName' => $tenant->name,
            'supplierPic' => $tenant->owner_name,
            'supplierEmail' => $tenant->email ?: $request->user()?->email,
            'supplierPhone' => $tenant->phone,
            'methodName' => $method?->name ?? strtoupper(str_replace('_', ' ', (string) $invoice->payment_method_code)),
            'planName' => $invoice->plan?->name ?? 'Paket AI',
            'durationDays' => (int) ($invoice->plan?->duration_days ?? 30),
            'aiQuotaLabel' => $aiQuota === -1 ? 'Unlimited' : number_format($aiQuota, 0, ',', '.').' scan',
            'subtotal' => $subtotal,
            'adminFee' => $adminFee,
            'total' => $total,
            'paidDateShort' => $paidAt->format('d M Y'),
            'paidAtFormatted' => $paidAt->format('d M Y, H:i').' WIB',
            'endsAtFormatted' => $subscription?->ends_at ? $subscription->ends_at->timezone('Asia/Jakarta')->format('d M Y') : '-',
            'printedAt' => now()->timezone('Asia/Jakarta')->format('d M Y, H:i').' WIB',
        ])->setPaper([0, 0, 595, 430], 'portrait');

        return $pdf->download("Invoice-{$invoice->invoice_number}.pdf");
    }
}
