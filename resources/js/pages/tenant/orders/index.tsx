import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    CheckCircle2,
    ChevronRight,
    Clock,
    CreditCard,
    FileText,
    MessageCircle,
    PackageCheck,
    Plus,
    ReceiptText,
    Trash2,
    Truck,
    XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Combobox } from '@/components/combobox';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CurrencyInput } from '@/components/currency-input';
import { buildWhatsAppUrl, formatDate, formatDateTime, formatNumber, formatRupiah } from '@/lib/format';

type OrderRow = {
    id: number;
    order_number: string;
    supplier_name: string;
    supplier_whatsapp: string | null;
    status: 'pending' | 'confirmed' | 'shipped' | 'received' | 'cancelled';
    payment_status: 'unpaid' | 'paid';
    payment_method: 'cash' | 'midtrans';
    midtrans_redirect_url: string | null;
    due_date: string | null;
    subtotal_amount: number;
    shipping_distance_km: number | null;
    shipping_cost: number;
    shipping_method: string | null;
    total_amount: number;
    notes: string | null;
    supplier_notes: string | null;
    created_at: string;
    items: Array<{
        id: number;
        product_id: number | null;
        product_name: string;
        unit: string;
        unit_qty: number;
        unit_note: string | null;
        qty: number;
        unit_price: number;
        subtotal: number;
    }>;
};

type SupplierCatalogOption = {
    id: number;
    name: string;
    supplier_type: string | null;
    whatsapp: string | null;
    midtrans_enabled: boolean;
    distance_km: number | null;
    products: Array<{
        id: number;
        name: string;
        unit: string;
        unit_qty: number;
        unit_note: string | null;
        price: number;
        min_order_qty: number;
        stock: number;
    }>;
};

type Props = {
    orders: OrderRow[];
    supplierProfiles: SupplierCatalogOption[];
    storeProducts: Array<{ id: number; name: string; unit: string; stock: number }>;
};

const statusMeta: Record<OrderRow['status'], { label: string; className: string; icon: typeof Clock }> = {
    pending: { label: 'Menunggu', className: 'bg-amber-500/15 text-amber-700 dark:text-amber-300', icon: Clock },
    confirmed: { label: 'Diproses', className: 'bg-primary/15 text-primary', icon: CheckCircle2 },
    shipped: { label: 'Dikirim', className: 'bg-sky-500/15 text-sky-700 dark:text-sky-300', icon: Truck },
    received: { label: 'Diterima', className: 'bg-primary/15 text-primary', icon: PackageCheck },
    cancelled: { label: 'Dibatalkan', className: 'bg-destructive/15 text-destructive', icon: XCircle },
};

type ShippingEstimate = {
    distance_km: number | null;
    duration_min: number | null;
    shipping_cost: number;
    method: string;
    source: 'osrm' | 'haversine' | 'flat';
    breakdown: string;
};

type ReceiveLineState = {
    item_id: number;
    product_name: string;
    unit: string;
    unit_qty: number;
    unit_note: string | null;
    qty: number;
    subtotal: number;
    action: 'link' | 'create' | 'skip';
    product_id: string;
    qty_in: string;
    new_product_name: string;
    new_product_unit: string;
    new_product_selling_price: string;
};

export default function TenantOrdersIndex({ orders, supplierProfiles, storeProducts }: Props) {
    const [createOpen, setCreateOpen] = useState(false);
    const [detailTarget, setDetailTarget] = useState<OrderRow | null>(null);
    const [receiveTarget, setReceiveTarget] = useState<OrderRow | null>(null);
    const [receiveLines, setReceiveLines] = useState<ReceiveLineState[]>([]);
    const [receiving, setReceiving] = useState(false);
    const [selectedSupplierId, setSelectedSupplierId] = useState<string>(
        supplierProfiles[0] ? String(supplierProfiles[0].id) : '',
    );
    const [notes, setNotes] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'midtrans'>('cash');
    const [lines, setLines] = useState<Array<{ supplier_product_id: string; product_id: string; qty: string }>>([]);
    const [shippingEstimate, setShippingEstimate] = useState<ShippingEstimate | null>(null);
    const [loadingShipping, setLoadingShipping] = useState(false);

    const activeSupplier = supplierProfiles.find((s) => String(s.id) === selectedSupplierId);

    useEffect(() => {
        if (!createOpen || !selectedSupplierId) {
            return;
        }
        let cancelled = false;
        setLoadingShipping(true);
        fetch(`/tenant/orders/shipping-estimate?supplier_profile_id=${encodeURIComponent(selectedSupplierId)}`, {
            headers: { Accept: 'application/json' },
        })
            .then((res) => (res.ok ? res.json() : null))
            .then((data: ShippingEstimate | null) => {
                if (!cancelled && data) {
                    setShippingEstimate(data);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setShippingEstimate(null);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoadingShipping(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [createOpen, selectedSupplierId]);

    const findBestStoreProductId = (supplierProductName: string): string => {
        const lower = supplierProductName.toLowerCase();
        const found = storeProducts.find((p) => {
            const pn = p.name.toLowerCase();
            return pn === lower || lower.includes(pn) || pn.includes(lower);
        });
        return found ? String(found.id) : 'none';
    };

    const addLine = () => {
        const firstProd = activeSupplier?.products[0];
        if (!firstProd) return;
        setLines((prev) => [
            ...prev,
            {
                supplier_product_id: String(firstProd.id),
                product_id: findBestStoreProductId(firstProd.name),
                qty: String(firstProd.min_order_qty || 1),
            },
        ]);
    };

    const storeProductOptions = useMemo(
        () =>
            storeProducts.map((p) => ({
                value: String(p.id),
                label: `${p.name} (Stok: ${formatNumber(p.stock)} ${p.unit})`,
            })),
        [storeProducts],
    );

    const openReceiveDrawer = (order: OrderRow) => {
        setDetailTarget(null);
        setReceiveTarget(order);
        setReceiveLines(
            order.items.map((item) => {
                const factor = Math.max(1, item.unit_qty || 1);
                const defaultQtyIn = Math.max(1, Math.round(item.qty * factor * 100) / 100);
                const unitCost = defaultQtyIn > 0 ? item.subtotal / defaultQtyIn : item.unit_price;

                let matchedProductId = item.product_id ? String(item.product_id) : '';
                if (!matchedProductId) {
                    const lowerName = item.product_name.toLowerCase();
                    const found = storeProducts.find((p) => {
                        const pn = p.name.toLowerCase();
                        return pn === lowerName || lowerName.includes(pn) || pn.includes(lowerName);
                    });
                    if (found) {
                        matchedProductId = String(found.id);
                    }
                }

                return {
                    item_id: item.id,
                    product_name: item.product_name,
                    unit: item.unit,
                    unit_qty: factor,
                    unit_note: item.unit_note,
                    qty: item.qty,
                    subtotal: item.subtotal,
                    action: matchedProductId ? 'link' : 'create',
                    product_id: matchedProductId,
                    qty_in: String(defaultQtyIn),
                    new_product_name: item.product_name,
                    new_product_unit: 'pcs',
                    new_product_selling_price: String(Math.round((unitCost * 1.25) / 100) * 100),
                };
            }),
        );
    };

    const updateReceiveLine = (itemId: number, patch: Partial<ReceiveLineState>) => {
        setReceiveLines((prev) =>
            prev.map((l) => (l.item_id === itemId ? { ...l, ...patch } : l)),
        );
    };

    const submitReceive = (e: React.FormEvent) => {
        e.preventDefault();
        if (!receiveTarget) return;
        setReceiving(true);
        router.post(
            `/tenant/orders/${receiveTarget.id}/receive`,
            {
                items: receiveLines.map((l) => ({
                    item_id: l.item_id,
                    action: l.action,
                    product_id: l.action === 'link' && l.product_id ? Number(l.product_id) : null,
                    qty_in: l.action === 'skip' ? null : Number(l.qty_in || 0),
                    new_product_name: l.action === 'create' ? l.new_product_name : null,
                    new_product_unit: l.action === 'create' ? l.new_product_unit : null,
                    new_product_selling_price:
                        l.action === 'create' ? Number(l.new_product_selling_price || 0) : null,
                })),
            },
            {
                onSuccess: () => setReceiveTarget(null),
                onFinish: () => setReceiving(false),
            },
        );
    };

    const draftTotal = lines.reduce((sum, line) => {
        const prod = activeSupplier?.products.find((p) => String(p.id) === line.supplier_product_id);
        return sum + (prod ? prod.price * Number(line.qty || 0) : 0);
    }, 0);

    const submitCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedSupplierId || lines.length === 0) return;

        router.post(
            '/tenant/orders',
            {
                supplier_profile_id: Number(selectedSupplierId),
                payment_method: activeSupplier?.midtrans_enabled ? paymentMethod : 'cash',
                notes: notes || null,
                items: lines.map((l) => ({
                    supplier_product_id: Number(l.supplier_product_id),
                    product_id: l.product_id && l.product_id !== 'none' ? Number(l.product_id) : null,
                    qty: Number(l.qty || 1),
                })),
            },
            {
                onSuccess: () => {
                    setCreateOpen(false);
                    setLines([]);
                    setNotes('');
                },
            },
        );
    };

    const columns = useMemo<ColumnDef<OrderRow>[]>(
        () => [
            {
                accessorKey: 'order_number',
                header: 'No. PO & Waktu',
                cell: ({ row }) => (
                    <button
                        type="button"
                        className="block text-left hover:underline"
                        onClick={() => setDetailTarget(row.original)}
                    >
                        <p className="font-mono text-xs font-bold">{row.original.order_number}</p>
                        <p className="text-[11px] font-normal text-muted-foreground tabular-nums">
                            {formatDateTime(row.original.created_at)}
                        </p>
                    </button>
                ),
            },
            {
                accessorKey: 'supplier_name',
                header: 'Supplier',
                cell: ({ row }) => (
                    <div>
                        <p className="text-xs font-semibold">{row.original.supplier_name}</p>
                        <p className="text-[11px] text-muted-foreground">
                            {row.original.items.length} item
                        </p>
                    </div>
                ),
            },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => {
                    const m = statusMeta[row.original.status];
                    const Icon = m.icon;
                    return (
                        <Badge variant="secondary" className={`h-5 gap-1 rounded-md px-2 text-[10px] ${m.className}`}>
                            <Icon className="size-3" />
                            {m.label}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'total_amount',
                header: 'Total',
                cell: ({ row }) => (
                    <span className="text-xs font-bold tabular-nums">
                        {formatRupiah(row.original.total_amount)}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableHiding: false,
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1">
                        {row.original.status === 'shipped' && (
                            <Button
                                size="sm"
                                className="h-7 rounded-md bg-primary px-2.5 text-[11px] text-primary-foreground hover:bg-primary/90"
                                onClick={() => openReceiveDrawer(row.original)}
                            >
                                Terima Barang
                            </Button>
                        )}
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-7 gap-0.5 rounded-md px-2 text-[11px]"
                            onClick={() => setDetailTarget(row.original)}
                        >
                            Detail
                            <ChevronRight className="size-3" />
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    const pendingCount = orders.filter((o) => o.status === 'pending').length;
    const shippedCount = orders.filter((o) => o.status === 'shipped').length;
    const receivedCount = orders.filter((o) => o.status === 'received').length;

    return (
        <>
            <Head title="Pesanan PO Supplier" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={ReceiptText}
                    title="Pesanan PO"
                    description="Pesan stok grosir langsung ke supplier dan terima barang otomatis ke stok."
                    action={
                        <Button
                            onClick={() => {
                                setLines([]);
                                setCreateOpen(true);
                            }}
                            disabled={supplierProfiles.length === 0}
                            className="h-9 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            <Plus className="mr-1.5 size-4" />
                            Buat PO
                        </Button>
                    }
                />

                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total PO</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">{orders.length}</p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Menunggu</p>
                        <p className="mt-0.5 text-sm font-bold text-amber-600 tabular-nums sm:text-base dark:text-amber-400">
                            {pendingCount}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Dikirim (Siap Terima)</p>
                        <p className="mt-0.5 text-sm font-bold text-primary tabular-nums sm:text-base">
                            {shippedCount}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Selesai Diterima</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">{receivedCount}</p>
                    </div>
                </div>

                <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                    <DataTable
                        columns={columns}
                        data={orders}
                        searchPlaceholder="Cari nomor PO atau supplier..."
                        emptyMessage="Belum ada Purchase Order."
                        pageSize={10}
                    />
                </div>

                <div className="md:hidden">
                    {orders.length === 0 ? (
                        <TenantEmptyState
                            icon={ReceiptText}
                            title="Belum ada pesanan PO"
                            description="Buat pesanan restock langsung ke supplier terdaftar."
                            action={
                                <Button
                                    onClick={() => setCreateOpen(true)}
                                    className="h-9 rounded-lg bg-primary text-xs text-primary-foreground hover:bg-primary/90"
                                >
                                    <Plus className="mr-1.5 size-4" />
                                    Buat PO Baru
                                </Button>
                            }
                        />
                    ) : (
                        <div className="divide-y overflow-hidden rounded-xl border bg-card">
                            {orders.map((o) => {
                                const m = statusMeta[o.status];
                                return (
                                    <div key={o.id} className="space-y-1.5 p-3.5" onClick={() => setDetailTarget(o)}>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-xs font-bold">{o.order_number}</span>
                                            <Badge variant="secondary" className={`h-5 px-1.5 text-[10px] ${m.className}`}>
                                                {m.label}
                                            </Badge>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <p className="truncate text-xs text-muted-foreground">{o.supplier_name}</p>
                                            <span className="text-sm font-bold tabular-nums">{formatRupiah(o.total_amount)}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Create PO Drawer */}
            <Drawer open={createOpen} onOpenChange={setCreateOpen}>
                <DrawerContent className="max-h-[92vh] md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-xl md:rounded-2xl md:border">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>Buat Purchase Order (PO)</DrawerTitle>
                    </DrawerHeader>
                    <form onSubmit={submitCreate} className="space-y-3 overflow-y-auto px-4 pb-4">
                        <div className="space-y-1.5">
                            <Label className="text-xs">Pilih Supplier</Label>
                            <Combobox
                                value={selectedSupplierId}
                                onValueChange={(v) => {
                                    setSelectedSupplierId(v);
                                    setLines([]);
                                }}
                                placeholder="Pilih supplier..."
                                searchPlaceholder="Cari nama atau kategori supplier..."
                                emptyText="Supplier tidak ditemukan."
                                options={supplierProfiles.map((s) => ({
                                    value: String(s.id),
                                    label: s.name,
                                    description: [
                                        s.supplier_type,
                                        s.distance_km !== null ? `${s.distance_km} km` : null,
                                        s.midtrans_enabled ? 'Bisa Non-Tunai' : 'Tunai / WA',
                                    ]
                                        .filter(Boolean)
                                        .join(' · '),
                                }))}
                            />
                        </div>

                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label className="text-xs">Item Pesanan</Label>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-7 rounded-lg text-xs"
                                    disabled={!activeSupplier || activeSupplier.products.length === 0}
                                    onClick={addLine}
                                >
                                    <Plus className="mr-1 size-3.5" />
                                    Tambah Item
                                </Button>
                            </div>
                            {lines.length === 0 ? (
                                <p className="rounded-xl border border-dashed py-4 text-center text-xs text-muted-foreground">
                                    Klik &ldquo;Tambah Item&rdquo; untuk memilih produk dari katalog supplier.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {lines.map((line, idx) => {
                                        const prod = activeSupplier?.products.find(
                                            (p) => String(p.id) === line.supplier_product_id,
                                        );
                                        const linkedProduct =
                                            line.product_id && line.product_id !== 'none'
                                                ? storeProducts.find((sp) => String(sp.id) === line.product_id)
                                                : null;
                                        const qtyNum = Math.max(0, Number(line.qty || 0));
                                        const packQty = Math.max(1, prod?.unit_qty || 1);
                                        const totalIncomingUnits = qtyNum * packQty;
                                        const lineSubtotal = (prod?.price ?? 0) * qtyNum;

                                        return (
                                            <div key={idx} className="space-y-2.5 rounded-xl border bg-muted/20 p-3">
                                                <div className="flex items-center gap-2">
                                                    <Combobox
                                                        value={line.supplier_product_id}
                                                        onValueChange={(v) => {
                                                            const nextProd = activeSupplier?.products.find(
                                                                (p) => String(p.id) === v,
                                                            );
                                                            setLines((prev) =>
                                                                prev.map((l, i) =>
                                                                    i === idx
                                                                        ? {
                                                                              ...l,
                                                                              supplier_product_id: v,
                                                                              product_id: nextProd
                                                                                  ? findBestStoreProductId(nextProd.name)
                                                                                  : 'none',
                                                                              qty: String(
                                                                                  nextProd?.min_order_qty ||
                                                                                      Number(l.qty || 1),
                                                                              ),
                                                                          }
                                                                        : l,
                                                                ),
                                                            );
                                                        }}
                                                        placeholder="Pilih produk katalog..."
                                                        searchPlaceholder="Cari produk supplier..."
                                                        className="h-9 flex-1 rounded-lg bg-background text-xs"
                                                        options={(activeSupplier?.products ?? []).map((p) => ({
                                                            value: String(p.id),
                                                            label: p.name,
                                                            description: `${formatRupiah(p.price)}/${p.unit}${p.unit_note ? ` · ${p.unit_note}` : p.unit_qty > 1 ? ` · Isi ${p.unit_qty}/${p.unit}` : ''} · Stok ${p.stock}`,
                                                        }))}
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8 shrink-0 text-destructive"
                                                        onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </div>

                                                <div className="grid grid-cols-12 gap-2">
                                                    <div className="col-span-4 space-y-1">
                                                        <Label className="text-[10px] text-muted-foreground">
                                                            Jumlah ({prod?.unit ?? 'unit'})
                                                        </Label>
                                                        <Input
                                                            type="number"
                                                            min={1}
                                                            value={line.qty}
                                                            onChange={(e) =>
                                                                setLines((prev) =>
                                                                    prev.map((l, i) =>
                                                                        i === idx ? { ...l, qty: e.target.value } : l,
                                                                    ),
                                                                )
                                                            }
                                                            className="h-9 rounded-lg bg-background text-xs tabular-nums"
                                                            placeholder="Qty"
                                                        />
                                                    </div>
                                                    <div className="col-span-8 space-y-1">
                                                        <Label className="text-[10px] text-muted-foreground">
                                                            Tautkan ke Produk Toko
                                                        </Label>
                                                        <Combobox
                                                            value={line.product_id || 'none'}
                                                            onValueChange={(v) =>
                                                                setLines((prev) =>
                                                                    prev.map((l, i) =>
                                                                        i === idx ? { ...l, product_id: v } : l,
                                                                    ),
                                                                )
                                                            }
                                                            placeholder="Belum ditautkan"
                                                            searchPlaceholder="Cari produk toko..."
                                                            className="h-9 rounded-lg bg-background text-xs"
                                                            options={[
                                                                {
                                                                    value: 'none',
                                                                    label: 'Belum ditautkan (atur saat terima)',
                                                                },
                                                                ...storeProducts.map((sp) => ({
                                                                    value: String(sp.id),
                                                                    label: `${sp.name} (${sp.unit})`,
                                                                })),
                                                            ]}
                                                        />
                                                    </div>
                                                </div>

                                                {/* Clear Breakdown Strip: Ordered qty × Pack contents = Incoming stock */}
                                                {prod && (
                                                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background/70 px-2.5 py-1.5 text-[11px]">
                                                        <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground tabular-nums">
                                                            <span>
                                                                <strong className="text-foreground">
                                                                    {formatNumber(qtyNum)} {prod.unit}
                                                                </strong>
                                                                {' × '}
                                                                <strong className="text-foreground">
                                                                    {formatNumber(packQty)} isi
                                                                </strong>
                                                                {' = '}
                                                                <strong className="text-primary">
                                                                    +{formatNumber(totalIncomingUnits)}{' '}
                                                                    {linkedProduct ? linkedProduct.unit : 'unit'}
                                                                </strong>
                                                            </span>
                                                            {!linkedProduct && (
                                                                <span className="text-[10px]">
                                                                    (atur tujuan saat terima barang)
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="font-bold text-foreground tabular-nums">
                                                            {formatRupiah(lineSubtotal)}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs">Metode Pembayaran</Label>
                            <div className="grid grid-cols-2 gap-2">
                                <Button
                                    type="button"
                                    variant={paymentMethod === 'cash' || !activeSupplier?.midtrans_enabled ? 'default' : 'outline'}
                                    className="h-auto flex-col items-start gap-0.5 rounded-xl px-3 py-2 text-left"
                                    onClick={() => setPaymentMethod('cash')}
                                >
                                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                                        <MessageCircle className="size-3.5" />
                                        Tunai / Transfer
                                    </span>
                                    <span className="text-[10px] opacity-80">Konfirmasi via WhatsApp</span>
                                </Button>
                                <Button
                                    type="button"
                                    disabled={!activeSupplier?.midtrans_enabled}
                                    variant={paymentMethod === 'midtrans' && activeSupplier?.midtrans_enabled ? 'default' : 'outline'}
                                    className="h-auto flex-col items-start gap-0.5 rounded-xl px-3 py-2 text-left"
                                    onClick={() => setPaymentMethod('midtrans')}
                                >
                                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                                        <CreditCard className="size-3.5" />
                                        Midtrans Online
                                    </span>
                                    <span className="text-[10px] opacity-80">
                                        {activeSupplier?.midtrans_enabled
                                            ? 'QRIS / VA / E-Wallet'
                                            : 'Belum aktif di supplier'}
                                    </span>
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs">Catatan (Opsional)</Label>
                            <Textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Jadwal kirim, permintaan khusus..."
                                rows={2}
                                className="rounded-xl"
                            />
                        </div>

                        <div className="space-y-1.5 rounded-xl border bg-muted/20 p-3 text-xs">
                            <div className="flex items-center justify-between text-muted-foreground">
                                <span>Subtotal Barang</span>
                                <span className="font-medium text-foreground tabular-nums">
                                    {formatRupiah(draftTotal)}
                                </span>
                            </div>
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 text-muted-foreground">
                                        <Truck className="size-3.5 text-primary" />
                                        <span>Ongkos Kirim</span>
                                        {shippingEstimate?.source === 'osrm' && (
                                            <Badge variant="secondary" className="h-4 rounded px-1 text-[9px] text-primary">
                                                OSRM
                                            </Badge>
                                        )}
                                    </div>
                                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                                        {loadingShipping
                                            ? 'Menghitung rute & jarak...'
                                            : shippingEstimate
                                              ? `${shippingEstimate.distance_km !== null ? `${shippingEstimate.distance_km} km` : 'Tarif dasar'}${shippingEstimate.duration_min ? ` · ±${shippingEstimate.duration_min} mnt` : ''} · ${shippingEstimate.breakdown}`
                                              : 'Pilih supplier untuk estimasi ongkir.'}
                                    </p>
                                </div>
                                <span className="shrink-0 font-semibold text-foreground tabular-nums">
                                    {loadingShipping ? '...' : formatRupiah(shippingEstimate?.shipping_cost ?? 0)}
                                </span>
                            </div>
                            <div className="flex items-center justify-between border-t pt-2 text-sm font-bold">
                                <span>Grand Total</span>
                                <span className="text-primary tabular-nums">
                                    {formatRupiah(draftTotal + (shippingEstimate?.shipping_cost ?? 0))}
                                </span>
                            </div>
                        </div>

                        <DrawerFooter className="px-0">
                            <Button
                                type="submit"
                                disabled={lines.length === 0}
                                className="h-11 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                Kirim Purchase Order
                            </Button>
                        </DrawerFooter>
                    </form>
                </DrawerContent>
            </Drawer>

            {/* Detail Drawer */}
            <Drawer open={detailTarget !== null} onOpenChange={(next) => !next && setDetailTarget(null)}>
                <DrawerContent className="max-h-[92vh] md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-lg md:rounded-2xl md:border">
                    <DrawerHeader className="text-left">
                        <div className="flex items-center justify-between gap-2">
                            <DrawerTitle className="font-mono text-base">
                                {detailTarget?.order_number}
                            </DrawerTitle>
                            {detailTarget && (
                                <Badge variant="secondary" className={`text-[10px] ${statusMeta[detailTarget.status].className}`}>
                                    {statusMeta[detailTarget.status].label}
                                </Badge>
                            )}
                        </div>
                    </DrawerHeader>
                    {detailTarget && (
                        <div className="space-y-3.5 overflow-y-auto px-4 pb-4">
                            <div className="space-y-1 rounded-xl border bg-muted/20 p-3 text-xs">
                                <p className="font-bold">{detailTarget.supplier_name}</p>
                                <p className="text-muted-foreground">
                                    Jatuh tempo: {detailTarget.due_date ? formatDate(detailTarget.due_date) : '-'}
                                </p>
                                {detailTarget.supplier_notes && (
                                    <p className="text-primary">Catatan supplier: {detailTarget.supplier_notes}</p>
                                )}
                            </div>
                            <div className="divide-y overflow-hidden rounded-xl border">
                                {detailTarget.items.map((item) => (
                                    <div key={item.id} className="flex items-center justify-between p-2.5 text-xs">
                                        <div>
                                            <p className="font-semibold">{item.product_name}</p>
                                            <p className="text-[11px] text-muted-foreground tabular-nums">
                                                {formatNumber(item.qty)} {item.unit} × {formatRupiah(item.unit_price)}
                                            </p>
                                        </div>
                                        <span className="font-bold tabular-nums">{formatRupiah(item.subtotal)}</span>
                                    </div>
                                ))}
                                {detailTarget.shipping_cost > 0 && (
                                    <div className="space-y-1 bg-muted/15 px-3 py-2 text-xs">
                                        <div className="flex items-center justify-between text-muted-foreground">
                                            <span>Subtotal Barang</span>
                                            <span className="tabular-nums">
                                                {formatRupiah(detailTarget.subtotal_amount)}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-muted-foreground">
                                            <span>
                                                Ongkir
                                                {detailTarget.shipping_distance_km !== null
                                                    ? ` (${detailTarget.shipping_distance_km} km)`
                                                    : ''}
                                            </span>
                                            <span className="tabular-nums">
                                                {formatRupiah(detailTarget.shipping_cost)}
                                            </span>
                                        </div>
                                    </div>
                                )}
                                <div className="flex items-center justify-between bg-muted/30 p-3 text-sm font-bold">
                                    <span>Total</span>
                                    <span className="text-primary tabular-nums">{formatRupiah(detailTarget.total_amount)}</span>
                                </div>
                            </div>
                            <DrawerFooter className="gap-2 px-0 pt-0">
                                <div className="grid grid-cols-2 gap-2">
                                    <Button asChild variant="outline" className="h-9 gap-1.5 rounded-xl text-xs">
                                        <Link href={`/tenant/orders/${detailTarget.id}/invoice`}>
                                            <FileText className="size-3.5" />
                                            Invoice
                                        </Link>
                                    </Button>
                                    {detailTarget.supplier_whatsapp && (
                                        <Button asChild variant="outline" className="h-9 gap-1.5 rounded-xl text-xs">
                                            <a
                                                href={buildWhatsAppUrl(
                                                    detailTarget.supplier_whatsapp,
                                                    `Halo ${detailTarget.supplier_name}, saya ingin konfirmasi pembayaran PO ${detailTarget.order_number} senilai ${formatRupiah(detailTarget.total_amount)}.`,
                                                )}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                <MessageCircle className="size-3.5 text-primary" />
                                                WhatsApp
                                            </a>
                                        </Button>
                                    )}
                                </div>
                                {detailTarget.payment_status === 'unpaid' &&
                                    detailTarget.payment_method === 'midtrans' &&
                                    detailTarget.status !== 'cancelled' && (
                                        <Button
                                            className="h-10 w-full gap-1.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                                            onClick={() => router.post(`/tenant/orders/${detailTarget.id}/pay`)}
                                        >
                                            <CreditCard className="size-4" />
                                            Bayar via Midtrans
                                        </Button>
                                    )}
                                {detailTarget.status === 'shipped' && (
                                    <Button
                                        className="h-10 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                                        onClick={() => openReceiveDrawer(detailTarget)}
                                    >
                                        <PackageCheck className="mr-1.5 size-4" />
                                        Terima Barang & Cocokkan Stok
                                    </Button>
                                )}
                                {detailTarget.status === 'pending' && (
                                    <Button
                                        variant="outline"
                                        className="h-10 w-full rounded-xl text-destructive hover:text-destructive"
                                        onClick={() =>
                                            router.post(`/tenant/orders/${detailTarget.id}/cancel`, {}, {
                                                onSuccess: () => setDetailTarget(null),
                                            })
                                        }
                                    >
                                        Batalkan PO
                                    </Button>
                                )}
                            </DrawerFooter>
                        </div>
                    )}
                </DrawerContent>
            </Drawer>

            {/* Receive & Match Products Drawer */}
            <Drawer open={receiveTarget !== null} onOpenChange={(next) => !next && setReceiveTarget(null)}>
                <DrawerContent className="max-h-[92vh] md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-2xl md:rounded-2xl md:border">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>
                            Terima Barang · {receiveTarget?.order_number}
                        </DrawerTitle>
                        <DrawerDescription>
                            Cocokkan tiap item dari supplier ke produk toko Anda, buat sebagai produk baru, atau lewati jika tidak menambah stok.
                        </DrawerDescription>
                    </DrawerHeader>

                    {receiveTarget && (
                        <form onSubmit={submitReceive} className="space-y-3 overflow-y-auto px-4 pb-4">
                            {receiveLines.map((line) => {
                                const qtyInNum = Number(line.qty_in || 0);
                                const unitCost = qtyInNum > 0 ? line.subtotal / qtyInNum : 0;

                                return (
                                    <div key={line.item_id} className="space-y-3 rounded-xl border bg-muted/20 p-3.5">
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="text-xs font-bold">{line.product_name}</p>
                                                <p className="text-[11px] text-muted-foreground">
                                                    Dipesan:{' '}
                                                    <strong className="text-foreground">
                                                        {formatNumber(line.qty)} {line.unit}
                                                    </strong>
                                                    {' · '}
                                                    {formatRupiah(line.subtotal)}
                                                </p>
                                            </div>
                                            {(line.unit_qty > 1 || line.unit_note) && (
                                                <Badge variant="secondary" className="rounded-md bg-primary/15 px-2 text-[10px] font-semibold text-primary">
                                                    {line.unit_note || `Isi ${formatNumber(line.unit_qty)}/${line.unit}`}
                                                </Badge>
                                            )}
                                        </div>

                                        {/* 3-Mode Action Toggle */}
                                        <div className="grid grid-cols-3 gap-1.5">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={line.action === 'link' ? 'default' : 'outline'}
                                                className="h-8 rounded-lg text-[11px]"
                                                onClick={() => updateReceiveLine(line.item_id, { action: 'link' })}
                                            >
                                                Pasangkan
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={line.action === 'create' ? 'default' : 'outline'}
                                                className="h-8 rounded-lg text-[11px]"
                                                onClick={() => updateReceiveLine(line.item_id, { action: 'create' })}
                                            >
                                                Produk Baru
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={line.action === 'skip' ? 'secondary' : 'outline'}
                                                className="h-8 rounded-lg text-[11px]"
                                                onClick={() => updateReceiveLine(line.item_id, { action: 'skip' })}
                                            >
                                                Lewati
                                            </Button>
                                        </div>

                                        {line.action === 'link' && (
                                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                                                <div className="space-y-1 sm:col-span-8">
                                                    <Label className="text-[11px]">Pilih Produk Toko</Label>
                                                    <Combobox
                                                        options={storeProductOptions}
                                                        value={line.product_id}
                                                        onValueChange={(value) =>
                                                            updateReceiveLine(line.item_id, { product_id: value })
                                                        }
                                                        placeholder="Cari produk toko..."
                                                        searchPlaceholder="Ketik nama produk..."
                                                        emptyText="Produk tidak ditemukan."
                                                    />
                                                </div>
                                                <div className="space-y-1 sm:col-span-4">
                                                    <Label className="text-[11px]">Jumlah Masuk Stok</Label>
                                                    <Input
                                                        type="number"
                                                        min={0.01}
                                                        step="any"
                                                        required
                                                        value={line.qty_in}
                                                        onChange={(e) =>
                                                            updateReceiveLine(line.item_id, { qty_in: e.target.value })
                                                        }
                                                        className="h-10 rounded-xl tabular-nums"
                                                    />
                                                    {qtyInNum > 0 && (
                                                        <p className="text-[10px] text-muted-foreground tabular-nums">
                                                            HPP ≈ {formatRupiah(unitCost)}/unit
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {line.action === 'create' && (
                                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                                <div className="space-y-1 sm:col-span-2">
                                                    <Label className="text-[11px]">Nama Produk Baru di Toko</Label>
                                                    <Input
                                                        required
                                                        value={line.new_product_name}
                                                        onChange={(e) =>
                                                            updateReceiveLine(line.item_id, {
                                                                new_product_name: e.target.value,
                                                            })
                                                        }
                                                        className="h-9 rounded-xl text-xs"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <Label className="text-[11px]">Stok Masuk (Qty Jual)</Label>
                                                    <Input
                                                        type="number"
                                                        min={0.01}
                                                        step="any"
                                                        required
                                                        value={line.qty_in}
                                                        onChange={(e) =>
                                                            updateReceiveLine(line.item_id, { qty_in: e.target.value })
                                                        }
                                                        className="h-9 rounded-xl text-xs tabular-nums"
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <Label className="text-[11px]">Satuan Jual (Toko)</Label>
                                                    <Input
                                                        required
                                                        value={line.new_product_unit}
                                                        onChange={(e) =>
                                                            updateReceiveLine(line.item_id, {
                                                                new_product_unit: e.target.value,
                                                            })
                                                        }
                                                        placeholder="pcs, sachet, botol..."
                                                        className="h-9 rounded-xl text-xs"
                                                    />
                                                </div>
                                                <div className="space-y-1 sm:col-span-2">
                                                    <Label className="text-[11px]">
                                                        Harga Jual (HPP ≈ {formatRupiah(unitCost)}/unit)
                                                    </Label>
                                                    <CurrencyInput
                                                        value={line.new_product_selling_price}
                                                        onValueChange={(raw) =>
                                                            updateReceiveLine(line.item_id, {
                                                                new_product_selling_price: raw,
                                                            })
                                                        }
                                                        className="h-9 rounded-xl text-xs"
                                                    />
                                                </div>
                                            </div>
                                        )}

                                        {line.action === 'skip' && (
                                            <p className="rounded-lg border border-dashed bg-background/60 px-3 py-2 text-[11px] text-muted-foreground">
                                                Item ini akan diterima tanpa menambah stok produk manapun di toko Anda.
                                            </p>
                                        )}
                                    </div>
                                );
                            })}

                            <DrawerFooter className="flex-row gap-2 px-0 pt-1">
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="h-10 flex-1 rounded-xl text-xs"
                                    onClick={() => setReceiveTarget(null)}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={receiving}
                                    className="h-10 flex-1 gap-1.5 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                                >
                                    <PackageCheck className="size-4" />
                                    {receiving ? 'Memproses...' : 'Konfirmasi Terima Barang'}
                                </Button>
                            </DrawerFooter>
                        </form>
                    )}
                </DrawerContent>
            </Drawer>
        </>
    );
}
