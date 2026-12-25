<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Invoice {{ $invoice->invoice_number }}</title>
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
        .stamp-lunas {
            position: absolute;
            top: 30px;
            right: 175px;
            transform: rotate(-10deg);
            border: 3px solid #16a34a;
            border-radius: 6px;
            padding: 4px 12px;
            color: #16a34a;
            font-size: 14px;
            font-weight: bold;
            letter-spacing: 0.14em;
            text-transform: uppercase;
            text-align: center;
            opacity: 0.88;
        }
        .stamp-sub {
            display: block;
            font-size: 7px;
            letter-spacing: 0.06em;
            margin-top: 1px;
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
            font-size: 9.2px;
        }
        .invoice-no {
            font-size: 12.5px;
            font-weight: bold;
            color: #09090b;
            font-family: DejaVu Sans Mono, monospace;
            margin-bottom: 4px;
        }
        .divider {
            border: 0;
            border-top: 1px solid #e4e4e7;
            margin: 12px 0;
        }
        .info-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 14px;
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
        .party-name {
            font-size: 12px;
            font-weight: bold;
            color: #09090b;
            margin-bottom: 2px;
        }
        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 14px;
        }
        .items-table th {
            background-color: #f4f4f5;
            color: #3f3f46;
            font-size: 8.5px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            text-align: left;
            padding: 8px 10px;
            border-top: 1px solid #e4e4e7;
            border-bottom: 1px solid #e4e4e7;
        }
        .items-table td {
            padding: 9px 10px;
            border-bottom: 1px solid #f4f4f5;
            font-size: 10px;
        }
        .right {
            text-align: right;
        }
        .totals-table {
            width: 45%;
            margin-left: auto;
            border-collapse: collapse;
            margin-bottom: 14px;
        }
        .totals-table td {
            padding: 4px 0;
            font-size: 9.8px;
        }
        .totals-table .label {
            color: #52525b;
        }
        .totals-table .val {
            text-align: right;
            font-weight: bold;
            color: #18181b;
        }
        .totals-table .grand td {
            border-top: 1.5px solid #18181b;
            padding-top: 7px;
            font-size: 12px;
            font-weight: bold;
        }
        .totals-table .grand .val {
            color: #ea580c;
            font-size: 13px;
        }
        .note-box {
            background-color: #fafafa;
            border: 1px solid #e4e4e7;
            border-radius: 6px;
            padding: 8px 12px;
            font-size: 8.8px;
            color: #52525b;
            margin-bottom: 12px;
        }
        .footer {
            border-top: 1px solid #e4e4e7;
            padding-top: 8px;
            text-align: center;
            color: #71717a;
            font-size: 8px;
        }
        .mono {
            font-family: DejaVu Sans Mono, monospace;
        }
    </style>
</head>
<body>
    <div class="accent-bar"></div>

    <div class="stamp-lunas">
        LUNAS
        <span class="stamp-sub">{{ $paidDateShort }}</span>
    </div>

    <table class="header-table">
        <tr>
            <td style="width: 58%;">
                <div class="eyebrow">Invoice Langganan AI</div>
                <div class="company-name">AI-POS SaaS</div>
                <div class="muted">Platform Kasir &amp; Manajemen Stok Berbasis AI</div>
                <div class="muted">Pembayaran Otomatis via Midtrans Core API</div>
            </td>
            <td style="width: 42%;" class="right">
                <div class="invoice-no">{{ $invoice->invoice_number }}</div>
                <div class="muted">Tanggal Bayar: <strong>{{ $paidAtFormatted }}</strong></div>
                <div class="muted">Berlaku s/d: <strong>{{ $endsAtFormatted }}</strong></div>
            </td>
        </tr>
    </table>

    <hr class="divider">

    <table class="info-table">
        <tr>
            <td style="padding-right: 16px;">
                <div class="section-label">Ditagihkan Kepada</div>
                <div class="party-name">{{ $supplierName }}</div>
                @if(!empty($supplierPic))
                    <div class="muted">PIC: {{ $supplierPic }}</div>
                @endif
                @if(!empty($supplierEmail))
                    <div class="muted">{{ $supplierEmail }}</div>
                @endif
                @if(!empty($supplierPhone))
                    <div class="muted">{{ $supplierPhone }}</div>
                @endif
            </td>
            <td class="right">
                <div class="section-label">Informasi Pembayaran</div>
                <div class="party-name">{{ $methodName }}</div>
                @if(!empty($invoice->va_number))
                    <div class="muted">VA: <span class="mono">{{ $invoice->va_number }}</span></div>
                @endif
                @if(!empty($invoice->midtrans_transaction_id))
                    <div class="muted">ID Transaksi: <span class="mono">{{ $invoice->midtrans_transaction_id }}</span></div>
                @endif
                <div class="muted">Status: <strong style="color: #16a34a;">Terverifikasi Otomatis</strong></div>
            </td>
        </tr>
    </table>

    <table class="items-table">
        <thead>
            <tr>
                <th style="width: 6%;">#</th>
                <th style="width: 48%;">Deskripsi Layanan</th>
                <th style="width: 14%;">Durasi</th>
                <th style="width: 14%;">Kuota AI</th>
                <th style="width: 18%;" class="right">Nominal</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td>1</td>
                <td>
                    <strong>Paket {{ $planName }}</strong>
                    <div class="muted">Akses fitur AI kamera barang masuk &amp; keluar gudang supplier</div>
                </td>
                <td>{{ $durationDays }} hari</td>
                <td>{{ $aiQuotaLabel }}</td>
                <td class="right"><strong>Rp {{ number_format($subtotal, 0, ',', '.') }}</strong></td>
            </tr>
        </tbody>
    </table>

    <table class="totals-table">
        <tr>
            <td class="label">Subtotal Paket</td>
            <td class="val">Rp {{ number_format($subtotal, 0, ',', '.') }}</td>
        </tr>
        <tr>
            <td class="label">Biaya Admin ({{ $methodName }})</td>
            <td class="val">Rp {{ number_format($adminFee, 0, ',', '.') }}</td>
        </tr>
        <tr class="grand">
            <td>Total Dibayar</td>
            <td class="val">Rp {{ number_format($total, 0, ',', '.') }}</td>
        </tr>
    </table>

    <div class="note-box">
        <strong>Catatan:</strong> Invoice ini merupakan bukti pembayaran sah yang diterbitkan secara otomatis oleh sistem AI-POS SaaS setelah pembayaran terkonfirmasi oleh Midtrans.
    </div>

    <div class="footer">
        Invoice ini diterbitkan secara otomatis melalui AI-POS SaaS · Dicetak pada {{ $printedAt }}
    </div>
</body>
</html>
