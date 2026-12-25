<?php

namespace App\Http\Controllers\Webhook;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Subscription;
use App\Services\MidtransService;
use App\Services\StockService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MidtransWebhookController extends Controller
{
    public function handle(
        Request $request,
        MidtransService $midtrans,
        StockService $stockService,
    ): JsonResponse {
        $orderId = (string) $request->input('order_id', '');
        $statusCode = (string) $request->input('status_code', '');
        $grossAmount = (string) $request->input('gross_amount', '');
        $signatureKey = (string) $request->input('signature_key', '');
        $transactionStatus = (string) $request->input('transaction_status', '');
        $fraudStatus = (string) $request->input('fraud_status', '');
        $paymentType = (string) $request->input('payment_type', '');
        $transactionId = (string) $request->input('transaction_id', '');

        if (! $midtrans->verifySignature($orderId, $statusCode, $grossAmount, $signatureKey)) {
            return response()->json(['message' => 'Invalid signature'], 403);
        }

        /** @var Invoice|null $invoice */
        $invoice = Invoice::withoutGlobalScopes()
            ->with(['subscription.plan', 'tenant', 'plan'])
            ->where('midtrans_order_id', $orderId)
            ->first();

        if ($invoice === null) {
            return response()->json(['message' => 'Invoice not found'], 404);
        }

        DB::transaction(function () use (
            $invoice,
            $transactionStatus,
            $fraudStatus,
            $paymentType,
            $transactionId,
            $request,
            $stockService,
        ): void {
            $isPaid = $transactionStatus === 'settlement'
                || ($transactionStatus === 'capture' && ($fraudStatus === '' || $fraudStatus === 'accept'));

            if ($isPaid && $invoice->status !== Invoice::STATUS_PAID) {
                $invoice->update([
                    'status' => Invoice::STATUS_PAID,
                    'payment_type' => $paymentType !== '' ? $paymentType : $invoice->payment_type,
                    'midtrans_transaction_id' => $transactionId !== '' ? $transactionId : $invoice->midtrans_transaction_id,
                    'midtrans_payload' => $request->all(),
                    'paid_at' => now(),
                ]);

                $subscription = $invoice->subscription;
                if ($subscription !== null) {
                    $plan = $subscription->plan;

                    Subscription::withoutGlobalScopes()
                        ->where('tenant_id', $invoice->tenant_id)
                        ->where('id', '!=', $subscription->id)
                        ->where('status', Subscription::STATUS_ACTIVE)
                        ->update(['status' => Subscription::STATUS_EXPIRED]);

                    $subscription->update([
                        'status' => Subscription::STATUS_ACTIVE,
                        'amount_paid' => $invoice->amount,
                        'starts_at' => now(),
                        'ends_at' => now()->addDays($plan->duration_days),
                        'ai_quota_limit' => $plan->ai_quota,
                        'ai_quota_used' => 0,
                        'admin_note' => 'Otomatis aktif via Midtrans ('.$paymentType.').',
                        'approved_at' => now(),
                    ]);

                    $stockService->notifySubscriptionStatus(
                        $invoice->tenant,
                        'Pembayaran '.$plan->name.' Berhasil',
                        "Tagihan {$invoice->invoice_number} lunas via Midtrans. Paket {$plan->name} aktif hingga ".now()->addDays($plan->duration_days)->format('d M Y').'.',
                    );
                }
            } elseif ($transactionStatus === 'expire') {
                $invoice->update([
                    'status' => Invoice::STATUS_EXPIRED,
                    'midtrans_payload' => $request->all(),
                ]);
            } elseif (in_array($transactionStatus, ['deny', 'cancel'], true)) {
                $invoice->update([
                    'status' => Invoice::STATUS_CANCELLED,
                    'midtrans_payload' => $request->all(),
                ]);
            } else {
                $invoice->update([
                    'payment_type' => $paymentType !== '' ? $paymentType : $invoice->payment_type,
                    'midtrans_transaction_id' => $transactionId !== '' ? $transactionId : $invoice->midtrans_transaction_id,
                    'midtrans_payload' => $request->all(),
                ]);
            }
        });

        return response()->json(['message' => 'OK']);
    }
}
