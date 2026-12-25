import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    CreditCard,
    ExternalLink,
    MapPin,
    MessageCircle,
    Pencil,
    Plus,
    Trash2,
    Truck,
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
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Drawer,
    DrawerContent,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { buildWhatsAppUrl } from '@/lib/format';

type Supplier = {
    id: number;
    name: string;
    pic_name: string | null;
    whatsapp: string;
    formatted_whatsapp: string;
    supplier_type: string | null;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    distance_km: number | null;
    notes: string | null;
    products_count: number;
    is_registered: boolean;
    midtrans_enabled: boolean;
};

type Props = {
    suppliers: Supplier[];
    storeLocation: {
        latitude: number | null;
        longitude: number | null;
        address: string | null;
    };
};

export default function TenantSuppliersIndex({ suppliers, storeLocation }: Props) {
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editing, setEditing] = useState<Supplier | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
    const [form, setForm] = useState({
        name: '',
        pic_name: '',
        whatsapp: '',
        supplier_type: '',
        address: '',
        latitude: null as number | null,
        longitude: null as number | null,
        notes: '',
    });

    const hasStoreCoords =
        storeLocation.latitude !== null && storeLocation.longitude !== null;
    const pinnedCount = suppliers.filter(
        (s) => s.latitude !== null && s.longitude !== null,
    ).length;
    const totalProducts = suppliers.reduce((sum, s) => sum + s.products_count, 0);

    const openCreate = () => {
        setEditing(null);
        setForm({
            name: '',
            pic_name: '',
            whatsapp: '',
            supplier_type: '',
            address: '',
            latitude: null,
            longitude: null,
            notes: '',
        });
        setDrawerOpen(true);
    };

    const openEdit = (supplier: Supplier) => {
        setEditing(supplier);
        setForm({
            name: supplier.name,
            pic_name: supplier.pic_name ?? '',
            whatsapp: supplier.whatsapp,
            supplier_type: supplier.supplier_type ?? '',
            address: supplier.address ?? '',
            latitude: supplier.latitude,
            longitude: supplier.longitude,
            notes: supplier.notes ?? '',
        });
        setDrawerOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editing) {
            router.put(`/tenant/suppliers/${editing.id}`, form, {
                onSuccess: () => setDrawerOpen(false),
            });
        } else {
            router.post('/tenant/suppliers', form, {
                onSuccess: () => setDrawerOpen(false),
            });
        }
    };

    const columns = useMemo<ColumnDef<Supplier>[]>(
        () => [
            {
                accessorKey: 'name',
                header: 'Supplier & PIC',
                cell: ({ row }) => {
                    const s = row.original;
                    return (
                        <div className="flex min-w-[180px] items-center gap-2.5">
                            <Avatar className="size-8 shrink-0 rounded-full">
                                <AvatarFallback className="bg-primary/12 text-[11px] font-semibold text-primary">
                                    {s.name.slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                                <p className="truncate text-xs font-semibold sm:text-sm">{s.name}</p>
                                <p className="truncate text-[11px] text-muted-foreground">
                                    {s.pic_name ?? 'PIC -'}
                                    {s.notes ? ` · ${s.notes}` : ''}
                                </p>
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'supplier_type',
                header: 'Label',
                cell: ({ row }) =>
                    row.original.supplier_type ? (
                        <Badge variant="secondary" className="h-5 rounded-md px-2 text-[10px]">
                            {row.original.supplier_type}
                        </Badge>
                    ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                    ),
            },
            {
                accessorKey: 'whatsapp',
                header: 'WhatsApp',
                cell: ({ row }) => (
                    <span className="font-mono text-xs">{row.original.whatsapp}</span>
                ),
            },
            {
                id: 'distance_km',
                header: 'Jarak dari Toko',
                accessorFn: (s) => s.distance_km ?? 999999,
                cell: ({ row }) => {
                    const s = row.original;
                    if (s.distance_km !== null) {
                        return (
                            <a
                                href={`https://www.google.com/maps/search/?api=1&query=${s.latitude},${s.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                            >
                                <MapPin className="size-3.5" />
                                {s.distance_km.toFixed(2)} km
                                <ExternalLink className="size-3 opacity-70" />
                            </a>
                        );
                    }
                    if (s.latitude !== null && s.longitude !== null) {
                        return (
                            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                <MapPin className="size-3" />
                                Terpetakan
                            </span>
                        );
                    }
                    return (
                        <span className="text-[11px] text-muted-foreground">Belum di-pin</span>
                    );
                },
            },
            {
                id: 'payment_mode',
                header: 'Status / Pembayaran',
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
                    const online = s.midtrans_enabled;
                    return (
                        <Badge
                            variant="secondary"
                            className={
                                online
                                    ? 'h-5 gap-1 rounded-md bg-primary/15 px-2 text-[10px] font-semibold text-primary'
                                    : 'h-5 gap-1 rounded-md px-2 text-[10px] text-muted-foreground'
                            }
                        >
                            {online ? (
                                <>
                                    <CreditCard className="size-3" />
                                    Bisa Non-Tunai
                                </>
                            ) : (
                                'Terdaftar · WA'
                            )}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'products_count',
                header: 'Produk',
                cell: ({ row }) => (
                    <span className="text-xs font-medium tabular-nums">
                        {row.original.products_count} item
                    </span>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableHiding: false,
                cell: ({ row }) => {
                    const s = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1">
                            <Button
                                asChild
                                size="sm"
                                variant="outline"
                                className="h-7 rounded-md px-2 text-[11px]"
                            >
                                <a
                                    href={buildWhatsAppUrl(
                                        s.whatsapp,
                                        `Halo ${s.name}, saya ingin menanyakan ketersediaan dan memesan stok barang untuk toko kami.`,
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <MessageCircle className="mr-1 size-3 text-primary" />
                                    WA
                                </a>
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Edit ${s.name}`}
                                className="size-7 rounded-md"
                                onClick={() => openEdit(s)}
                            >
                                <Pencil className="size-3.5" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Hapus ${s.name}`}
                                className="size-7 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeleteTarget(s)}
                            >
                                <Trash2 className="size-3.5" />
                            </Button>
                        </div>
                    );
                },
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Supplier & WhatsApp" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={Truck}
                    title="Supplier & WhatsApp"
                    description="Kelola kontak supplier, titik lokasi peta, jarak dari toko, dan pesan ulang via WA."
                    action={
                        <Button
                            onClick={openCreate}
                            className="h-9 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            <Plus className="mr-1.5 size-4" />
                            Tambah
                        </Button>
                    }
                />

                {!hasStoreCoords && (
                    <Link
                        href="/tenant/settings/store"
                        className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/[0.07] px-3.5 py-2.5 text-xs transition-colors hover:border-amber-500/60"
                    >
                        <span className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
                            <MapPin className="size-4 shrink-0" />
                            Titik lokasi toko belum diatur. Atur di Pengaturan Toko agar jarak supplier terhitung otomatis.
                        </span>
                        <Badge className="shrink-0 bg-amber-600 text-[10px] text-white hover:bg-amber-600">
                            Atur Peta
                        </Badge>
                    </Link>
                )}

                {/* Summary Strip */}
                <div className="grid grid-cols-3 divide-x overflow-hidden rounded-xl border bg-card">
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total Supplier</p>
                        <p className="mt-0.5 text-sm font-bold sm:text-base">{suppliers.length}</p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Terpetakan</p>
                        <p className="mt-0.5 text-sm font-bold text-primary sm:text-base">
                            {pinnedCount}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Produk Terkait</p>
                        <p className="mt-0.5 text-sm font-bold sm:text-base">{totalProducts}</p>
                    </div>
                </div>

                {/* Desktop DataTable */}
                <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                    <DataTable
                        columns={columns}
                        data={suppliers}
                        searchPlaceholder='Cari nama, PIC, atau label "supplier apa"...'
                        emptyMessage="Belum ada data supplier."
                        pageSize={10}
                    />
                </div>

                {/* Mobile Compact List */}
                <div className="md:hidden">
                    {suppliers.length === 0 ? (
                        <TenantEmptyState
                            icon={Truck}
                            title="Belum ada data supplier"
                            description="Simpan kontak supplier agar bisa memesan ulang stok lewat WhatsApp dengan 1 klik."
                            action={
                                <Button
                                    onClick={openCreate}
                                    className="h-9 rounded-lg bg-primary text-xs text-primary-foreground hover:bg-primary/90"
                                >
                                    <Plus className="mr-1.5 size-4" />
                                    Tambah Supplier
                                </Button>
                            }
                        />
                    ) : (
                        <div className="divide-y overflow-hidden rounded-xl border bg-card">
                            {suppliers.map((s) => (
                                <div key={s.id} className="space-y-2 p-3.5">
                                    <div className="flex items-start justify-between gap-2.5">
                                        <div className="flex min-w-0 items-center gap-2.5">
                                            <Avatar className="size-9 rounded-full">
                                                <AvatarFallback className="bg-primary/12 text-xs font-semibold text-primary">
                                                    {s.name.slice(0, 2).toUpperCase()}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <p className="truncate text-sm font-semibold">{s.name}</p>
                                                    {s.supplier_type && (
                                                        <Badge variant="secondary" className="h-4.5 shrink-0 px-1.5 text-[10px]">
                                                            {s.supplier_type}
                                                        </Badge>
                                                    )}
                                                    <Badge
                                                        variant="secondary"
                                                        className={
                                                            s.midtrans_enabled
                                                                ? 'h-4.5 shrink-0 gap-0.5 bg-primary/15 px-1.5 text-[10px] text-primary'
                                                                : 'h-4.5 shrink-0 px-1.5 text-[10px] text-muted-foreground'
                                                        }
                                                    >
                                                        {s.midtrans_enabled ? 'Non-Tunai' : 'Tunai'}
                                                    </Badge>
                                                </div>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {s.pic_name ?? 'PIC'} · {s.whatsapp}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-0.5">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 rounded-lg"
                                                onClick={() => openEdit(s)}
                                            >
                                                <Pencil className="size-3.5" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 rounded-lg text-destructive"
                                                onClick={() => setDeleteTarget(s)}
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between gap-2 pl-11">
                                        {s.distance_km !== null ? (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary">
                                                <MapPin className="size-3" />
                                                {s.distance_km.toFixed(2)} km dari toko
                                            </span>
                                        ) : (
                                            <span className="text-[11px] text-muted-foreground">
                                                {s.products_count} produk
                                            </span>
                                        )}
                                        <Button asChild size="sm" variant="outline" className="h-8 rounded-lg px-2.5 text-xs">
                                            <a
                                                href={buildWhatsAppUrl(
                                                    s.whatsapp,
                                                    `Halo ${s.name}, saya ingin menanyakan ketersediaan dan memesan stok barang untuk toko kami.`,
                                                )}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                <MessageCircle className="mr-1.5 size-3.5 text-primary" />
                                                Chat WA
                                            </a>
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
                <DrawerContent className="max-h-[92vh]">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>
                            {editing ? 'Edit Supplier' : 'Tambah Supplier Baru'}
                        </DrawerTitle>
                    </DrawerHeader>
                    <form onSubmit={submit} className="space-y-3 overflow-y-auto px-4 pb-4">
                        <div className="space-y-1.5">
                            <Label className="text-xs">Nama Supplier</Label>
                            <Input
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                className="h-10 rounded-xl"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label className="text-xs">Nama PIC</Label>
                                <Input
                                    value={form.pic_name}
                                    onChange={(e) =>
                                        setForm({ ...form, pic_name: e.target.value })
                                    }
                                    className="h-10 rounded-xl"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">No. WhatsApp</Label>
                                <Input
                                    value={form.whatsapp}
                                    onChange={(e) =>
                                        setForm({ ...form, whatsapp: e.target.value })
                                    }
                                    placeholder="0812..."
                                    className="h-10 rounded-xl"
                                    required
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs">Supplier Apa (Label/Kategori)</Label>
                            <Input
                                value={form.supplier_type}
                                onChange={(e) =>
                                    setForm({ ...form, supplier_type: e.target.value })
                                }
                                placeholder="Sembako, Minuman, Kemasan, Elektronik..."
                                className="h-10 rounded-xl"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs">Alamat / Catatan</Label>
                            <Textarea
                                value={form.notes}
                                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                rows={2}
                                className="rounded-xl"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="flex items-center gap-1.5 text-xs">
                                <MapPin className="size-3.5 text-primary" />
                                Titik Lokasi Supplier (Opsional)
                            </Label>
                            <MapPicker
                                value={{ latitude: form.latitude, longitude: form.longitude }}
                                referenceLocation={
                                    hasStoreCoords
                                        ? {
                                              latitude: storeLocation.latitude,
                                              longitude: storeLocation.longitude,
                                          }
                                        : null
                                }
                                onChange={(coords) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        latitude: coords.latitude,
                                        longitude: coords.longitude,
                                    }))
                                }
                                heightClass="h-52"
                            />
                        </div>
                        <DrawerFooter className="px-0 pt-2">
                            <Button
                                type="submit"
                                className="h-11 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                Simpan Supplier
                            </Button>
                        </DrawerFooter>
                    </form>
                </DrawerContent>
            </Drawer>

            <AlertDialog
                open={deleteTarget !== null}
                onOpenChange={(next) => !next && setDeleteTarget(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus supplier?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Supplier &ldquo;{deleteTarget?.name}&rdquo; akan dihapus permanen.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={() => {
                                if (!deleteTarget) return;
                                router.delete(`/tenant/suppliers/${deleteTarget.id}`, {
                                    onSuccess: () => setDeleteTarget(null),
                                });
                            }}
                        >
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
