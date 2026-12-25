export function formatRupiah(value: number | string | null | undefined): string {
    const num = Number(value ?? 0);
    if (Number.isNaN(num)) {
        return 'Rp 0';
    }

    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(num);
}

export function formatNumber(value: number | string | null | undefined): string {
    const num = Number(value ?? 0);
    if (Number.isNaN(num)) {
        return '0';
    }

    return new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: 2,
    }).format(num);
}

export function formatDate(value: string | null | undefined): string {
    if (!value) {
        return '-';
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(value));
}

export function formatDateTime(value: string | null | undefined): string {
    if (!value) {
        return '-';
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(value));
}

export function formatQuota(limit: number, used = 0): string {
    if (limit === -1) {
        return 'Unlimited';
    }
    if (limit <= 0) {
        return 'Tidak Tersedia';
    }

    return `${Math.max(0, limit - used)} / ${limit}`;
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string {
    const digits = String(phone ?? '').replace(/\D+/g, '');
    const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;

    return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function getMovementTypeLabel(type: string): string {
    switch (type) {
        case 'stock_in':
            return 'Barang Masuk';
        case 'stock_out':
            return 'Barang Keluar';
        case 'sale':
            return 'Penjualan POS';
        case 'opname':
            return 'Stok Opname';
        case 'void':
            return 'Void Transaksi';
        default:
            return type;
    }
}

export function getPaymentMethodLabel(method: string): string {
    switch (method) {
        case 'cash':
            return 'Tunai';
        case 'transfer':
            return 'Transfer';
        case 'qris':
            return 'QRIS';
        case 'debit':
            return 'Kartu Debit';
        default:
            return method;
    }
}
