<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verifikasi Invoice {{ $orderNumber }}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: #f4f4f5;
            color: #18181b;
            margin: 0;
            padding: 24px 16px;
        }
        .card {
            max-width: 480px;
            margin: 40px auto;
            background: #fff;
            border: 1px solid #e4e4e7;
            border-radius: 14px;
            padding: 28px;
            box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
        }
        .badge {
            display: inline-block;
            padding: 5px 12px;
            border-radius: 999px;
            font-size: 12px;
            font-weight: 700;
            margin-bottom: 14px;
        }
        .valid {
            background: #dcfce7;
            color: #166534;
        }
        .invalid {
            background: #fee2e2;
            color: #991b1b;
        }
        h1 {
            font-size: 20px;
            margin: 0 0 6px 0;
        }
        p {
            font-size: 13px;
            color: #52525b;
            margin: 0 0 18px 0;
            line-height: 1.5;
        }
        .row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            border-bottom: 1px solid #f4f4f5;
            font-size: 13px;
        }
        .row:last-child {
            border-bottom: 0;
        }
        .label {
            color: #71717a;
        }
        .val {
            font-weight: 600;
            text-align: right;
        }
        .mono {
            font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
            font-size: 11px;
            word-break: break-all;
            background: #f4f4f5;
            padding: 8px 10px;
            border-radius: 8px;
            margin-top: 14px;
            color: #3f3f46;
        }
    </style>
</head>
<body>
    <div class="card">
        @if (! empty($showForm))
            <h1>Verifikasi Keaslian Invoice</h1>
            <p>Masukkan nomor PO dan checksum MD5 yang tertera pada dokumen invoice untuk mengecek keasliannya.</p>
            <form method="GET" action="{{ route('invoice.verify.form') }}" style="display:flex;flex-direction:column;gap:10px;">
                <input
                    type="text"
                    name="order_number"
                    placeholder="No. PO (contoh: PO-S01-012)"
                    required
                    style="padding:10px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:13px;"
                >
                <input
                    type="text"
                    name="hash"
                    placeholder="Checksum MD5"
                    required
                    style="padding:10px 12px;border:1px solid #d4d4d8;border-radius:8px;font-size:13px;font-family:monospace;"
                >
                <button
                    type="submit"
                    style="padding:10px 14px;border:0;border-radius:8px;background:#ea580c;color:#fff;font-size:13px;font-weight:700;cursor:pointer;"
                >
                    Cek Keaslian Invoice
                </button>
            </form>
        @elseif ($valid && $order)
            <span class="badge valid">✓ DOKUMEN ASLI &amp; TERVERIFIKASI</span>
            <h1>Invoice {{ $order->order_number }}</h1>
            <p>Checksum MD5 cocok dengan data asli di server AI-POS SaaS.</p>
            <div class="row">
                <span class="label">Supplier</span>
                <span class="val">{{ $order->supplierProfile?->name ?? '-' }}</span>
            </div>
            <div class="row">
                <span class="label">Toko Pembeli</span>
                <span class="val">{{ $order->tenant?->name ?? '-' }}</span>
            </div>
            <div class="row">
                <span class="label">Tanggal PO</span>
                <span class="val">{{ $order->created_at?->translatedFormat('d M Y') ?? '-' }}</span>
            </div>
            <div class="row">
                <span class="label">Status Pembayaran</span>
                <span class="val">{{ $order->payment_status === 'paid' ? 'LUNAS' : 'BELUM LUNAS' }}</span>
            </div>
            <div class="row">
                <span class="label">Total Tagihan</span>
                <span class="val">Rp {{ number_format((float) $order->total_amount, 0, ',', '.') }}</span>
            </div>
            <div class="mono">MD5: {{ $hash }}</div>
        @else
            <span class="badge invalid">✕ VERIFIKASI GAGAL</span>
            <h1>Invoice Tidak Valid</h1>
            <p>Nomor PO <strong>{{ $orderNumber }}</strong> tidak ditemukan atau checksum MD5 tidak cocok dengan dokumen asli di server.</p>
            <div class="mono">MD5: {{ $hash }}</div>
        @endif
    </div>
</body>
</html>
