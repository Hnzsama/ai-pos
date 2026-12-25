<?php

namespace App\Http\Controllers\Supplier;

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
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class SubscriptionController extends Controller
{
    public function index(Request $request): Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $activeSub = $profile->activeSubscription()->with('plan')->first();

        $plans = Plan::query()
            ->forSupplier()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->get();

        $paymentMethods = PaymentMethod::query()
            ->platform()
            ->active()
            ->get(['id', 'code', 'name', 'group', 'fee_type', 'fee_value']);

        $pendingInvoiceModel = Invoice::withoutGlobalScopes()
            ->where('supplier_profile_id', $profile->id)
            ->where('status', Invoice::STATUS_PENDING)
            ->with('plan')
            ->latest('id')
            ->first();

        $pendingInvoice = $pendingInvoiceModel ? [
            'id' => $pendingInvoiceModel->id,
            'invoice_number' => $pendingInvoiceModel->invoice_number,
            'plan_name' => $pendingInvoiceModel->plan?->name ?? 'Paket AI',
            'payment_method_code' => $pendingInvoiceModel->payment_method_code,
            'subtotal_amount' => (int) ($pendingInvoiceModel->subtotal_amount > 0 ? $pendingInvoiceModel->subtotal_amount : $pendingInvoiceModel->amount),
            'admin_fee' => (int) $pendingInvoiceModel->admin_fee,
            'amount' => (int) $pendingInvoiceModel->amount,
            'va_number' => $pendingInvoiceModel->va_number,
            'bill_key' => $pendingInvoiceModel->bill_key,
            'biller_code' => $pendingInvoiceModel->biller_code,
            'qr_url' => $pendingInvoiceModel->qr_url,
            'midtrans_status' => $pendingInvoiceModel->midtrans_status,
            'payment_expires_at' => $pendingInvoiceModel->payment_expires_at?->toIso8601String(),
        ] : null;

        $invoicesBySub = Invoice::withoutGlobalScopes()
            ->where('supplier_profile_id', $profile->id)
            ->whereNotNull('subscription_id')
            ->latest('id')
            ->get()
            ->groupBy('subscription_id');

        $methodNames = $paymentMethods->pluck('name', 'code')->all();
        $allMethodNames = PaymentMethod::query()
            ->platform()
            ->pluck('name', 'code')
            ->all();

        $history = Subscription::withoutGlobalScopes()
            ->where('supplier_profile_id', $profile->id)
            ->with('plan')
            ->latest('id')
            ->get()
            ->map(function (Subscription $sub) use ($invoicesBySub, $allMethodNames, $methodNames): array {
                $inv = $invoicesBySub->get($sub->id)?->first();
                $code = $inv?->payment_method_code;
                $methodName = $code
                    ? ($allMethodNames[$code] ?? $methodNames[$code] ?? strtoupper(str_replace('_', ' ', $code)))
                    : null;

                return [
                    'id' => $sub->id,
                    'plan_name' => $sub->plan?->name ?? 'Paket',
                    'status' => $sub->status,
                    'amount_paid' => (int) $sub->amount_paid,
                    'starts_at' => $sub->starts_at?->toIso8601String(),
                    'ends_at' => $sub->ends_at?->toIso8601String(),
                    'ai_quota_limit' => (int) $sub->ai_quota_limit,
                    'ai_quota_used' => (int) $sub->ai_quota_used,
                    'payment_note' => $sub->payment_note,
                    'admin_note' => $sub->admin_note,
                    'created_at' => $sub->created_at?->toIso8601String(),
                    'invoice_id' => $inv?->id,
                    'invoice_number' => $inv?->invoice_number,
                    'invoice_status' => $inv?->status,
                    'payment_method_name' => $methodName,
                    'subtotal_amount' => $inv ? (int) ($inv->subtotal_amount > 0 ? $inv->subtotal_amount : $inv->amount) : (int) $sub->amount_paid,
                    'admin_fee' => (int) ($inv?->admin_fee ?? 0),
                    'paid_at' => $inv?->paid_at?->toIso8601String(),
                ];
            });

        return Inertia::render('supplier/subscription/index', [
            'plans' => $plans,
            'paymentMethods' => $paymentMethods,
            'pendingInvoice' => $pendingInvoice,
            'history' => $history,
            'currentPlanId' => $activeSub?->plan_id,
            'currentPlanPrice' => (int) ($activeSub?->plan?->price ?? 0),
            'hasPendingSubscription' => $pendingInvoice !== null,
        ]);
    }

    public function requestUpgrade(Request $request, MidtransService $midtrans): RedirectResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null, 403);

        $validated = $request->validate([
            'plan_id' => ['required', 'exists:plans,id'],
            'payment_method_code' => ['nullable', 'string', 'max:40'],
        ]);

        $plan = Plan::query()->forSupplier()->findOrFail($validated['plan_id']);
        $activeSub = $profile->activeSubscription()->with('plan')->first();

        if ($activeSub !== null && $activeSub->plan_id === $plan->id) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => "Paket {$plan->name} saat ini sudah aktif di akun supplier Anda.",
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

        // Cancel stale pending invoices if switching plans? No, guide user cleanly
        $existingPending = Invoice::withoutGlobalScopes()
            ->where('supplier_profile_id', $profile->id)
            ->where('status', Invoice::STATUS_PENDING)
            ->exists();

        if ($existingPending) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Selesaikan atau batalkan tagihan yang sedang menunggu pembayaran terlebih dahulu.',
            ]);

            return back();
        }

        if ($plan->price === 0) {
            Subscription::withoutGlobalScopes()->create([
                'tenant_id' => null,
                'supplier_profile_id' => $profile->id,
                'plan_id' => $plan->id,
                'status' => Subscription::STATUS_ACTIVE,
                'amount_paid' => 0,
                'starts_at' => now(),
                'ends_at' => now()->addDays($plan->duration_days),
                'ai_quota_limit' => $plan->ai_quota,
                'ai_quota_used' => 0,
            ]);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => "Paket {$plan->name} berhasil diaktifkan.",
            ]);

            return back();
        }

        $methodCode = (string) ($validated['payment_method_code'] ?? '');
        $method = PaymentMethod::query()
            ->platform()
            ->active()
            ->where('code', $methodCode)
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
        $orderId = 'SUB-SUP-'.now()->format('YmdHis').'-'.Str::upper(Str::random(4));

        $charge = $midtrans->chargeCoreApi(
            orderId: $orderId,
            grossAmount: $grossAmount,
            methodCode: $method->code,
            itemName: "Langganan {$plan->name} ({$plan->duration_days} hari)",
            customer: [
                'first_name' => $profile->pic_name ?: $profile->name,
                'email' => $profile->email ?: ($request->user()?->email ?? 'supplier@aipos.test'),
                'phone' => $profile->whatsapp ?: '',
            ],
        );

        if (! $charge['ok']) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $charge['message'] ?? 'Gagal membuat transaksi Midtrans.',
            ]);

            return back();
        }

        $invoice = DB::transaction(function () use ($profile, $plan, $method, $subtotal, $adminFee, $grossAmount, $orderId, $charge): Invoice {
            $sub = Subscription::withoutGlobalScopes()->create([
                'tenant_id' => null,
                'supplier_profile_id' => $profile->id,
                'plan_id' => $plan->id,
                'status' => Subscription::STATUS_PENDING,
                'amount_paid' => $grossAmount,
                'ai_quota_limit' => $plan->ai_quota,
                'ai_quota_used' => 0,
            ]);

            return Invoice::withoutGlobalScopes()->create([
                'tenant_id' => null,
                'supplier_profile_id' => $profile->id,
                'subscription_id' => $sub->id,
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
                'qr_url' => $charge['qr_url'] ?? null,
                'midtrans_status' => $charge['transaction_status'] ?? 'pending',
                'payment_expires_at' => ! empty($charge['expiry_time'])
                    ? Carbon::parse($charge['expiry_time'], 'Asia/Jakarta')->utc()
                    : now()->addHours(24),
                'due_at' => now()->addHours(24),
            ]);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Kode pembayaran Midtrans berhasil dibuat. Silakan selesaikan pembayaran.',
        ]);

        return redirect()->route('supplier.subscription.invoices.show', $invoice);
    }

    public function showInvoice(Request $request, Invoice $invoice, MidtransService $midtrans): Response
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $invoice->supplier_profile_id !== $profile->id, 403);

        $invoice->load('plan');
        $method = $invoice->payment_method_code
            ? PaymentMethod::query()->platform()->where('code', $invoice->payment_method_code)->first()
            : null;

        // If an auto-generated renewal invoice has no live payment code yet, generate it lazily.
        if (
            $invoice->status === Invoice::STATUS_PENDING
            && $method !== null
            && empty($invoice->va_number)
            && empty($invoice->bill_key)
            && empty($invoice->qr_url)
        ) {
            $charge = $midtrans->chargeCoreApi(
                orderId: $invoice->midtrans_order_id ?: $invoice->invoice_number,
                grossAmount: (int) $invoice->amount,
                methodCode: $method->code,
                itemName: 'Langganan '.($invoice->plan?->name ?? 'AI').' ('.($invoice->plan?->duration_days ?? 30).' hari)',
                customer: [
                    'first_name' => $profile->pic_name ?: $profile->name,
                    'email' => $profile->email ?: ($request->user()?->email ?? 'supplier@aipos.test'),
                    'phone' => $profile->whatsapp ?: '',
                ],
            );

            if ($charge['ok']) {
                $invoice->update([
                    'midtrans_transaction_id' => $charge['transaction_id'] ?? null,
                    'va_number' => $charge['va_number'] ?? null,
                    'bill_key' => $charge['bill_key'] ?? null,
                    'biller_code' => $charge['biller_code'] ?? null,
                    'qr_url' => $charge['qr_url'] ?? null,
                    'midtrans_status' => $charge['transaction_status'] ?? 'pending',
                    'payment_expires_at' => ! empty($charge['expiry_time'])
                        ? Carbon::parse($charge['expiry_time'], 'Asia/Jakarta')->utc()
                        : now()->addHours(24),
                ]);
                $invoice->refresh();
            }
        }

        $paymentMethods = PaymentMethod::query()
            ->platform()
            ->active()
            ->get(['id', 'code', 'name', 'group', 'fee_type', 'fee_value']);

        return Inertia::render('supplier/subscription/payment', [
            'invoice' => [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'status' => $invoice->status,
                'midtrans_status' => $invoice->midtrans_status,
                'payment_method_code' => $invoice->payment_method_code,
                'payment_method_name' => $method?->name ?? strtoupper(str_replace('_', ' ', (string) $invoice->payment_method_code)),
                'payment_type' => $invoice->payment_type,
                'subtotal_amount' => (int) ($invoice->subtotal_amount > 0 ? $invoice->subtotal_amount : $invoice->amount),
                'admin_fee' => (int) $invoice->admin_fee,
                'amount' => (int) $invoice->amount,
                'va_number' => $invoice->va_number,
                'bill_key' => $invoice->bill_key,
                'biller_code' => $invoice->biller_code,
                'qr_url' => $invoice->qr_url,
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
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $invoice->supplier_profile_id !== $profile->id, 403);

        if ($invoice->status !== Invoice::STATUS_PENDING) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Metode pembayaran hanya bisa diganti saat tagihan masih menunggu pembayaran.',
            ]);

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
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Metode pembayaran tidak tersedia.',
            ]);

            return back();
        }

        if ($invoice->payment_method_code === $method->code) {
            Inertia::flash('toast', [
                'type' => 'info',
                'message' => "Metode pembayaran sudah menggunakan {$method->name}.",
            ]);

            return back();
        }

        $invoice->loadMissing('plan');
        $plan = $invoice->plan;
        $subtotal = (int) ($invoice->subtotal_amount > 0 ? $invoice->subtotal_amount : ($plan?->price ?? $invoice->amount));
        $adminFee = $method->calculateFee($subtotal);
        $grossAmount = $subtotal + $adminFee;
        $newOrderId = 'SUB-SUP-'.now()->format('YmdHis').'-'.Str::upper(Str::random(4));

        $charge = $midtrans->chargeCoreApi(
            orderId: $newOrderId,
            grossAmount: $grossAmount,
            methodCode: $method->code,
            itemName: 'Langganan '.($plan?->name ?? 'AI').' ('.($plan?->duration_days ?? 30).' hari)',
            customer: [
                'first_name' => $profile->pic_name ?: $profile->name,
                'email' => $profile->email ?: ($request->user()?->email ?? 'supplier@aipos.test'),
                'phone' => $profile->whatsapp ?: '',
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
            ? Carbon::parse($charge['expiry_time'], 'Asia/Jakarta')->utc()
            : now()->addHours(24);

        DB::transaction(function () use ($invoice, $method, $subtotal, $adminFee, $grossAmount, $newOrderId, $charge, $expiresAt): void {
            $invoice->update([
                'invoice_number' => $newOrderId,
                'amount' => $grossAmount,
                'subtotal_amount' => $subtotal,
                'admin_fee' => $adminFee,
                'payment_type' => $method->group,
                'payment_method_code' => $method->code,
                'midtrans_order_id' => $newOrderId,
                'midtrans_transaction_id' => $charge['transaction_id'] ?? null,
                'va_number' => $charge['va_number'] ?? null,
                'bill_key' => $charge['bill_key'] ?? null,
                'biller_code' => $charge['biller_code'] ?? null,
                'qr_url' => $charge['qr_url'] ?? null,
                'midtrans_status' => $charge['transaction_status'] ?? 'pending',
                'payment_expires_at' => $expiresAt,
                'due_at' => $expiresAt,
            ]);

            Subscription::withoutGlobalScopes()
                ->where('id', $invoice->subscription_id)
                ->where('status', Subscription::STATUS_PENDING)
                ->update(['amount_paid' => $grossAmount]);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Metode pembayaran diganti ke {$method->name}.",
        ]);

        return redirect()->route('supplier.subscription.invoices.show', $invoice);
    }

    public function checkStatus(Request $request, Invoice $invoice, MidtransService $midtrans): JsonResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $invoice->supplier_profile_id !== $profile->id, 403);

        if ($invoice->status === Invoice::STATUS_PAID) {
            return response()->json(['status' => 'paid', 'activated' => true]);
        }

        if (! $invoice->midtrans_order_id) {
            return response()->json(['status' => $invoice->status, 'activated' => false]);
        }

        $res = $midtrans->checkTransactionStatus($invoice->midtrans_order_id);
        $txStatus = (string) ($res['transaction_status'] ?? '');

        if ($txStatus === '') {
            return response()->json(['status' => $invoice->status, 'midtrans_status' => $invoice->midtrans_status, 'activated' => false]);
        }

        $fraudStatus = (string) ($res['fraud_status'] ?? 'accept');
        $isPaid = $txStatus === 'settlement' || ($txStatus === 'capture' && $fraudStatus === 'accept');

        if ($isPaid) {
            DB::transaction(function () use ($invoice, $profile, $txStatus): void {
                $invoice->update([
                    'status' => Invoice::STATUS_PAID,
                    'midtrans_status' => $txStatus,
                    'paid_at' => now(),
                ]);

                $sub = Subscription::withoutGlobalScopes()->find($invoice->subscription_id);
                if ($sub !== null) {
                    $plan = Plan::query()->find($sub->plan_id);
                    $duration = $plan?->duration_days ?? 30;

                    // Expire any previous active subscription for this supplier
                    Subscription::withoutGlobalScopes()
                        ->where('supplier_profile_id', $profile->id)
                        ->where('status', Subscription::STATUS_ACTIVE)
                        ->where('id', '!=', $sub->id)
                        ->update(['status' => Subscription::STATUS_EXPIRED]);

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
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $invoice->supplier_profile_id !== $profile->id, 403);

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

        return redirect()->route('supplier.subscription.index');
    }

    public function receiptPdf(Request $request, Invoice $invoice): SymfonyResponse
    {
        $profile = $request->user()?->supplierProfile;
        abort_if($profile === null || $invoice->supplier_profile_id !== $profile->id, 403);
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
            'supplierName' => $profile->name,
            'supplierPic' => $profile->pic_name,
            'supplierEmail' => $profile->email ?: $request->user()?->email,
            'supplierPhone' => $profile->whatsapp,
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

        return $pdf->stream("Invoice-{$invoice->invoice_number}.pdf");
    }
}
