import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Clock, Printer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { formatDate, formatDateTime, formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type Props = {
    order: {
        id: number;
        order_number: string;
        status: string;
        payment_status: 'unpaid' | 'paid';
        payment_method: 'cash' | 'midtrans';
        due_date: string | null;
        paid_at: string | null;
        created_at: string | null;
        subtotal_amount: number;
        shipping_distance_km: number | null;
        shipping_cost: number;
        shipping_method: string | null;
        total_amount: number;
        notes: string | null;
        supplier_notes: string | null;
        supplier: {
            name: string | null;
            pic_name: string | null;
            whatsapp: string | null;
            email: string | null;
            address: string | null;
            bank_name: string | null;
            bank_account: string | null;
            bank_holder: string | null;
        };
        tenant: {
            name: string | null;
            owner_name: string | null;
            phone: string | null;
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
    backUrl: string;
    pdfUrl: string;
};

export default function PurchaseOrderInvoice({ order, backUrl, pdfUrl }: Props) {
    const isPaid = order.payment_status === 'paid';

    return (
        <>
            <Head title={`Invoice ${order.order_number}`} />
            <div className="space-y-3 print:p-0">
                {/* Action Bar (hidden when printing) */}
                <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                    <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 rounded-lg text-xs">
                        <Link href={backUrl}>
                            <ArrowLeft className="size-3.5" />
                            Kembali
                        </Link>
                    </Button>
                    <Button
                        asChild
                        size="sm"
                        className="h-9 gap-1.5 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                    >
                        <a href={pdfUrl} target="_blank" rel="noreferrer">
                            <Printer className="size-3.5" />
                            Unduh / Cetak PDF
                        </a>
                    </Button>
                </div>

                {/* Invoice Sheet */}
                <div className="overflow-hidden rounded-xl border bg-card p-4 shadow-xs sm:p-5 print:rounded-none print:border-0 print:p-4 print:shadow-none">
                    {/* Header */}
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="space-y-1">
                            <p className="text-[11px] font-semibold tracking-wider text-primary uppercase">
                                Invoice Purchase Order
                            </p>
                            <h1 className="text-xl font-bold tracking-tight">
                                {order.supplier.name || 'Supplier'}
                            </h1>
                            {order.supplier.address && (
                                <p className="max-w-sm text-xs text-muted-foreground">
                                    {order.supplier.address}
                                </p>
                            )}
                            <p className="text-xs text-muted-foreground">
                                {[order.supplier.whatsapp, order.supplier.email]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </p>
                        </div>

                        <div className="space-y-1.5 sm:text-right">
                            <p className="font-mono text-base font-bold">{order.order_number}</p>
                            <Badge
                                variant="secondary"
                                className={cn(
                                    'gap-1 px-2.5 py-0.5 text-[11px] font-semibold',
                                    isPaid
                                        ? 'bg-primary/15 text-primary'
                                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
                                )}
                            >
                                {isPaid ? (
                                    <CheckCircle2 className="size-3.5" />
                                ) : (
                                    <Clock className="size-3.5" />
                                )}
                                {isPaid ? 'LUNAS' : 'BELUM LUNAS'}
                            </Badge>
                            <p className="text-[11px] text-muted-foreground">
                                Tanggal: {order.created_at ? formatDate(order.created_at) : '-'}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                                Jatuh Tempo: {order.due_date ? formatDate(order.due_date) : '-'}
                            </p>
                        </div>
                    </div>

                    <Separator className="my-5" />

                    {/* Bill To & Payment Info */}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1 text-xs">
                            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                Ditagihkan Kepada
                            </p>
                            <p className="text-sm font-bold">{order.tenant.name || 'Toko'}</p>
                            {order.tenant.owner_name && (
                                <p className="text-muted-foreground">PIC: {order.tenant.owner_name}</p>
                            )}
                            {order.tenant.phone && (
                                <p className="text-muted-foreground">{order.tenant.phone}</p>
                            )}
                            {order.tenant.address && (
                                <p className="text-muted-foreground">{order.tenant.address}</p>
                            )}
                        </div>

                        <div className="space-y-1 text-xs sm:text-right">
                            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                Informasi Pembayaran
                            </p>
                            <p className="font-semibold">
                                Metode:{' '}
                                {order.payment_method === 'midtrans'
                                    ? 'Midtrans (Online)'
                                    : 'Tunai / Transfer Manual'}
                            </p>
                            {order.paid_at && (
                                <p className="text-primary">
                                    Dibayar: {formatDateTime(order.paid_at)}
                                </p>
                            )}
                            {order.supplier.bank_name && order.supplier.bank_account && (
                                <p className="text-muted-foreground">
                                    {order.supplier.bank_name} ·{' '}
                                    <span className="font-mono font-semibold text-foreground">
                                        {order.supplier.bank_account}
                                    </span>
                                    {order.supplier.bank_holder
                                        ? ` a/n ${order.supplier.bank_holder}`
                                        : ''}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Items Table */}
                    <div className="mt-6 overflow-x-auto rounded-xl border">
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
                                        <td className="px-3 py-2.5 text-right tabular-nums">
                                            {formatNumber(item.qty)} {item.unit}
                                        </td>
                                        <td className="px-3 py-2.5 text-right tabular-nums">
                                            {formatRupiah(item.unit_price)}
                                        </td>
                                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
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

                    {(order.notes || order.supplier_notes) && (
                        <div className="mt-6 space-y-2 rounded-xl border bg-muted/20 p-3 text-xs">
                            {order.notes && (
                                <p>
                                    <span className="font-semibold">Catatan Toko:</span>{' '}
                                    <span className="text-muted-foreground">{order.notes}</span>
                                </p>
                            )}
                            {order.supplier_notes && (
                                <p>
                                    <span className="font-semibold">Catatan Supplier:</span>{' '}
                                    <span className="text-muted-foreground">
                                        {order.supplier_notes}
                                    </span>
                                </p>
                            )}
                        </div>
                    )}

                    <p className="mt-8 text-center text-[10px] text-muted-foreground">
                        Invoice ini dibuat otomatis melalui AI-POS SaaS. Terima kasih atas kerja sama Anda.
                    </p>
                </div>
            </div>
        </>
    );
}
