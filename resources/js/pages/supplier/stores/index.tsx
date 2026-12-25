import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    ChevronRight,
    ExternalLink,
    MapPin,
    MessageCircle,
    Pencil,
    Plus,
    ReceiptText,
    ShoppingBag,
    Store,
    Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table';
import { MapPicker } from '@/components/map-picker';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { buildWhatsAppUrl, formatDate, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type RecentOrder = {
    id: number;
    order_number: string;
    status: 'pending' | 'confirmed' | 'shipped' | 'received' | 'cancelled';
    payment_status: 'unpaid' | 'paid';
    total_amount: number;
    created_at: string | null;
};

type StoreRow = {
    key: string;
    id: number;
    manual_store_id: number | null;
    is_registered: boolean;
    name: string;
    owner_name: string | null;
    phone: string | null;
    whatsapp: string | null;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    distance_km: number | null;
    notes: string | null;
    orders_count: number;
    completed_orders_count: number;
    total_spent: number;
    unpaid_amount: number;
    has_purchased: boolean;
    last_order_at: string | null;
    recent_orders: RecentOrder[];
};

type Props = {
    stores: StoreRow[];
    hasSupplierLocation: boolean;
    supplierLocation: {
        latitude: number | null;
        longitude: number | null;
        address: string | null;
    };
};

const orderStatusLabel: Record<RecentOrder['status'], { label: string; className: string }> = {
    pending: { label: 'Menunggu', className: 'bg-primary/10 text-primary border border-primary/25' },
    confirmed: { label: 'Diproses', className: 'bg-primary/15 text-primary' },
    shipped: { label: 'Dikirim', className: 'bg-secondary text-secondary-foreground' },
    received: { label: 'Selesai', className: 'bg-primary/15 text-primary' },
    cancelled: { label: 'Batal', className: 'bg-destructive/15 text-destructive' },
};

export default function SupplierStoresIndex({
    stores,
    hasSupplierLocation,
    supplierLocation,
}: Props) {
    const [activeTab, setActiveTab] = useState<'all' | 'purchased' | 'manual'>('all');
    const [detailTarget, setDetailTarget] = useState<StoreRow | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<StoreRow | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<StoreRow | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({
        name: '',
        owner_name: '',
        whatsapp: '',
        address: '',
        latitude: null as number | null,
        longitude: null as number | null,
        notes: '',
    });

    const purchasedStores = useMemo(
        () =>
            stores
                .filter((s) => s.has_purchased)
                .sort((a, b) => b.total_spent - a.total_spent),
        [stores],
    );

    const manualStores = useMemo(() => stores.filter((s) => !s.is_registered), [stores]);

    const totalOrders = stores.reduce((sum, s) => sum + s.orders_count, 0);
    const totalSpent = stores.reduce((sum, s) => sum + s.total_spent, 0);

    const openCreate = () => {
        setEditing(null);
        setForm({
            name: '',
            owner_name: '',
            whatsapp: '',
            address: '',
            latitude: null,
            longitude: null,
            notes: '',
        });
        setFormOpen(true);
    };

    const openEdit = (store: StoreRow) => {
        setEditing(store);
        setForm({
            name: store.name,
            owner_name: store.owner_name ?? '',
            whatsapp: store.phone ?? '',
            address: store.address ?? '',
            latitude: store.latitude,
            longitude: store.longitude,
            notes: store.notes ?? '',
        });
        setFormOpen(true);
    };

    const submitForm = (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        const options = {
            onSuccess: () => setFormOpen(false),
            onFinish: () => setSubmitting(false),
        };
        if (editing && editing.manual_store_id !== null) {
            router.put(`/supplier/stores/${editing.manual_store_id}`, form, options);
        } else {
            router.post('/supplier/stores', form, options);
        }
    };

    const makeColumns = (showSpentRank = false): ColumnDef<StoreRow>[] => [
        {
            accessorKey: 'name',
            header: 'Toko Langganan',
            cell: ({ row }) => {
                const s = row.original;
                return (
                    <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                            {s.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                            <Button
                                type="button"
                                variant="link"
                                className="h-auto p-0 text-left text-xs font-semibold text-foreground hover:text-primary"
                                onClick={() => setDetailTarget(s)}
                            >
                                <span className="truncate">{s.name}</span>
                            </Button>
                            <p className="max-w-[240px] truncate text-[11px] text-muted-foreground">
                                {s.address || 'Alamat belum diisi'}
                            </p>
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'owner_name',
            header: 'Pemilik & Kontak',
            cell: ({ row }) => {
                const s = row.original;
                return (
                    <div className="text-xs">
                        <p className="font-medium">{s.owner_name || '-'}</p>
                        <p className="text-[11px] text-muted-foreground">{s.phone || '-'}</p>
                    </div>
                );
            },
        },
        {
            accessorKey: 'distance_km',
            header: 'Jarak',
            cell: ({ row }) => {
                const s = row.original;
                if (s.distance_km === null) {
                    if (s.latitude !== null && s.longitude !== null) {
                        return (
                            <a
                                href={`https://www.google.com/maps?q=${s.latitude},${s.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                            >
                                <MapPin className="size-3" />
                                Peta
                            </a>
                        );
                    }
                    return <span className="text-xs text-muted-foreground">-</span>;
                }
                const mapsUrl =
                    s.latitude !== null && s.longitude !== null
                        ? `https://www.google.com/maps?q=${s.latitude},${s.longitude}`
                        : null;
                return mapsUrl ? (
                    <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary tabular-nums hover:underline"
                    >
                        <MapPin className="size-3.5" />
                        {s.distance_km} km
                        <ExternalLink className="size-3" />
                    </a>
                ) : (
                    <span className="text-xs font-semibold tabular-nums">{s.distance_km} km</span>
                );
            },
        },
        {
            accessorKey: 'orders_count',
            header: 'Status / PO',
            cell: ({ row }) => {
                const s = row.original;
                if (!s.is_registered) {
                    return (
                        <Badge variant="secondary" className="h-5 gap-1 rounded-md px-2 text-[10px] text-muted-foreground">
                            <MessageCircle className="size-3" />
                            Manual · WA
                        </Badge>
                    );
                }
                return (
                    <div className="space-y-0.5">
                        <Badge
                            variant="secondary"
                            className={cn(
                                'h-5 rounded-md px-2 text-[10px] font-semibold tabular-nums',
                                s.has_purchased
                                    ? 'bg-primary/15 text-primary'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {s.has_purchased ? `${s.orders_count} PO` : 'Terdaftar'}
                        </Badge>
                        {showSpentRank && s.last_order_at && (
                            <p className="text-[10px] text-muted-foreground">
                                Terakhir {formatDate(s.last_order_at)}
                            </p>
                        )}
                    </div>
                );
            },
        },
        {
            accessorKey: 'total_spent',
            header: 'Total Belanja',
            cell: ({ row }) => {
                const s = row.original;
                if (!s.is_registered) {
                    return <span className="text-[11px] text-muted-foreground">Via WhatsApp</span>;
                }
                return (
                    <div className="text-xs tabular-nums">
                        <p className="font-bold text-primary">{formatRupiah(s.total_spent)}</p>
                        {s.unpaid_amount > 0 && (
                            <p className="text-[10px] text-muted-foreground">
                                Tempo {formatRupiah(s.unpaid_amount)}
                            </p>
                        )}
                    </div>
                );
            },
        },
        {
            id: 'actions',
            header: 'Aksi',
            enableHiding: false,
            cell: ({ row }) => {
                const s = row.original;
                return (
                    <div className="flex items-center justify-end gap-1">
                        {s.whatsapp && (
                            <Button
                                asChild
                                size="icon"
                                variant="ghost"
                                className="size-7 rounded-md text-primary hover:bg-primary/10"
                                title="Chat WhatsApp"
                            >
                                <a
                                    href={buildWhatsAppUrl(
                                        s.whatsapp,
                                        `Halo ${s.owner_name ?? s.name}, apakah ada kebutuhan restock minggu ini?`,
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <MessageCircle className="size-3.5" />
                                </a>
                            </Button>
                        )}
                        {!s.is_registered && (
                            <>
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="size-7 rounded-md"
                                    title="Edit toko manual"
                                    onClick={() => openEdit(s)}
                                >
                                    <Pencil className="size-3.5" />
                                </Button>
                                <Button
                                    size="icon"
                                    variant="ghost"
                                    className="size-7 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    title="Hapus toko manual"
                                    onClick={() => setDeleteTarget(s)}
                                >
                                    <Trash2 className="size-3.5" />
                                </Button>
                            </>
                        )}
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-7 gap-1 rounded-md px-2 text-[11px]"
                            onClick={() => setDetailTarget(s)}
                        >
                            Detail
                            <ChevronRight className="size-3" />
                        </Button>
                    </div>
                );
            },
        },
    ];

    const allColumns = useMemo(() => makeColumns(false), []);
    const purchasedColumns = useMemo(() => makeColumns(true), []);
    const manualColumns = useMemo(() => makeColumns(false), []);

    const renderMobileList = (items: StoreRow[], emptyTitle: string, emptyDesc: string) => {
        if (items.length === 0) {
            return (
                <TenantEmptyState
                    icon={Store}
                    title={emptyTitle}
                    description={emptyDesc}
                />
            );
        }

        return (
            <div className="divide-y overflow-hidden rounded-xl border bg-card">
                {items.map((s) => (
                    <div key={s.key} className="space-y-2.5 p-3.5">
                        <div className="flex items-start justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                                    {s.name.slice(0, 2).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold">{s.name}</p>
                                    <p className="truncate text-[11px] text-muted-foreground">
                                        {s.owner_name || 'Pemilik toko'}
                                        {s.distance_km !== null ? ` · ${s.distance_km} km` : ''}
                                    </p>
                                </div>
                            </div>
                            <Badge
                                variant="secondary"
                                className={cn(
                                    'shrink-0 text-[10px]',
                                    s.is_registered && s.has_purchased && 'bg-primary/15 text-primary',
                                )}
                            >
                                {!s.is_registered
                                    ? 'Manual · WA'
                                    : s.has_purchased
                                      ? `${s.orders_count} PO`
                                      : 'Terdaftar'}
                            </Badge>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                            <div className="text-xs tabular-nums">
                                {s.is_registered ? (
                                    <>
                                        <p className="font-bold text-primary">
                                            {formatRupiah(s.total_spent)}
                                        </p>
                                        {s.unpaid_amount > 0 ? (
                                            <p className="text-[10px] text-muted-foreground">
                                                Tempo {formatRupiah(s.unpaid_amount)}
                                            </p>
                                        ) : s.last_order_at ? (
                                            <p className="text-[10px] text-muted-foreground">
                                                Terakhir {formatDate(s.last_order_at)}
                                            </p>
                                        ) : null}
                                    </>
                                ) : (
                                    <p className="text-[11px] text-muted-foreground">
                                        {s.phone || 'Hubungi via WhatsApp'}
                                    </p>
                                )}
                            </div>
                            <div className="flex items-center gap-1.5">
                                {s.whatsapp && (
                                    <Button asChild size="icon" variant="outline" className="size-8 rounded-lg">
                                        <a
                                            href={buildWhatsAppUrl(
                                                s.whatsapp,
                                                `Halo ${s.owner_name ?? s.name}, apakah ada kebutuhan restock?`,
                                            )}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            <MessageCircle className="size-3.5 text-primary" />
                                        </a>
                                    </Button>
                                )}
                                {!s.is_registered && (
                                    <Button
                                        size="icon"
                                        variant="outline"
                                        className="size-8 rounded-lg"
                                        onClick={() => openEdit(s)}
                                    >
                                        <Pencil className="size-3.5" />
                                    </Button>
                                )}
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 rounded-lg px-2.5 text-xs"
                                    onClick={() => setDetailTarget(s)}
                                >
                                    Detail
                                </Button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        );
    };

    return (
        <>
            <Head title="Toko Langganan" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={Store}
                    title="Toko Langganan"
                    description="Kelola toko terdaftar maupun toko manual (belum terdaftar di sistem) beserta titik lokasi & WhatsApp."
                    action={
                        <Button
                            type="button"
                            size="sm"
                            onClick={openCreate}
                            className="h-9 gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            <Plus className="size-4" />
                            Tambah Toko
                        </Button>
                    }
                />

                {!hasSupplierLocation && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-2.5 text-xs">
                        <div className="flex items-center gap-2">
                            <MapPin className="size-4 shrink-0 text-primary" />
                            <span className="font-medium text-foreground">
                                Titik lokasi usaha Anda belum dipilih. Pasang pin peta agar jarak ke setiap toko terhitung otomatis.
                            </span>
                        </div>
                        <Button asChild size="sm" variant="outline" className="h-7 rounded-lg text-[11px]">
                            <Link href="/supplier/settings/profile">Atur Lokasi</Link>
                        </Button>
                    </div>
                )}

                {/* Clickable 4-metric Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setActiveTab('all')}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Semua Toko</p>
                        <p className="text-sm font-bold tabular-nums sm:text-base">{stores.length}</p>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setActiveTab('purchased')}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Sudah Pernah Beli</p>
                        <p className="text-sm font-bold text-primary tabular-nums sm:text-base">
                            {purchasedStores.length}
                        </p>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setActiveTab('manual')}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Manual (Chat WA)</p>
                        <p className="text-sm font-bold tabular-nums sm:text-base">{manualStores.length}</p>
                    </Button>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">
                            Total Transaksi ({totalOrders} PO)
                        </p>
                        <p className="mt-0.5 text-sm font-bold text-primary tabular-nums sm:text-base">
                            {formatRupiah(totalSpent)}
                        </p>
                    </div>
                </div>

                {/* Tabs */}
                <Tabs
                    value={activeTab}
                    onValueChange={(v) => setActiveTab(v as 'all' | 'purchased' | 'manual')}
                    className="space-y-3"
                >
                    <TabsList className="grid h-9 w-full grid-cols-3 rounded-xl bg-muted/70 p-1 sm:inline-grid sm:w-auto">
                        <TabsTrigger value="all" className="h-7 gap-1.5 rounded-lg px-3 text-xs font-medium">
                            <Store className="size-3.5" />
                            Semua
                            <Badge variant="secondary" className="hidden h-4.5 rounded-full px-1.5 text-[10px] sm:inline-flex">
                                {stores.length}
                            </Badge>
                        </TabsTrigger>
                        <TabsTrigger value="purchased" className="h-7 gap-1.5 rounded-lg px-3 text-xs font-medium">
                            <ShoppingBag className="size-3.5" />
                            Pembeli
                            <Badge className="hidden h-4.5 rounded-full bg-primary/15 px-1.5 text-[10px] text-primary sm:inline-flex">
                                {purchasedStores.length}
                            </Badge>
                        </TabsTrigger>
                        <TabsTrigger value="manual" className="h-7 gap-1.5 rounded-lg px-3 text-xs font-medium">
                            <MessageCircle className="size-3.5" />
                            Manual WA
                            <Badge variant="secondary" className="hidden h-4.5 rounded-full px-1.5 text-[10px] sm:inline-flex">
                                {manualStores.length}
                            </Badge>
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="all" className="mt-0">
                        <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                            <DataTable
                                columns={allColumns}
                                data={stores}
                                searchPlaceholder="Cari nama toko, pemilik, atau alamat..."
                                emptyMessage="Belum ada toko langganan. Klik Tambah Toko untuk menyimpan kontak toko manual."
                                pageSize={10}
                            />
                        </div>
                        <div className="md:hidden">
                            {renderMobileList(
                                stores,
                                'Belum ada toko',
                                'Tambahkan toko manual (WhatsApp) atau tunggu toko terdaftar memesan dari katalog Anda.',
                            )}
                        </div>
                    </TabsContent>

                    <TabsContent value="purchased" className="mt-0">
                        <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                            <DataTable
                                columns={purchasedColumns}
                                data={purchasedStores}
                                searchPlaceholder="Cari toko pembeli..."
                                emptyMessage="Belum ada toko yang pernah melakukan pembelian PO."
                                pageSize={10}
                            />
                        </div>
                        <div className="md:hidden">
                            {renderMobileList(
                                purchasedStores,
                                'Belum ada toko pembeli',
                                'Daftar toko terdaftar yang pernah mengirim PO akan otomatis muncul di sini.',
                            )}
                        </div>
                    </TabsContent>

                    <TabsContent value="manual" className="mt-0">
                        <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                            <DataTable
                                columns={manualColumns}
                                data={manualStores}
                                searchPlaceholder="Cari toko manual..."
                                emptyMessage="Belum ada toko manual. Tambahkan toko yang belum terdaftar untuk dihubungi via WhatsApp."
                                pageSize={10}
                            />
                        </div>
                        <div className="md:hidden">
                            {renderMobileList(
                                manualStores,
                                'Belum ada toko manual',
                                'Simpan kontak toko yang belum terdaftar di Inventrack lengkap dengan lokasi peta & nomor WhatsApp.',
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
            </div>

            {/* Add / Edit Manual Store Drawer */}
            <Drawer open={formOpen} onOpenChange={setFormOpen}>
                <DrawerContent className="max-h-[92vh] md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-lg md:rounded-2xl md:border">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>
                            {editing ? 'Edit Toko Manual' : 'Tambah Toko Manual'}
                        </DrawerTitle>
                        <DrawerDescription>
                            Simpan kontak toko yang belum terdaftar di Inventrack untuk dihubungi langsung lewat WhatsApp.
                        </DrawerDescription>
                    </DrawerHeader>

                    <form onSubmit={submitForm} className="space-y-3 overflow-y-auto px-4 pb-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="store-name" className="text-xs">
                                Nama Toko <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="store-name"
                                required
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                placeholder="Contoh: Toko Sembako Makmur"
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="store-owner" className="text-xs">
                                    Nama Pemilik / PIC
                                </Label>
                                <Input
                                    id="store-owner"
                                    value={form.owner_name}
                                    onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                                    placeholder="Contoh: Ibu Sari"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="store-wa" className="text-xs">
                                    Nomor WhatsApp <span className="text-destructive">*</span>
                                </Label>
                                <Input
                                    id="store-wa"
                                    required
                                    value={form.whatsapp}
                                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                                    placeholder="0812xxxxxxxx"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="store-address" className="text-xs">
                                Alamat Lengkap
                            </Label>
                            <Input
                                id="store-address"
                                value={form.address}
                                onChange={(e) => setForm({ ...form, address: e.target.value })}
                                placeholder="Jl. Merdeka No. 12, Kec. ..."
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs">Titik Lokasi Peta (Opsional)</Label>
                            <MapPicker
                                value={{ latitude: form.latitude, longitude: form.longitude }}
                                referenceLocation={{
                                    latitude: supplierLocation.latitude,
                                    longitude: supplierLocation.longitude,
                                }}
                                referenceLabel="Lokasi Gudang Anda"
                                heightClass="h-56"
                                onChange={(coords) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        latitude: coords.latitude,
                                        longitude: coords.longitude,
                                    }))
                                }
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="store-notes" className="text-xs">
                                Catatan
                            </Label>
                            <Textarea
                                id="store-notes"
                                rows={2}
                                value={form.notes}
                                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                placeholder="Jadwal pengiriman, produk langganan, dll."
                            />
                        </div>

                        <DrawerFooter className="flex-row gap-2 px-0 pt-1">
                            <Button
                                type="button"
                                variant="outline"
                                className="h-10 flex-1 rounded-xl text-xs"
                                onClick={() => setFormOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                disabled={submitting}
                                className="h-10 flex-1 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                                {submitting ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Toko'}
                            </Button>
                        </DrawerFooter>
                    </form>
                </DrawerContent>
            </Drawer>

            {/* Store Detail Drawer */}
            <Drawer open={detailTarget !== null} onOpenChange={(next) => !next && setDetailTarget(null)}>
                <DrawerContent className="max-h-[92vh] md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-lg md:rounded-2xl md:border">
                    <DrawerHeader className="text-left">
                        <div className="flex items-center justify-between gap-2">
                            <DrawerTitle className="truncate text-base">
                                {detailTarget?.name}
                            </DrawerTitle>
                            {detailTarget && (
                                <Badge
                                    variant="secondary"
                                    className={cn(
                                        'shrink-0 text-[10px]',
                                        detailTarget.is_registered &&
                                            detailTarget.has_purchased &&
                                            'bg-primary/15 text-primary',
                                    )}
                                >
                                    {!detailTarget.is_registered
                                        ? 'Manual · Chat WA'
                                        : detailTarget.has_purchased
                                          ? 'Sudah Pernah Beli'
                                          : 'Terdaftar'}
                                </Badge>
                            )}
                        </div>
                    </DrawerHeader>

                    {detailTarget && (
                        <div className="space-y-3.5 overflow-y-auto px-4 pb-4">
                            <div className="space-y-1.5 rounded-xl border bg-muted/20 p-3 text-xs">
                                <p className="font-semibold">{detailTarget.owner_name || 'Pemilik belum diisi'}</p>
                                <p className="text-muted-foreground">{detailTarget.phone || 'No. HP belum diisi'}</p>
                                <p className="text-muted-foreground">
                                    {detailTarget.address || 'Alamat belum dilengkapi'}
                                </p>
                                {detailTarget.notes && (
                                    <p className="pt-1 text-muted-foreground italic">
                                        “{detailTarget.notes}”
                                    </p>
                                )}
                                {detailTarget.latitude !== null && detailTarget.longitude !== null && (
                                    <a
                                        href={`https://www.google.com/maps?q=${detailTarget.latitude},${detailTarget.longitude}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 pt-0.5 font-semibold text-primary hover:underline"
                                    >
                                        <MapPin className="size-3.5" />
                                        {detailTarget.distance_km !== null
                                            ? `${detailTarget.distance_km} km dari lokasi Anda`
                                            : 'Buka Lokasi di Google Maps'}
                                        <ExternalLink className="size-3" />
                                    </a>
                                )}
                            </div>

                            {detailTarget.is_registered && (
                                <div className="grid grid-cols-3 gap-2">
                                    <div className="rounded-xl border bg-card p-2.5 text-center">
                                        <p className="text-[10px] text-muted-foreground">Total PO</p>
                                        <p className="mt-0.5 text-sm font-bold tabular-nums">
                                            {detailTarget.orders_count}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border bg-card p-2.5 text-center">
                                        <p className="text-[10px] text-muted-foreground">Total Belanja</p>
                                        <p className="mt-0.5 text-xs font-bold text-primary tabular-nums">
                                            {formatRupiah(detailTarget.total_spent)}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border bg-card p-2.5 text-center">
                                        <p className="text-[10px] text-muted-foreground">Sisa Tempo</p>
                                        <p className="mt-0.5 text-xs font-bold tabular-nums">
                                            {formatRupiah(detailTarget.unpaid_amount)}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {detailTarget.recent_orders.length > 0 && (
                                <div className="space-y-1.5">
                                    <p className="flex items-center gap-1.5 text-xs font-semibold">
                                        <ReceiptText className="size-3.5 text-primary" />
                                        Riwayat PO Terbaru
                                    </p>
                                    <div className="divide-y overflow-hidden rounded-xl border">
                                        {detailTarget.recent_orders.map((order) => (
                                            <div
                                                key={order.id}
                                                className="flex items-center justify-between gap-2 p-2.5 text-xs"
                                            >
                                                <div className="min-w-0">
                                                    <p className="truncate font-mono text-[11px] font-bold">
                                                        {order.order_number}
                                                    </p>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {order.created_at ? formatDate(order.created_at) : '-'}
                                                    </p>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-2">
                                                    <Badge
                                                        variant="secondary"
                                                        className={cn(
                                                            'h-4.5 rounded px-1.5 text-[9px]',
                                                            orderStatusLabel[order.status].className,
                                                        )}
                                                    >
                                                        {orderStatusLabel[order.status].label}
                                                    </Badge>
                                                    <span className="font-bold tabular-nums">
                                                        {formatRupiah(order.total_amount)}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <DrawerFooter className="flex-row gap-2 px-0 pt-0">
                                {detailTarget.whatsapp && (
                                    <Button
                                        asChild
                                        className="h-10 flex-1 gap-1.5 rounded-xl bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                                    >
                                        <a
                                            href={buildWhatsAppUrl(
                                                detailTarget.whatsapp,
                                                `Halo ${detailTarget.owner_name ?? detailTarget.name}, apakah ada kebutuhan restock minggu ini?`,
                                            )}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            <MessageCircle className="size-4" />
                                            Chat WhatsApp
                                        </a>
                                    </Button>
                                )}
                                {detailTarget.is_registered ? (
                                    <Button asChild variant="outline" className="h-10 flex-1 rounded-xl text-xs">
                                        <Link href="/supplier/orders">Lihat Pesanan</Link>
                                    </Button>
                                ) : (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="h-10 flex-1 gap-1.5 rounded-xl text-xs"
                                        onClick={() => {
                                            const target = detailTarget;
                                            setDetailTarget(null);
                                            openEdit(target);
                                        }}
                                    >
                                        <Pencil className="size-3.5" />
                                        Edit Toko
                                    </Button>
                                )}
                            </DrawerFooter>
                        </div>
                    )}
                </DrawerContent>
            </Drawer>

            {/* Delete Manual Store Confirmation */}
            <AlertDialog open={deleteTarget !== null} onOpenChange={(next) => !next && setDeleteTarget(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus toko manual?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Kontak <strong>{deleteTarget?.name}</strong> akan dihapus dari daftar toko manual Anda.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => {
                                if (deleteTarget?.manual_store_id) {
                                    router.delete(`/supplier/stores/${deleteTarget.manual_store_id}`, {
                                        onFinish: () => setDeleteTarget(null),
                                    });
                                }
                            }}
                        >
                            Ya, Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
