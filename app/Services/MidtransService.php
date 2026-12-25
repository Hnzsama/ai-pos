<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\Plan;
use App\Models\PurchaseOrder;
use App\Models\SupplierProfile;
use App\Models\Tenant;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;

class MidtransService
{
    public function isConfigured(): bool
    {
        $serverKey = config('midtrans.server_key');

        return is_string($serverKey) && $serverKey !== '';
    }

    /**
     * Request a Snap transaction token and redirect URL from Midtrans.
     *
     * @return array{token: string, redirect_url: string}|null
     */
    public function createSnapTransaction(Invoice $invoice, Tenant $tenant, Plan $plan): ?array
    {
        if (! $this->isConfigured()) {
            return null;
        }

        $serverKey = (string) config('midtrans.server_key');
        $snapUrl = (string) config('midtrans.snap_url');

        $payload = [
            'transaction_details' => [
                'order_id' => $invoice->midtrans_order_id,
                'gross_amount' => (int) $invoice->amount,
            ],
            'item_details' => [
                [
                    'id' => 'PLAN-'.$plan->id,
                    'price' => (int) $invoice->amount,
                    'quantity' => 1,
                    'name' => 'Langganan '.$plan->name.' ('.$plan->duration_days.' hari)',
                ],
            ],
            'customer_details' => [
                'first_name' => $tenant->owner_name ?: $tenant->name,
                'email' => $tenant->email ?: 'owner@example.com',
                'phone' => $tenant->phone ?: '',
            ],
        ];

        try {
            $response = Http::withBasicAuth($serverKey, '')
                ->acceptJson()
                ->asJson()
                ->connectTimeout(5)
                ->timeout(15)
                ->post($snapUrl, $payload)
                ->throw()
                ->json();
        } catch (ConnectionException|RequestException) {
            return null;
        }

        if (! is_array($response)) {
            return null;
        }

        $token = $response['token'] ?? null;
        $redirectUrl = $response['redirect_url'] ?? null;

        if (! is_string($token) || ! is_string($redirectUrl)) {
            return null;
        }

        return [
            'token' => $token,
            'redirect_url' => $redirectUrl,
        ];
    }

    /**
     * Request a Snap transaction for a tenant Purchase Order using the supplier's own Midtrans keys.
     *
     * @return array{token: string, redirect_url: string}|null
     */
    public function createPurchaseOrderSnapTransaction(
        PurchaseOrder $po,
        SupplierProfile $supplier,
        Tenant $tenant,
    ): ?array {
        if (! $supplier->hasMidtransConfigured()) {
            return null;
        }

        $serverKey = (string) $supplier->midtrans_server_key;
        $snapUrl = $supplier->midtrans_is_production
            ? 'https://app.midtrans.com/snap/v1/transactions'
            : 'https://app.sandbox.midtrans.com/snap/v1/transactions';

        $items = $po->items->map(fn ($item): array => [
            'id' => 'POITEM-'.$item->id,
            'price' => (int) round((float) $item->unit_price),
            'quantity' => max(1, (int) round((float) $item->qty)),
            'name' => mb_substr($item->product_name, 0, 50),
        ])->values()->all();

        if ($po->shipping_cost > 0) {
            $items[] = [
                'id' => 'SHIPPING',
                'price' => (int) round((float) $po->shipping_cost),
                'quantity' => 1,
                'name' => 'Ongkos Kirim',
            ];
        }

        $grossAmount = (int) array_sum(array_map(
            fn (array $i): int => $i['price'] * $i['quantity'],
            $items,
        ));

        $payload = [
            'transaction_details' => [
                'order_id' => $po->midtrans_order_id,
                'gross_amount' => $grossAmount > 0 ? $grossAmount : (int) round((float) $po->total_amount),
            ],
            'item_details' => $items,
            'customer_details' => [
                'first_name' => $tenant->owner_name ?: $tenant->name,
                'email' => $tenant->email ?: 'toko@example.com',
                'phone' => $tenant->phone ?: '',
            ],
        ];

        try {
            $response = Http::withBasicAuth($serverKey, '')
                ->acceptJson()
                ->asJson()
                ->connectTimeout(5)
                ->timeout(15)
                ->post($snapUrl, $payload)
                ->throw()
                ->json();
        } catch (ConnectionException|RequestException) {
            return null;
        }

        if (! is_array($response)) {
            return null;
        }

        $token = $response['token'] ?? null;
        $redirectUrl = $response['redirect_url'] ?? null;

        if (! is_string($token) || ! is_string($redirectUrl)) {
            return null;
        }

        return [
            'token' => $token,
            'redirect_url' => $redirectUrl,
        ];
    }

    public function verifySignature(
        string $orderId,
        string $statusCode,
        string $grossAmount,
        string $signatureKey,
    ): bool {
        $serverKey = config('midtrans.server_key');
        if (! is_string($serverKey) || $serverKey === '') {
            return false;
        }

        $expected = hash('sha512', $orderId.$statusCode.$grossAmount.$serverKey);

        return hash_equals($expected, $signatureKey);
    }

    /**
     * Charge a platform subscription invoice directly via Midtrans Core API (/v2/charge).
     * Returns direct QR URL or VA number without redirecting to Snap.
     *
     * @param  array{first_name: string, email: string, phone?: string}  $customer
     * @return array{
     *     ok: bool,
     *     message?: string,
     *     transaction_id?: string|null,
     *     transaction_status?: string|null,
     *     va_number?: string|null,
     *     bill_key?: string|null,
     *     biller_code?: string|null,
     *     qr_url?: string|null,
     *     expiry_time?: string|null,
     *     raw?: array<string, mixed>
     * }
     */
    public function chargeCoreApi(
        string $orderId,
        int $grossAmount,
        string $methodCode,
        string $itemName,
        array $customer,
    ): array {
        if (! $this->isConfigured()) {
            return ['ok' => false, 'message' => 'Midtrans server key belum dikonfigurasi.'];
        }

        $serverKey = (string) config('midtrans.server_key');
        $baseUrl = rtrim((string) config('midtrans.core_api_url', 'https://api.sandbox.midtrans.com/v2'), '/');

        $payload = [
            'transaction_details' => [
                'order_id' => $orderId,
                'gross_amount' => $grossAmount,
            ],
            'item_details' => [
                [
                    'id' => 'SUB-'.substr($orderId, 0, 20),
                    'price' => $grossAmount,
                    'quantity' => 1,
                    'name' => mb_substr($itemName, 0, 50),
                ],
            ],
            'customer_details' => [
                'first_name' => $customer['first_name'],
                'email' => $customer['email'],
                'phone' => $customer['phone'] ?? '',
            ],
        ];

        $chargeFields = match ($methodCode) {
            'qris' => ['payment_type' => 'qris'],
            'gopay' => ['payment_type' => 'gopay'],
            'shopeepay' => ['payment_type' => 'shopeepay'],
            'permata_va' => ['payment_type' => 'permata'],
            'mandiri_va' => [
                'payment_type' => 'echannel',
                'echannel' => [
                    'bill_info1' => 'Langganan Inventrack',
                    'bill_info2' => $orderId,
                ],
            ],
            'indomaret' => [
                'payment_type' => 'cstore',
                'cstore' => ['store' => 'indomaret', 'message' => 'Langganan Inventrack'],
            ],
            'alfamart' => [
                'payment_type' => 'cstore',
                'cstore' => ['store' => 'alfamart', 'message' => 'Langganan Inventrack'],
            ],
            default => [
                'payment_type' => 'bank_transfer',
                'bank_transfer' => [
                    'bank' => match ($methodCode) {
                        'bri_va' => 'bri',
                        'bni_va' => 'bni',
                        'cimb_va' => 'cimb',
                        'bsi_va' => 'bsi',
                        'danamon_va' => 'danamon',
                        default => 'bca',
                    },
                ],
            ],
        };

        $payload = array_merge($payload, $chargeFields);

        try {
            $response = Http::withBasicAuth($serverKey, '')
                ->acceptJson()
                ->asJson()
                ->connectTimeout(5)
                ->timeout(15)
                ->post("{$baseUrl}/charge", $payload)
                ->json();
        } catch (ConnectionException|RequestException $e) {
            return ['ok' => false, 'message' => 'Gagal menghubungi Midtrans Core API: '.$e->getMessage()];
        }

        if (! is_array($response)) {
            return ['ok' => false, 'message' => 'Respons Midtrans tidak valid.'];
        }

        $statusCode = (string) ($response['status_code'] ?? '');
        if (! in_array($statusCode, ['200', '201'], true)) {
            return [
                'ok' => false,
                'message' => (string) ($response['status_message'] ?? 'Midtrans menolak transaksi.'),
                'raw' => $response,
            ];
        }

        $vaNumber = $response['va_numbers'][0]['va_number']
            ?? $response['permata_va_number']
            ?? $response['payment_code']
            ?? null;

        $qrUrl = null;
        if (isset($response['actions']) && is_array($response['actions'])) {
            foreach ($response['actions'] as $action) {
                if (($action['name'] ?? '') === 'generate-qr-code' && is_string($action['url'] ?? null)) {
                    $qrUrl = $action['url'];
                    break;
                }
            }
        }

        return [
            'ok' => true,
            'transaction_id' => isset($response['transaction_id']) ? (string) $response['transaction_id'] : null,
            'transaction_status' => isset($response['transaction_status']) ? (string) $response['transaction_status'] : null,
            'va_number' => is_string($vaNumber) ? $vaNumber : null,
            'bill_key' => isset($response['bill_key']) ? (string) $response['bill_key'] : null,
            'biller_code' => isset($response['biller_code']) ? (string) $response['biller_code'] : null,
            'qr_url' => $qrUrl,
            'expiry_time' => isset($response['expiry_time']) ? (string) $response['expiry_time'] : null,
            'raw' => $response,
        ];
    }

    /**
     * Check transaction status via Midtrans Core API GET /v2/{order_id}/status.
     *
     * @return array<string, mixed>|null
     */
    public function checkTransactionStatus(string $orderId): ?array
    {
        if (! $this->isConfigured()) {
            return null;
        }

        $serverKey = (string) config('midtrans.server_key');
        $baseUrl = rtrim((string) config('midtrans.core_api_url', 'https://api.sandbox.midtrans.com/v2'), '/');

        try {
            $response = Http::withBasicAuth($serverKey, '')
                ->acceptJson()
                ->connectTimeout(5)
                ->timeout(10)
                ->get("{$baseUrl}/{$orderId}/status")
                ->json();

            return is_array($response) ? $response : null;
        } catch (ConnectionException|RequestException) {
            return null;
        }
    }
}
