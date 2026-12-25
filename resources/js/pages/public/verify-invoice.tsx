import { Head, Link, router } from '@inertiajs/react';
import {
    Check,
    Copy,
    Search,
    ShieldAlert,
    ShieldCheck,
    Store,
    Truck,
} from 'lucide-react';
import { useState } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { formatDate, formatDateTime, formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type VerifiedOrder = {
    order_number: string;
    status: string;
    payment_status: 'paid' | 'unpaid';
    payment_method: 'cash' | 'midtrans';
    created_at: string | null;
    due_date: string | null;
    paid_at: string | null;
    subtotal_amount: number;
    shipping_distance_km: number | null;
    shipping_cost: number;
    total_amount: number;
    supplier: {
        name: string | null;
        whatsapp: string | null;
        address: string | null;
    };
    tenant: {
        name: string | null;
        owner_name: string | null;
        address: string | null;
    };
    items: Array<{
        id: number;
        product_name: string;
        unit: string;
        qty: number;
        unit_price: number;
        subtotal: number;
    }>;
};

type Props = {
    orderNumber: string;
    hash: string;
    valid: boolean;
    showForm: boolean;
    order: VerifiedOrder | null;
};

export default function VerifyInvoicePage({
    orderNumber,
    hash,
    valid,
    showForm,
    order,
}: Props) {
    const [copied, setCopied] = useState(false);
    const [searchPo, setSearchPo] = useState(orderNumber);
    const [searchHash, setSearchHash] = useState(hash);

    const copyHash = async () => {
        if (!hash) return;
        try {
            await navigator.clipboard.writeText(hash);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            // ignore clipboard errors
        }
    };

    const handleCheck = (e: React.FormEvent) => {
        e.preventDefault();
        const po = searchPo.trim();
        const md5 = searchHash.trim();
        if (!po || !md5) return;
        router.get(`/invoice/verify/${encodeURIComponent(po)}/${encodeURIComponent(md5)}`);
    };

    const isPaid = order?.payment_status === 'paid';

    return (
        <>
            <Head title={order ? `Verifikasi ${order.order_number}` : 'Verifikasi Keaslian Invoice'}>
                <meta
                    name="description"
                    content="Cek keaslian invoice pesanan PO antara toko dan supplier grosir di Inventrack menggunakan nomor pesanan dan kode verifikasi QR."
                />
                <meta
                    name="robots"
                    content={showForm ? 'index, follow' : 'noindex, nofollow'}
                />
            </Head>
            <div className="min-h-screen bg-muted/40 text-foreground">
                {/* Top Brand Bar */}
                <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur-md">
                    <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
                        <Link href="/" className="flex items-center gap-2.5">
                            <img
                                src="/favicon.svg"
                                alt="Inventrack"
                                className="size-8 rounded-lg object-cover shadow-xs"
                            />
                            <div className="leading-tight">
                                <p className="text-sm font-bold tracking-tight">Inventrack</p>
                                <p className="text-[10px] text-muted-foreground">Verifikasi Dokumen</p>
                            </div>
                        </Link>
                        <div className="flex items-center gap-1.5">
                            <ThemeToggle />
                            <Button asChild variant="outline" size="sm" className="h-8 rounded-lg text-xs">
                                <Link href="/invoice/verify">Cek Lain</Link>
                            </Button>
                        </div>
                    </div>
                </header>

                <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
                    {showForm ? (
                        <Card className="mx-auto max-w-md overflow-hidden rounded-2xl border shadow-sm">
                            <div className="h-1.5 bg-primary" />
                            <CardContent className="space-y-5 p-6">
                                <div className="flex items-start gap-3">
                                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                                        <ShieldCheck className="size-5.5" />
                                    </div>
                                    <div>
                                        <h1 className="text-lg font-bold tracking-tight">
                                            Verifikasi Keaslian Invoice
                                        </h1>
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Masukkan nomor PO dan checksum MD5 dari PDF invoice untuk mengecek keaslian dokumen.
                                        </p>
                                    </div>
                                </div>

                                <form onSubmit={handleCheck} className="space-y-3">
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Nomor PO / Invoice</Label>
                                        <Input
                                            value={searchPo}
                                            onChange={(e) => setSearchPo(e.target.value)}
                                            placeholder="Contoh: PO-S01-012"
                                            className="h-10 rounded-xl font-mono text-xs"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Checksum MD5</Label>
                                        <Input
                                            value={searchHash}
                                            onChange={(e) => setSearchHash(e.target.value)}
                                            placeholder="32 karakter kode MD5"
                                            className="h-10 rounded-xl font-mono text-xs"
                                            required
                                        />
                                    </div>
                                    <Button
                                        type="submit"
                                        className="h-10 w-full gap-1.5 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                                    >
                                        <Search className="size-4" />
                                        Cek Keaslian Dokumen
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    ) : valid && order ? (
                        <div className="space-y-4">
                            {/* Verified Hero Card */}
                            <Card className="relative overflow-hidden rounded-2xl border-primary/35 shadow-sm">
                                <div className="h-1.5 bg-primary" />
                                <CardContent className="relative p-5 sm:p-6">
                                    {/* Authentic Rubber Stamp */}
                                    <div
                                        className={cn(
                                            'pointer-events-none absolute top-5 right-5 hidden rotate-[-12deg] rounded-md border-[3px] border-double px-3.5 py-1.5 text-center opacity-80 sm:block',
                                            isPaid
                                                ? 'border-primary text-primary'
                                                : 'border-destructive text-destructive',
                                        )}
                                    >
                                        <p className="text-sm font-black tracking-[0.14em] uppercase leading-tight">
                                            {isPaid ? 'LUNAS' : 'BELUM LUNAS'}
                                        </p>
                                        <p className="mt-0.5 border-t border-current pt-0.5 text-[9px] font-bold tracking-wider uppercase">
                                            {isPaid && order.paid_at
                                                ? formatDate(order.paid_at)
                                                : order.due_date
                                                  ? `TEMPO ${formatDate(order.due_date)}`
                                                  : order.order_number}
                                        </p>
                                    </div>

                                    <div className="flex items-start gap-3">
                                        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                                            <ShieldCheck className="size-6" />
                                        </div>
                                        <div className="min-w-0 space-y-1">
                                            <Badge className="h-5 rounded-full bg-primary/15 px-2.5 text-[10px] font-bold tracking-wide text-primary uppercase">
                                                Dokumen Asli &amp; Terverifikasi
                                            </Badge>
                                            <h1 className="font-mono text-xl font-bold tracking-tight sm:text-2xl">
                                                {order.order_number}
                                            </h1>
                                            <p className="text-xs text-muted-foreground">
                                                Checksum MD5 cocok persis dengan data asli di server Inventrack.
                                            </p>
                                        </div>
                                    </div>

                                    {/* Mobile status badge */}
                                    <div className="mt-3 sm:hidden">
                                        <Badge
                                            variant="secondary"
                                            className={cn(
                                                'font-bold uppercase',
                                                isPaid
                                                    ? 'bg-primary/15 text-primary'
                                                    : 'bg-destructive/15 text-destructive',
                                            )}
                                        >
                                            {isPaid ? 'LUNAS' : 'BELUM LUNAS'}
                                        </Badge>
                                    </div>

                                    <Separator className="my-5" />

                                    {/* Parties */}
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="flex items-start gap-2.5 rounded-xl border bg-muted/25 p-3.5">
                                            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                                                <Truck className="size-4" />
                                            </div>
                                            <div className="min-w-0 text-xs">
                                                <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                                    Penerbit / Supplier
                                                </p>
                                                <p className="mt-0.5 truncate text-sm font-bold">
                                                    {order.supplier.name || '-'}
                                                </p>
                                                {order.supplier.address && (
                                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                        {order.supplier.address}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-2.5 rounded-xl border bg-muted/25 p-3.5">
                                            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                                                <Store className="size-4" />
                                            </div>
                                            <div className="min-w-0 text-xs">
                                                <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                                    Toko Pembeli
                                                </p>
                                                <p className="mt-0.5 truncate text-sm font-bold">
                                                    {order.tenant.name || '-'}
                                                </p>
                                                {order.tenant.owner_name && (
                                                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                        PIC: {order.tenant.owner_name}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Meta strip */}
                                    <div className="mt-4 grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-background/60 sm:grid-cols-3 sm:divide-y-0">
                                        <div className="px-3.5 py-2.5">
                                            <p className="text-[10px] text-muted-foreground">Tanggal Terbit</p>
                                            <p className="mt-0.5 text-xs font-semibold tabular-nums">
                                                {order.created_at ? formatDate(order.created_at) : '-'}
                                            </p>
                                        </div>
                                        <div className="px-3.5 py-2.5">
                                            <p className="text-[10px] text-muted-foreground">Jatuh Tempo</p>
                                            <p className="mt-0.5 text-xs font-semibold tabular-nums">
                                                {order.due_date ? formatDate(order.due_date) : '-'}
                                            </p>
                                        </div>
                                        <div className="col-span-2 px-3.5 py-2.5 sm:col-span-1">
                                            <p className="text-[10px] text-muted-foreground">Metode Pembayaran</p>
                                            <p className="mt-0.5 text-xs font-semibold">
                                                {order.payment_method === 'midtrans'
                                                    ? 'Midtrans Online'
                                                    : 'Tunai / Transfer Manual'}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Items Table */}
                                    <div className="mt-4 overflow-x-auto rounded-xl border">
                                        <table className="w-full text-left text-xs">
                                            <thead className="border-b bg-muted/40 text-[11px] text-muted-foreground">
                                                <tr>
                                                    <th className="px-3 py-2.5 font-semibold">Produk</th>
                                                    <th className="px-3 py-2.5 text-right font-semibold">Qty</th>
                                                    <th className="px-3 py-2.5 text-right font-semibold">Harga</th>
                                                    <th className="px-3 py-2.5 text-right font-semibold">Subtotal</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y">
                                                {order.items.map((item) => (
                                                    <tr key={item.id}>
                                                        <td className="px-3 py-2.5 font-medium">{item.product_name}</td>
                                                        <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                                                            {formatNumber(item.qty)} {item.unit}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums">
                                                            {formatRupiah(item.unit_price)}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums">
                                                            {formatRupiah(item.subtotal)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Totals */}
                                    <div className="mt-4 flex justify-end">
                                        <div className="w-full max-w-xs space-y-1.5 text-xs">
                                            <div className="flex items-center justify-between text-muted-foreground">
                                                <span>Subtotal Barang</span>
                                                <span className="font-medium text-foreground tabular-nums">
                                                    {formatRupiah(order.subtotal_amount)}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-muted-foreground">
                                                <span>
                                                    Ongkos Kirim
                                                    {order.shipping_distance_km !== null
                                                        ? ` (${order.shipping_distance_km} km)`
                                                        : ''}
                                                </span>
                                                <span className="font-medium text-foreground tabular-nums">
                                                    {formatRupiah(order.shipping_cost)}
                                                </span>
                                            </div>
                                            <Separator className="my-2" />
                                            <div className="flex items-center justify-between text-base font-bold">
                                                <span>Total Tagihan</span>
                                                <span className="text-primary tabular-nums">
                                                    {formatRupiah(order.total_amount)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* MD5 Checksum Box */}
                                    <div className="mt-5 flex flex-col gap-2 rounded-xl border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                                Checksum MD5 Dokumen
                                            </p>
                                            <p className="mt-0.5 truncate font-mono text-xs text-foreground">
                                                {hash}
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            className="h-8 shrink-0 gap-1.5 rounded-lg text-xs"
                                            onClick={copyHash}
                                        >
                                            {copied ? (
                                                <>
                                                    <Check className="size-3.5 text-primary" />
                                                    Tersalin
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="size-3.5" />
                                                    Salin MD5
                                                </>
                                            )}
                                        </Button>
                                    </div>

                                    {order.paid_at && (
                                        <p className="mt-3 text-center text-[11px] text-muted-foreground">
                                            Pembayaran tercatat pada {formatDateTime(order.paid_at)}
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    ) : (
                        <Card className="mx-auto max-w-md overflow-hidden rounded-2xl border-destructive/40 shadow-sm">
                            <div className="h-1.5 bg-destructive" />
                            <CardContent className="space-y-4 p-6 text-center">
                                <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
                                    <ShieldAlert className="size-7" />
                                </div>
                                <div>
                                    <Badge variant="destructive" className="mb-2 uppercase">
                                        Verifikasi Gagal
                                    </Badge>
                                    <h1 className="text-lg font-bold">Invoice Tidak Valid</h1>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Nomor PO <strong className="font-mono text-foreground">{orderNumber}</strong> tidak ditemukan atau checksum MD5 tidak cocok dengan dokumen asli di server.
                                    </p>
                                </div>
                                <div className="rounded-xl border bg-muted/30 p-3 font-mono text-[11px] break-all text-muted-foreground">
                                    MD5: {hash}
                                </div>
                                <Button asChild variant="outline" className="h-9 w-full rounded-xl text-xs">
                                    <Link href="/invoice/verify">Coba Cek Invoice Lain</Link>
                                </Button>
                            </CardContent>
                        </Card>
                    )}

                    <p className="mt-6 text-center text-[11px] text-muted-foreground">
                        Sistem Verifikasi Resmi · Inventrack
                    </p>
                </main>
            </div>
        </>
    );
}
