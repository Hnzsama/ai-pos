<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Invoice {{ $order->order_number }}</title>
    <style>
        @page {
            margin: 22px 28px 18px 28px;
        }
        * {
            box-sizing: border-box;
        }
        body {
            font-family: DejaVu Sans, Helvetica, Arial, sans-serif;
            font-size: 10.5px;
            color: #18181b;
            line-height: 1.4;
            margin: 0;
            padding: 0;
            position: relative;
        }
        .accent-bar {
            height: 4px;
            background-color: #ea580c;
            margin-bottom: 14px;
        }
        .header-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 10px;
        }
        .header-table td {
            vertical-align: top;
        }
        .eyebrow {
            font-size: 8.5px;
            font-weight: bold;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #ea580c;
            margin-bottom: 3px;
        }
        .company-name {
            font-size: 17px;
            font-weight: bold;
            color: #09090b;
            margin: 0 0 3px 0;
        }
        .muted {
            color: #52525b;
            font-size: 9.5px;
        }
        .invoice-no {
            font-size: 13.5px;
            font-weight: bold;
            color: #09090b;
            margin-bottom: 4px;
        }
        .divider {
            border: 0;
            border-top: 1px solid #e4e4e7;
            margin: 10px 0;
        }
        .info-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 12px;
        }
        .info-table td {
            vertical-align: top;
            width: 50%;
        }
        .section-label {
            font-size: 8px;
            font-weight: bold;
            letter-spacing: 0.07em;
            text-transform: uppercase;
            color: #71717a;
            margin-bottom: 3px;
        }
        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 4px;
            margin-bottom: 12px;
        }
        .items-table thead th {
            background-color: #f4f4f5;
            border-top: 1px solid #e4e4e7;
            border-bottom: 1px solid #e4e4e7;
            padding: 6px 8px;
            font-size: 9px;
            font-weight: bold;
            color: #3f3f46;
            text-align: left;
        }
        .items-table tbody td {
            padding: 6px 8px;
            border-bottom: 1px solid #f4f4f5;
            font-size: 10px;
        }
        .text-right {
            text-align: right;
        }
        .text-center {
            text-align: center;
        }
        .bottom-grid {
            width: 100%;
            border-collapse: collapse;
            margin-top: 4px;
        }
        .bottom-grid td {
            vertical-align: top;
        }
        .qr-box {
            border: 1px solid #e4e4e7;
            border-radius: 5px;
            padding: 6px 8px;
            background-color: #fafafa;
        }
        .qr-inner {
            border-collapse: collapse;
        }
        .qr-inner td {
            vertical-align: middle;
        }
        .totals-table {
            width: 230px;
            border-collapse: collapse;
            margin-left: auto;
        }
        .totals-table td {
            padding: 3.5px 0;
            font-size: 10px;
        }
        .grand-total td {
            border-top: 1.5px solid #18181b;
            padding-top: 6px;
            font-size: 12.5px;
            font-weight: bold;
        }
        .grand-total .amount {
            color: #ea580c;
        }
        .notes-box {
            margin-top: 12px;
            padding: 7px 10px;
            background-color: #fafafa;
            border: 1px solid #e4e4e7;
            border-radius: 5px;
            font-size: 9.5px;
        }
        .footer {
            margin-top: 14px;
            padding-top: 8px;
            border-top: 1px solid #e4e4e7;
            text-align: center;
            font-size: 8.5px;
            color: #71717a;
        }
        /* Authentic tilted rubber stamp centered cleanly inside header whitespace */
        .rubber-stamp {
            position: fixed;
            top: 30px;
            right: 160px;
            transform: rotate(-10deg);
            padding: 4px 11px;
            border-radius: 5px;
            text-align: center;
            opacity: 0.78;
            z-index: 10;
        }
        .stamp-unpaid {
            border: 3px double #b91c1c;
            color: #b91c1c;
        }
        .stamp-paid {
            border: 3px double #15803d;
            color: #15803d;
        }
        .stamp-title {
            font-size: 13.5px;
            font-weight: bold;
            letter-spacing: 0.14em;
            line-height: 1.1;
        }
        .stamp-sub {
            font-size: 6.8px;
            font-weight: bold;
            letter-spacing: 0.08em;
            margin-top: 2px;
            border-top: 1px solid currentColor;
            padding-top: 1.5px;
        }
        .hash-text {
            font-family: DejaVu Sans Mono, monospace;
            font-size: 7px;
            color: #52525b;
            word-break: break-all;
            margin-top: 2px;
        }
    </style>
</head>
<body>
    @php
        $isPaid = $order->payment_status === 'paid';
        $subtotal = $order->subtotal_amount > 0 ? $order->subtotal_amount : $order->total_amount;
        $rupiah = fn ($val): string => 'Rp ' . number_format((float) $val, 0, ',', '.');
    @endphp

    <!-- Rubber Stamp -->
    <div class="rubber-stamp {{ $isPaid ? 'stamp-paid' : 'stamp-unpaid' }}">
        <div class="stamp-title">{{ $isPaid ? 'LUNAS' : 'BELUM LUNAS' }}</div>
        <div class="stamp-sub">
            {{ $isPaid && $order->paid_at ? $order->paid_at->translatedFormat('d M Y') : ($order->due_date ? 'TEMPO ' . $order->due_date->translatedFormat('d M Y') : $order->order_number) }}
        </div>
    </div>

    <div class="accent-bar"></div>

    <table class="header-table">
        <tr>
            <td style="width: 62%;">
                <div class="eyebrow">Invoice Purchase Order</div>
                <div class="company-name">{{ $order->supplierProfile?->name ?? 'Supplier' }}</div>
                @if ($order->supplierProfile?->address)
                    <div class="muted">{{ $order->supplierProfile->address }}</div>
                @endif
                <div class="muted">
                    {{ collect([$order->supplierProfile?->whatsapp, $order->supplierProfile?->email])->filter()->implode(' · ') }}
                </div>
            </td>
            <td style="width: 38%;" class="text-right">
                <div class="invoice-no">{{ $order->order_number }}</div>
                <div class="muted">Tanggal: {{ $order->created_at?->translatedFormat('d M Y') ?? '-' }}</div>
                <div class="muted">Jatuh Tempo: {{ $order->due_date?->translatedFormat('d M Y') ?? '-' }}</div>
            </td>
        </tr>
    </table>

    <hr class="divider">

    <table class="info-table">
        <tr>
            <td>
                <div class="section-label">Ditagihkan Kepada</div>
                <div style="font-size: 12px; font-weight: bold; margin-bottom: 2px;">
                    {{ $order->tenant?->name ?? 'Toko' }}
                </div>
                @if ($order->tenant?->owner_name)
                    <div class="muted">PIC: {{ $order->tenant->owner_name }}</div>
                @endif
                @if ($order->tenant?->phone)
                    <div class="muted">{{ $order->tenant->phone }}</div>
                @endif
                @if ($order->tenant?->address)
                    <div class="muted">{{ $order->tenant->address }}</div>
                @endif
            </td>
            <td class="text-right">
                <div class="section-label">Informasi Pembayaran</div>
                <div style="font-weight: bold; margin-bottom: 2px;">
                    Metode: {{ $order->payment_method === 'midtrans' ? 'Midtrans (Online)' : 'Tunai / Transfer Manual' }}
                </div>
                @if ($order->paid_at)
                    <div style="color: #166534; font-size: 9.5px; margin-bottom: 2px;">
                        Dibayar: {{ $order->paid_at->translatedFormat('d M Y H:i') }}
                    </div>
                @endif
                @if ($order->supplierProfile?->bank_name && $order->supplierProfile?->bank_account)
                    <div class="muted">
                        {{ $order->supplierProfile->bank_name }} ·
                        <strong style="color: #18181b;">{{ $order->supplierProfile->bank_account }}</strong>
                        @if ($order->supplierProfile->bank_holder)
                            a/n {{ $order->supplierProfile->bank_holder }}
                        @endif
                    </div>
                @endif
            </td>
        </tr>
    </table>

    <table class="items-table">
        <thead>
            <tr>
                <th style="width: 6%;" class="text-center">#</th>
                <th style="width: 44%;">Produk</th>
                <th style="width: 14%;" class="text-right">Qty</th>
                <th style="width: 18%;" class="text-right">Harga Satuan</th>
                <th style="width: 18%;" class="text-right">Subtotal</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($order->items as $idx => $item)
                <tr>
                    <td class="text-center muted">{{ $idx + 1 }}</td>
                    <td><strong>{{ $item->product_name }}</strong></td>
                    <td class="text-right">{{ rtrim(rtrim(number_format((float) $item->qty, 2, ',', '.'), '0'), ',') }} {{ $item->unit }}</td>
                    <td class="text-right">{{ $rupiah($item->unit_price) }}</td>
                    <td class="text-right"><strong>{{ $rupiah($item->subtotal) }}</strong></td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table class="bottom-grid">
        <tr>
            <td style="width: 54%; padding-right: 14px;">
                @if (! empty($qrDataUri))
                    <div class="qr-box">
                        <table class="qr-inner">
                            <tr>
                                <td style="width: 60px; padding-right: 8px;">
                                    <img src="{{ $qrDataUri }}" alt="QR Verifikasi" style="width: 56px; height: 56px;">
                                </td>
                                <td>
                                    <div style="font-size: 8.5px; font-weight: bold; color: #18181b;">
                                        Verifikasi Keaslian Invoice
                                    </div>
                                    <div style="font-size: 7.5px; color: #52525b; margin-top: 1px;">
                                        Scan QR dengan kamera/scanner biasa untuk membuka link verifikasi asli.
                                    </div>
                                    <div class="hash-text">
                                        MD5: {{ $verificationHash }}
                                    </div>
                                    <div style="font-size: 6.5px; color: #ea580c; margin-top: 2px; word-break: break-all;">
                                        {{ $verificationUrl }}
                                    </div>
                                </td>
                            </tr>
                        </table>
                    </div>
                @endif
            </td>
            <td style="width: 46%;">
                <table class="totals-table">
                    <tr>
                        <td class="muted">Subtotal Barang</td>
                        <td class="text-right">{{ $rupiah($subtotal) }}</td>
                    </tr>
                    <tr>
                        <td class="muted">
                            Ongkos Kirim
                            @if ($order->shipping_distance_km !== null)
                                ({{ number_format((float) $order->shipping_distance_km, 2, ',', '.') }} km)
                            @endif
                        </td>
                        <td class="text-right">{{ $rupiah($order->shipping_cost) }}</td>
                    </tr>
                    <tr class="grand-total">
                        <td>Total Tagihan</td>
                        <td class="text-right amount">{{ $rupiah($order->total_amount) }}</td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    @if ($order->notes || $order->supplier_notes)
        <div class="notes-box">
            @if ($order->notes)
                <div><strong>Catatan Toko:</strong> {{ $order->notes }}</div>
            @endif
            @if ($order->supplier_notes)
                <div style="margin-top: 2px;"><strong>Catatan Supplier:</strong> {{ $order->supplier_notes }}</div>
            @endif
        </div>
    @endif

    <div class="footer">
        Invoice ini diterbitkan otomatis melalui AI-POS SaaS &middot; Dicetak {{ now()->translatedFormat('d M Y H:i') }}
    </div>
</body>
</html>
