<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Struk {{ $transaction->invoice_number }}</title>
    <style>
        @page {
            margin: 10px 12px;
        }
        * {
            box-sizing: border-box;
        }
        body {
            font-family: DejaVu Sans, sans-serif;
            font-size: 9px;
            line-height: 1.35;
            color: #111827;
            margin: 0;
            padding: 0;
        }
        .center { text-align: center; }
        .right { text-align: right; }
        .bold { font-weight: bold; }
        .muted { color: #4b5563; }
        .store-name {
            font-size: 12px;
            font-weight: bold;
            margin-bottom: 2px;
        }
        .small { font-size: 8px; }
        .divider {
            border-top: 1px dashed #6b7280;
            margin: 6px 0;
        }
        table {
            width: 100%;
            border-collapse: collapse;
        }
        td {
            padding: 1px 0;
            vertical-align: top;
        }
        .item-name {
            font-weight: bold;
            padding-top: 3px;
        }
        .total-row td {
            font-size: 10px;
            font-weight: bold;
            padding-top: 3px;
        }
        .void-badge {
            display: inline-block;
            border: 1.5px solid #dc2626;
            color: #dc2626;
            font-weight: bold;
            font-size: 9px;
            padding: 2px 8px;
            margin: 4px 0;
            letter-spacing: 1px;
        }
    </style>
</head>
<body>
    <div class="center">
        <div class="store-name">{{ $tenant->name }}</div>
        @if($tenant->address)
            <div class="small muted">{{ $tenant->address }}</div>
        @endif
        @if($tenant->phone)
            <div class="small muted">Telp: {{ $tenant->phone }}</div>
        @endif
        @if($transaction->status === 'void')
            <div class="void-badge">DIBATALKAN (VOID)</div>
        @endif
    </div>

    <div class="divider"></div>

    <table class="small">
        <tr>
            <td class="muted">No. Struk</td>
            <td class="right bold">{{ $transaction->invoice_number }}</td>
        </tr>
        <tr>
            <td class="muted">Tanggal</td>
            <td class="right">{{ $createdAtFormatted }} WIB</td>
        </tr>
        @if($transaction->user?->name)
        <tr>
            <td class="muted">Kasir</td>
            <td class="right">{{ $transaction->user->name }}</td>
        </tr>
        @endif
        @if($transaction->customer_name)
        <tr>
            <td class="muted">Pelanggan</td>
            <td class="right">{{ $transaction->customer_name }}</td>
        </tr>
        @endif
    </table>

    <div class="divider"></div>

    <table>
        @foreach($transaction->items as $item)
            <tr>
                <td colspan="2" class="item-name">{{ $item->product_name }}</td>
            </tr>
            <tr class="small muted">
                <td>
                    {{ rtrim(rtrim(number_format((float) $item->qty, 2, ',', '.'), '0'), ',') }}
                    {{ $item->unit }}
                    &times; Rp {{ number_format((float) $item->unit_price, 0, ',', '.') }}
                </td>
                <td class="right bold" style="color: #111827;">
                    Rp {{ number_format((float) $item->subtotal, 0, ',', '.') }}
                </td>
            </tr>
            @if((float) $item->discount_amount > 0)
            <tr class="small muted">
                <td colspan="2">Diskon item: -Rp {{ number_format((float) $item->discount_amount, 0, ',', '.') }}</td>
            </tr>
            @endif
        @endforeach
    </table>

    <div class="divider"></div>

    <table>
        <tr>
            <td class="muted">Subtotal</td>
            <td class="right">Rp {{ number_format((float) $transaction->subtotal, 0, ',', '.') }}</td>
        </tr>
        @if((float) $transaction->discount_amount > 0)
        <tr>
            <td class="muted">Diskon</td>
            <td class="right">-Rp {{ number_format((float) $transaction->discount_amount, 0, ',', '.') }}</td>
        </tr>
        @endif
        @if((float) $transaction->tax_amount > 0)
        <tr>
            <td class="muted">Pajak ({{ rtrim(rtrim(number_format((float) $transaction->tax_rate, 2, '.', ''), '0'), '.') }}%)</td>
            <td class="right">Rp {{ number_format((float) $transaction->tax_amount, 0, ',', '.') }}</td>
        </tr>
        @endif
        <tr class="total-row">
            <td>TOTAL</td>
            <td class="right">Rp {{ number_format((float) $transaction->total_amount, 0, ',', '.') }}</td>
        </tr>
        <tr>
            <td class="muted">Bayar ({{ $paymentLabel }})</td>
            <td class="right">Rp {{ number_format((float) $transaction->amount_paid, 0, ',', '.') }}</td>
        </tr>
        <tr>
            <td class="muted">Kembali</td>
            <td class="right bold">Rp {{ number_format((float) $transaction->change_amount, 0, ',', '.') }}</td>
        </tr>
    </table>

    @if($transaction->notes)
        <div class="divider"></div>
        <div class="small muted">Catatan: {{ $transaction->notes }}</div>
    @endif

    <div class="divider"></div>

    <div class="center small muted">
        <div>{{ $tenant->receipt_footer ?: 'Terima kasih telah berbelanja!' }}</div>
    </div>
</body>
</html>
