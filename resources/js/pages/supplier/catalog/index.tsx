import { Head, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    AlertTriangle,
    CheckCircle2,
    ImagePlus,
    LayoutGrid,
    List,
    Package,
    PackagePlus,
    Pencil,
    Plus,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Combobox } from '@/components/combobox';
import { CurrencyInput } from '@/components/currency-input';
import { DataTable } from '@/components/data-table';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type SupplierExtraUnit = {
    id?: number;
    unit: string;
    unit_qty: number;
    unit_note: string | null;
    price: number;
};

type SupplierExtraUnitFormRow = {
    id?: number;
    unit: string;
    unit_qty: string;
    unit_note: string;
    price: string;
};

type SupplierProductRow = {
    id: number;
    name: string;
    sku: string | null;
    category_name: string | null;
    unit: string;
    unit_qty: number;
    unit_note: string | null;
    price: number;
    min_order_qty: number;
    stock: number;
    image_url: string | null;
    description: string | null;
    is_active: boolean;
    extra_units?: SupplierExtraUnit[];
};

type UnitOption = {
    id: number;
    code: string;
    name: string;
    description: string | null;
};

type CategoryOption = {
    id: number;
    slug: string;
    name: string;
    description: string | null;
};

type Props = {
    products: SupplierProductRow[];
    units: UnitOption[];
    categories: CategoryOption[];
    lowStockThreshold?: number;
    initialTab?: 'all' | 'low_stock';
};

const emptyForm = {
    name: '',
    sku: '',
    category_name: '',
    unit: 'dus',
    unit_qty: '1',
    unit_note: '',
    price: '0',
    min_order_qty: '1',
    stock: '0',
    description: '',
    is_active: true,
    image: null as File | null,
};

function stockRatio(stock: number, threshold: number): number {
    if (threshold <= 0) {
        return stock > 0 ? 100 : 0;
    }
    return Math.min(100, Math.max(0, Math.round((stock / threshold) * 100)));
}

export default function SupplierCatalogIndex({
    products,
    units,
    categories: masterCategories,
    lowStockThreshold = 5,
    initialTab = 'all',
}: Props) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [activeTab, setActiveTab] = useState<'all' | 'low_stock'>(initialTab);
    const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
    const [gridSearch, setGridSearch] = useState('');

    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<SupplierProductRow | null>(null);
    const [extraUnits, setExtraUnits] = useState<SupplierExtraUnitFormRow[]>([]);
    const [deleteTarget, setDeleteTarget] = useState<SupplierProductRow | null>(null);
    const [restockTarget, setRestockTarget] = useState<SupplierProductRow | null>(null);
    const [restockValue, setRestockValue] = useState('0');
    const [restockSaving, setRestockSaving] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    useEffect(() => {
        setActiveTab(initialTab);
    }, [initialTab]);

    useEffect(() => {
        if (!form.image) {
            setPreviewUrl(editing?.image_url ?? null);
            return;
        }
        const url = URL.createObjectURL(form.image);
        setPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [form.image, editing?.image_url]);

    const unitOptions = useMemo(() => {
        const list = units.map((u) => ({
            value: u.code,
            label: u.name,
            description: u.description ?? undefined,
            searchText: `${u.code} ${u.name} ${u.description ?? ''}`,
        }));
        if (form.unit && !list.some((opt) => opt.value === form.unit)) {
            list.unshift({
                value: form.unit,
                label: form.unit,
                description: 'Satuan saat ini',
                searchText: form.unit,
            });
        }
        return list;
    }, [units, form.unit]);

    const categoryOptions = useMemo(() => {
        const list = masterCategories.map((c) => ({
            value: c.name,
            label: c.name,
            description: c.description ?? undefined,
            searchText: `${c.name} ${c.slug} ${c.description ?? ''}`,
        }));
        if (form.category_name && !list.some((opt) => opt.value === form.category_name)) {
            list.unshift({
                value: form.category_name,
                label: form.category_name,
                description: 'Kategori saat ini',
                searchText: form.category_name,
            });
        }
        return list;
    }, [masterCategories, form.category_name]);

    const categories = useMemo(() => {
        const set = new Set<string>();
        products.forEach((p) => {
            if (p.category_name) {
                set.add(p.category_name);
            }
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [products]);

    const activeCount = products.filter((p) => p.is_active).length;
    const inactiveCount = products.length - activeCount;

    const lowStockProducts = useMemo(
        () =>
            products
                .filter((p) => p.is_active && p.stock <= lowStockThreshold)
                .sort((a, b) => a.stock - b.stock),
        [products, lowStockThreshold],
    );

    const outOfStockCount = lowStockProducts.filter((p) => p.stock <= 0).length;

    const filteredProducts = useMemo(() => {
        const q = gridSearch.trim().toLowerCase();
        return products.filter((p) => {
            if (categoryFilter !== 'all' && (p.category_name ?? '') !== categoryFilter) {
                return false;
            }
            if (statusFilter === 'active' && !p.is_active) {
                return false;
            }
            if (statusFilter === 'inactive' && p.is_active) {
                return false;
            }
            if (q && viewMode === 'grid') {
                const hay = `${p.name} ${p.sku ?? ''} ${p.category_name ?? ''}`.toLowerCase();
                if (!hay.includes(q)) {
                    return false;
                }
            }
            return true;
        });
    }, [products, categoryFilter, statusFilter, gridSearch, viewMode]);

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setExtraUnits([]);
        setOpen(true);
    };

    const openEdit = (item: SupplierProductRow) => {
        setEditing(item);
        setForm({
            name: item.name,
            sku: item.sku ?? '',
            category_name: item.category_name ?? '',
            unit: item.unit,
            unit_qty: String(item.unit_qty || 1),
            unit_note: item.unit_note ?? '',
            price: String(item.price),
            min_order_qty: String(item.min_order_qty),
            stock: String(item.stock),
            description: item.description ?? '',
            is_active: item.is_active,
            image: null,
        });
        setExtraUnits(
            (item.extra_units ?? []).map((u) => ({
                id: u.id,
                unit: u.unit,
                unit_qty: String(u.unit_qty || 1),
                unit_note: u.unit_note ?? '',
                price: String(u.price),
            })),
        );
        setOpen(true);
    };

    const openRestock = (item: SupplierProductRow) => {
        setRestockTarget(item);
        setRestockValue(String(item.stock));
    };

    const submitRestock = (e: React.FormEvent) => {
        e.preventDefault();
        if (!restockTarget) return;
        const parsed = Math.max(0, Number.parseInt(restockValue || '0', 10) || 0);
        setRestockSaving(true);
        router.patch(
            `/supplier/catalog/${restockTarget.id}/restock`,
            { stock: parsed },
            {
                preserveScroll: true,
                onSuccess: () => setRestockTarget(null),
                onFinish: () => setRestockSaving(false),
            },
        );
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const fd = new FormData();
        fd.append('name', form.name);
        fd.append('sku', form.sku);
        fd.append('category_name', form.category_name);
        fd.append('unit', form.unit);
        fd.append('unit_qty', form.unit_qty || '1');
        fd.append('unit_note', form.unit_note || '');
        fd.append('price', form.price || '0');
        fd.append('min_order_qty', form.min_order_qty || '1');
        fd.append('stock', form.stock || '0');
        fd.append('description', form.description);
        fd.append('is_active', form.is_active ? '1' : '0');
        fd.append(
            'extra_units',
            JSON.stringify(
                extraUnits
                    .filter((u) => u.unit.trim() !== '')
                    .map((u) => ({
                        id: u.id ?? null,
                        unit: u.unit.trim(),
                        unit_qty: Math.max(1, Number(u.unit_qty || 1)),
                        unit_note: u.unit_note.trim() || null,
                        price: Math.max(0, Number(u.price || 0)),
                    })),
            ),
        );
        if (form.image) {
            fd.append('image', form.image);
        }

        if (editing) {
            fd.append('_method', 'PUT');
            router.post(`/supplier/catalog/${editing.id}`, fd, {
                onSuccess: () => {
                    setOpen(false);
                    setEditing(null);
                },
            });
            return;
        }

        router.post('/supplier/catalog', fd, {
            onSuccess: () => {
                setOpen(false);
                setForm(emptyForm);
            },
        });
    };

    const columns = useMemo<ColumnDef<SupplierProductRow>[]>(
        () => [
            {
                accessorKey: 'name',
                header: 'Produk',
                cell: ({ row }) => {
                    const p = row.original;
                    return (
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40">
                                {p.image_url ? (
                                    <img
                                        src={p.image_url}
                                        alt={p.name}
                                        className="size-full object-cover"
                                    />
                                ) : (
                                    <Package className="size-4 text-muted-foreground" />
                                )}
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-xs font-semibold">{p.name}</p>
                                <p className="truncate text-[11px] text-muted-foreground">
                                    {p.category_name || 'Umum'}
                                    {p.sku ? ` · ${p.sku}` : ''}
                                </p>
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'price',
                header: 'Harga Grosir',
                cell: ({ row }) => (
                    <span className="text-xs font-bold text-primary tabular-nums">
                        {formatRupiah(row.original.price)}
                        <span className="font-normal text-muted-foreground">
                            /{row.original.unit}
                        </span>
                    </span>
                ),
            },
            {
                accessorKey: 'min_order_qty',
                header: 'MOQ',
                cell: ({ row }) => (
                    <div className="space-y-0.5">
                        <span className="text-xs tabular-nums">
                            {formatNumber(row.original.min_order_qty)} {row.original.unit}
                        </span>
                        {(row.original.unit_qty > 1 || row.original.unit_note) && (
                            <p className="text-[10px] text-muted-foreground">
                                {row.original.unit_note || `Isi ${formatNumber(row.original.unit_qty)}/${row.original.unit}`}
                            </p>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'stock',
                header: 'Stok',
                cell: ({ row }) => {
                    const p = row.original;
                    const isEmpty = p.stock <= 0;
                    const isLow = p.is_active && p.stock <= lowStockThreshold;
                    return (
                        <div className="space-y-1">
                            <div className="flex items-center gap-1.5">
                                <Badge
                                    variant="secondary"
                                    className={cn(
                                        'h-5 rounded-md px-2 text-[10px] font-semibold tabular-nums',
                                        isEmpty && p.is_active
                                            ? 'bg-destructive/15 text-destructive'
                                            : isLow
                                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                              : '',
                                    )}
                                >
                                    {formatNumber(p.stock)} {p.unit}
                                </Badge>
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'is_active',
                header: 'Status',
                cell: ({ row }) => (
                    <Badge
                        variant="secondary"
                        className={
                            row.original.is_active
                                ? 'h-5 rounded-md bg-primary/15 px-2 text-[10px] font-semibold text-primary'
                                : 'h-5 rounded-md px-2 text-[10px] text-muted-foreground'
                        }
                    >
                        {row.original.is_active ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableHiding: false,
                cell: ({ row }) => {
                    const p = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7 rounded-md text-primary hover:bg-primary/10 hover:text-primary"
                                aria-label={`Restok ${p.name}`}
                                title="Restok cepat"
                                onClick={() => openRestock(p)}
                            >
                                <PackagePlus className="size-3.5" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7 rounded-md"
                                aria-label={`Edit ${p.name}`}
                                onClick={() => openEdit(p)}
                            >
                                <Pencil className="size-3.5" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive"
                                aria-label={`Hapus ${p.name}`}
                                onClick={() => setDeleteTarget(p)}
                            >
                                <Trash2 className="size-3.5" />
                            </Button>
                        </div>
                    );
                },
            },
        ],
        [lowStockThreshold],
    );

    const lowStockColumns = useMemo<ColumnDef<SupplierProductRow>[]>(
        () => [
            {
                accessorKey: 'name',
                header: 'Produk',
                cell: ({ row }) => {
                    const p = row.original;
                    return (
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40">
                                {p.image_url ? (
                                    <img
                                        src={p.image_url}
                                        alt={p.name}
                                        className="size-full object-cover"
                                    />
                                ) : (
                                    <Package className="size-4 text-muted-foreground" />
                                )}
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-xs font-semibold">{p.name}</p>
                                <p className="truncate text-[11px] text-muted-foreground">
                                    {p.category_name || 'Umum'}
                                    {p.sku ? ` · ${p.sku}` : ''}
                                </p>
                            </div>
                        </div>
                    );
                },
            },
            {
                id: 'alert_status',
                header: 'Status',
                cell: ({ row }) => {
                    const isEmpty = row.original.stock <= 0;
                    return (
                        <Badge
                            variant="secondary"
                            className={
                                isEmpty
                                    ? 'h-5 rounded-md bg-destructive/15 px-2 text-[10px] font-semibold text-destructive'
                                    : 'h-5 rounded-md bg-amber-500/15 px-2 text-[10px] font-semibold text-amber-700 dark:text-amber-300'
                            }
                        >
                            {isEmpty ? 'Habis' : 'Menipis'}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'stock',
                header: 'Stok / Batas Min',
                cell: ({ row }) => {
                    const p = row.original;
                    const ratio = stockRatio(p.stock, lowStockThreshold);
                    const isEmpty = p.stock <= 0;
                    return (
                        <div className="min-w-[140px] space-y-1">
                            <div className="flex items-center justify-between text-[11px] tabular-nums">
                                <span
                                    className={cn(
                                        'font-bold',
                                        isEmpty
                                            ? 'text-destructive'
                                            : 'text-amber-700 dark:text-amber-300',
                                    )}
                                >
                                    {formatNumber(p.stock)} {p.unit}
                                </span>
                                <span className="text-muted-foreground">
                                    Min {lowStockThreshold}
                                </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                                <div
                                    className={cn(
                                        'h-full rounded-full transition-all',
                                        isEmpty ? 'bg-destructive' : 'bg-amber-500',
                                    )}
                                    style={{ width: `${ratio}%` }}
                                />
                            </div>
                        </div>
                    );
                },
            },
            {
                accessorKey: 'price',
                header: 'Harga Grosir',
                cell: ({ row }) => (
                    <span className="text-xs font-semibold tabular-nums">
                        {formatRupiah(row.original.price)}
                        <span className="font-normal text-muted-foreground">
                            /{row.original.unit}
                        </span>
                    </span>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableHiding: false,
                cell: ({ row }) => {
                    const p = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1.5">
                            <Button
                                size="sm"
                                className="h-7 gap-1 rounded-md bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground hover:bg-primary/90"
                                onClick={() => openRestock(p)}
                            >
                                <PackagePlus className="size-3.5" />
                                Restok
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-7 rounded-md"
                                aria-label={`Edit ${p.name}`}
                                onClick={() => openEdit(p)}
                            >
                                <Pencil className="size-3.5" />
                            </Button>
                        </div>
                    );
                },
            },
        ],
        [lowStockThreshold],
    );

    return (
        <>
            <Head title="Katalog Grosir" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={Package}
                    title="Katalog Grosir"
                    description="Kelola daftar barang, pantau stok menipis, dan restok cepat untuk toko langganan."
                    action={
                        <Button
                            onClick={openCreate}
                            className="h-9 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            <Plus className="mr-1.5 size-4" />
                            Tambah Produk
                        </Button>
                    }
                />

                {/* Clickable Compact Summary Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                            setActiveTab('all');
                            setStatusFilter('all');
                        }}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Total Produk</p>
                        <p className="text-sm font-bold tabular-nums sm:text-base">
                            {products.length}
                        </p>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                            setActiveTab('all');
                            setStatusFilter('active');
                        }}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Aktif Dijual</p>
                        <p className="text-sm font-bold text-primary tabular-nums sm:text-base">
                            {activeCount}
                        </p>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setActiveTab('low_stock')}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Stok Menipis</p>
                        <p
                            className={cn(
                                'text-sm font-bold tabular-nums sm:text-base',
                                lowStockProducts.length > 0 && 'text-destructive',
                            )}
                        >
                            {lowStockProducts.length}
                            {outOfStockCount > 0 && (
                                <span className="ml-1.5 text-[10px] font-medium text-destructive/80">
                                    ({outOfStockCount} habis)
                                </span>
                            )}
                        </p>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => {
                            setActiveTab('all');
                            setStatusFilter('inactive');
                        }}
                        className="flex h-auto flex-col items-start justify-start gap-0.5 rounded-none px-3.5 py-2.5 text-left font-normal hover:bg-muted/40"
                    >
                        <p className="text-[11px] text-muted-foreground">Nonaktif</p>
                        <p className="text-sm font-bold tabular-nums sm:text-base">
                            {inactiveCount}
                        </p>
                    </Button>
                </div>

                {/* Alert Banner when Low Stock exists & currently on All tab */}
                {lowStockProducts.length > 0 && activeTab === 'all' && (
                    <div className="flex flex-col gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-2.5">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300">
                                <AlertTriangle className="size-4" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-foreground">
                                    {lowStockProducts.length} produk stoknya menipis atau habis
                                    {outOfStockCount > 0 ? ` (${outOfStockCount} sudah habis)` : ''}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    Segera lakukan restok agar toko langganan tetap bisa membuat PO.
                                </p>
                            </div>
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-8 shrink-0 rounded-lg border-amber-500/40 bg-background/80 text-xs font-semibold hover:bg-background"
                            onClick={() => setActiveTab('low_stock')}
                        >
                            Lihat Stok Menipis
                        </Button>
                    </div>
                )}

                <Tabs
                    value={activeTab}
                    onValueChange={(v) => setActiveTab(v as 'all' | 'low_stock')}
                    className="space-y-3"
                >
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <TabsList className="grid h-9 w-full grid-cols-2 rounded-xl bg-muted/70 p-1 sm:w-auto">
                            <TabsTrigger
                                value="all"
                                className="h-7 gap-1.5 rounded-lg px-3 text-xs font-medium"
                            >
                                <Package className="size-3.5" />
                                Semua Produk
                                <Badge variant="secondary" className="h-4.5 rounded-full px-1.5 text-[10px]">
                                    {products.length}
                                </Badge>
                            </TabsTrigger>
                            <TabsTrigger
                                value="low_stock"
                                className="h-7 gap-1.5 rounded-lg px-3 text-xs font-medium"
                            >
                                <AlertTriangle className="size-3.5" />
                                Stok Menipis
                                {lowStockProducts.length > 0 && (
                                    <Badge
                                        variant="destructive"
                                        className="h-4.5 rounded-full px-1.5 text-[10px]"
                                    >
                                        {lowStockProducts.length}
                                    </Badge>
                                )}
                            </TabsTrigger>
                        </TabsList>

                        {activeTab === 'all' && (
                            <div className="flex flex-wrap items-center gap-2">
                                {categories.length > 0 && (
                                    <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                                        <SelectTrigger className="h-9 w-[140px] rounded-lg bg-card text-xs">
                                            <SelectValue placeholder="Kategori" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Semua Kategori</SelectItem>
                                            {categories.map((cat) => (
                                                <SelectItem key={cat} value={cat}>
                                                    {cat}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                                <Select
                                    value={statusFilter}
                                    onValueChange={(v) =>
                                        setStatusFilter(v as 'all' | 'active' | 'inactive')
                                    }
                                >
                                    <SelectTrigger className="h-9 w-[124px] rounded-lg bg-card text-xs">
                                        <SelectValue placeholder="Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Status</SelectItem>
                                        <SelectItem value="active">Aktif</SelectItem>
                                        <SelectItem value="inactive">Nonaktif</SelectItem>
                                    </SelectContent>
                                </Select>
                                <div className="hidden items-center rounded-lg border bg-card p-0.5 md:flex">
                                    <Button
                                        type="button"
                                        variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                                        size="icon"
                                        className="size-7 rounded-md"
                                        aria-label="Tampilan tabel"
                                        onClick={() => setViewMode('table')}
                                    >
                                        <List className="size-3.5" />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                                        size="icon"
                                        className="size-7 rounded-md"
                                        aria-label="Tampilan grid"
                                        onClick={() => setViewMode('grid')}
                                    >
                                        <LayoutGrid className="size-3.5" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* TAB 1: SEMUA PRODUK */}
                    <TabsContent value="all" className="mt-0 space-y-3">
                        {/* Desktop Table View */}
                        {viewMode === 'table' && (
                            <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                                <DataTable
                                    columns={columns}
                                    data={filteredProducts}
                                    searchPlaceholder="Cari nama produk, SKU, atau kategori..."
                                    emptyMessage="Belum ada produk grosir yang sesuai filter."
                                    pageSize={10}
                                />
                            </div>
                        )}

                        {/* Desktop Grid View */}
                        {viewMode === 'grid' && (
                            <div className="hidden space-y-3 md:block">
                                <div className="relative max-w-sm">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        value={gridSearch}
                                        onChange={(e) => setGridSearch(e.target.value)}
                                        placeholder="Cari nama produk, SKU, kategori..."
                                        className="h-9 rounded-lg bg-card pl-8.5 text-xs"
                                    />
                                </div>
                                {filteredProducts.length === 0 ? (
                                    <TenantEmptyState
                                        icon={Package}
                                        title="Tidak ada produk ditemukan"
                                        description="Coba ubah filter atau kata kunci pencarian Anda."
                                    />
                                ) : (
                                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
                                        {filteredProducts.map((p) => {
                                            const isEmpty = p.is_active && p.stock <= 0;
                                            const isLow =
                                                p.is_active && p.stock <= lowStockThreshold;
                                            return (
                                                <div
                                                    key={p.id}
                                                    className="group flex flex-col overflow-hidden rounded-xl border bg-card transition-colors hover:border-primary/40"
                                                >
                                                    <div className="relative aspect-[4/3] overflow-hidden bg-muted/40">
                                                        {p.image_url ? (
                                                            <img
                                                                src={p.image_url}
                                                                alt={p.name}
                                                                className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                            />
                                                        ) : (
                                                            <div className="flex size-full items-center justify-center">
                                                                <Package className="size-8 text-muted-foreground/50" />
                                                            </div>
                                                        )}
                                                        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                                                            {!p.is_active ? (
                                                                <Badge
                                                                    variant="secondary"
                                                                    className="h-5 rounded-md bg-background/90 px-1.5 text-[10px]"
                                                                >
                                                                    Nonaktif
                                                                </Badge>
                                                            ) : isEmpty ? (
                                                                <Badge className="h-5 rounded-md bg-destructive px-1.5 text-[10px] text-white">
                                                                    Habis
                                                                </Badge>
                                                            ) : isLow ? (
                                                                <Badge className="h-5 rounded-md bg-amber-500 px-1.5 text-[10px] text-white">
                                                                    Menipis
                                                                </Badge>
                                                            ) : null}
                                                        </div>
                                                    </div>
                                                    <div className="flex flex-1 flex-col p-3">
                                                        <p className="truncate text-[11px] text-muted-foreground">
                                                            {p.category_name || 'Umum'}
                                                            {p.sku ? ` · ${p.sku}` : ''}
                                                        </p>
                                                        <p className="mt-0.5 line-clamp-2 text-xs font-semibold leading-snug">
                                                            {p.name}
                                                        </p>
                                                        <p className="mt-2 text-sm font-bold text-primary tabular-nums">
                                                            {formatRupiah(p.price)}
                                                            <span className="text-[11px] font-normal text-muted-foreground">
                                                                /{p.unit}
                                                            </span>
                                                        </p>
                                                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                                                            <span>
                                                                Stok{' '}
                                                                <strong
                                                                    className={cn(
                                                                        isEmpty
                                                                            ? 'text-destructive'
                                                                            : isLow
                                                                              ? 'text-amber-700 dark:text-amber-300'
                                                                              : 'text-foreground',
                                                                    )}
                                                                >
                                                                    {formatNumber(p.stock)}
                                                                </strong>
                                                            </span>
                                                            <span>MOQ {formatNumber(p.min_order_qty)}</span>
                                                        </div>
                                                        <div className="mt-3 flex items-center gap-1 border-t pt-2.5">
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="h-7 flex-1 gap-1 rounded-md text-[11px]"
                                                                onClick={() => openRestock(p)}
                                                            >
                                                                <PackagePlus className="size-3" />
                                                                Restok
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-7 rounded-md"
                                                                onClick={() => openEdit(p)}
                                                            >
                                                                <Pencil className="size-3.5" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="size-7 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                                onClick={() => setDeleteTarget(p)}
                                                            >
                                                                <Trash2 className="size-3.5" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Mobile Compact List */}
                        <div className="md:hidden">
                            {filteredProducts.length === 0 ? (
                                <TenantEmptyState
                                    icon={Package}
                                    title="Katalog masih kosong"
                                    description="Tambahkan produk grosir beserta harga, MOQ, dan stok tersedia."
                                    action={
                                        <Button
                                            onClick={openCreate}
                                            className="h-9 rounded-lg bg-primary text-xs text-primary-foreground hover:bg-primary/90"
                                        >
                                            <Plus className="mr-1.5 size-4" />
                                            Tambah Produk
                                        </Button>
                                    }
                                />
                            ) : (
                                <div className="divide-y overflow-hidden rounded-xl border bg-card">
                                    {filteredProducts.map((p) => {
                                        const isEmpty = p.is_active && p.stock <= 0;
                                        const isLow =
                                            p.is_active && p.stock <= lowStockThreshold;
                                        return (
                                            <div key={p.id} className="flex items-center gap-3 p-3.5">
                                                <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40">
                                                    {p.image_url ? (
                                                        <img
                                                            src={p.image_url}
                                                            alt={p.name}
                                                            className="size-full object-cover"
                                                        />
                                                    ) : (
                                                        <Package className="size-4 text-muted-foreground" />
                                                    )}
                                                </div>
                                                <div className="min-w-0 flex-1 space-y-0.5">
                                                    <div className="flex items-center gap-1.5">
                                                        <p className="truncate text-sm font-semibold">
                                                            {p.name}
                                                        </p>
                                                    </div>
                                                    <p className="text-xs font-bold text-primary tabular-nums">
                                                        {formatRupiah(p.price)}/{p.unit}
                                                    </p>
                                                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                                                        <span
                                                            className={cn(
                                                                isEmpty
                                                                    ? 'font-semibold text-destructive'
                                                                    : isLow
                                                                      ? 'font-semibold text-amber-700 dark:text-amber-300'
                                                                      : '',
                                                            )}
                                                        >
                                                            Stok {formatNumber(p.stock)}
                                                        </span>
                                                        <span>·</span>
                                                        <span>MOQ {formatNumber(p.min_order_qty)}</span>
                                                        {!p.is_active && (
                                                            <Badge
                                                                variant="secondary"
                                                                className="h-4 rounded px-1 text-[9px]"
                                                            >
                                                                Nonaktif
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex shrink-0 items-center gap-0.5">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8 rounded-lg text-primary"
                                                        onClick={() => openRestock(p)}
                                                    >
                                                        <PackagePlus className="size-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8 rounded-lg"
                                                        onClick={() => openEdit(p)}
                                                    >
                                                        <Pencil className="size-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8 rounded-lg text-destructive"
                                                        onClick={() => setDeleteTarget(p)}
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </TabsContent>

                    {/* TAB 2: STOK MENIPIS */}
                    <TabsContent value="low_stock" className="mt-0 space-y-3">
                        {lowStockProducts.length === 0 ? (
                            <TenantEmptyState
                                icon={CheckCircle2}
                                title="Semua stok produk aman"
                                description={`Tidak ada produk aktif dengan stok ${lowStockThreshold} atau kurang.`}
                            />
                        ) : (
                            <>
                                {/* Desktop DataTable */}
                                <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                                    <DataTable
                                        columns={lowStockColumns}
                                        data={lowStockProducts}
                                        searchPlaceholder="Cari barang yang menipis..."
                                        emptyMessage="Tidak ada produk menipis."
                                        pageSize={10}
                                    />
                                </div>

                                {/* Mobile Compact List with Progress Bars */}
                                <div className="divide-y overflow-hidden rounded-xl border bg-card md:hidden">
                                    {lowStockProducts.map((p) => {
                                        const isEmpty = p.stock <= 0;
                                        const ratio = stockRatio(p.stock, lowStockThreshold);
                                        return (
                                            <div key={p.id} className="space-y-2.5 p-3.5">
                                                <div className="flex items-start justify-between gap-2.5">
                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                        <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40">
                                                            {p.image_url ? (
                                                                <img
                                                                    src={p.image_url}
                                                                    alt={p.name}
                                                                    className="size-full object-cover"
                                                                />
                                                            ) : (
                                                                <Package className="size-4 text-muted-foreground" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-semibold">
                                                                {p.name}
                                                            </p>
                                                            <p className="text-[11px] text-muted-foreground">
                                                                {formatRupiah(p.price)}/{p.unit}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Badge
                                                        variant="secondary"
                                                        className={
                                                            isEmpty
                                                                ? 'h-5 shrink-0 rounded-md bg-destructive/15 px-2 text-[10px] font-semibold text-destructive'
                                                                : 'h-5 shrink-0 rounded-md bg-amber-500/15 px-2 text-[10px] font-semibold text-amber-700 dark:text-amber-300'
                                                        }
                                                    >
                                                        {isEmpty ? 'Habis' : 'Menipis'}
                                                    </Badge>
                                                </div>

                                                <div className="space-y-1">
                                                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                                                        <span
                                                            className={cn(
                                                                'font-bold',
                                                                isEmpty
                                                                    ? 'text-destructive'
                                                                    : 'text-amber-700 dark:text-amber-300',
                                                            )}
                                                        >
                                                            Sisa {formatNumber(p.stock)} {p.unit}
                                                        </span>
                                                        <span className="text-muted-foreground">
                                                            Batas min {lowStockThreshold}
                                                        </span>
                                                    </div>
                                                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                                                        <div
                                                            className={cn(
                                                                'h-full rounded-full transition-all',
                                                                isEmpty
                                                                    ? 'bg-destructive'
                                                                    : 'bg-amber-500',
                                                            )}
                                                            style={{ width: `${ratio}%` }}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        size="sm"
                                                        className="h-8 flex-1 gap-1.5 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                                                        onClick={() => openRestock(p)}
                                                    >
                                                        <PackagePlus className="size-3.5" />
                                                        Restok Cepat
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-8 rounded-lg px-3 text-xs"
                                                        onClick={() => openEdit(p)}
                                                    >
                                                        Edit
                                                    </Button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}
                    </TabsContent>
                </Tabs>
            </div>

            {/* Quick Restock Drawer */}
            <Drawer
                open={restockTarget !== null}
                onOpenChange={(next) => !next && setRestockTarget(null)}
            >
                <DrawerContent className="md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-sm md:rounded-2xl md:border">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>Restok Cepat</DrawerTitle>
                        <DrawerDescription>
                            {restockTarget?.name} · Stok saat ini:{' '}
                            <strong className="text-foreground">
                                {formatNumber(restockTarget?.stock ?? 0)} {restockTarget?.unit}
                            </strong>
                        </DrawerDescription>
                    </DrawerHeader>
                    <form onSubmit={submitRestock} className="space-y-3 px-4 pb-4">
                        <div className="space-y-1.5">
                            <Label className="text-xs">
                                Jumlah Stok Baru ({restockTarget?.unit})
                            </Label>
                            <Input
                                type="number"
                                min={0}
                                value={restockValue}
                                onChange={(e) => setRestockValue(e.target.value)}
                                className="h-11 rounded-xl text-base font-bold tabular-nums"
                                required
                                autoFocus
                            />
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                            {[5, 10, 25, 50].map((add) => (
                                <Button
                                    key={add}
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-8 rounded-lg text-xs font-semibold"
                                    onClick={() => {
                                        const cur = Number.parseInt(restockValue || '0', 10) || 0;
                                        setRestockValue(String(cur + add));
                                    }}
                                >
                                    +{add}
                                </Button>
                            ))}
                        </div>
                        <DrawerFooter className="px-0 pt-2">
                            <Button
                                type="submit"
                                disabled={restockSaving}
                                className="h-11 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                {restockSaving ? 'Menyimpan...' : 'Simpan Stok Baru'}
                            </Button>
                        </DrawerFooter>
                    </form>
                </DrawerContent>
            </Drawer>

            {/* Create / Edit Product Drawer */}
            <Drawer
                open={open}
                onOpenChange={(next) => {
                    setOpen(next);
                    if (!next) setEditing(null);
                }}
            >
                <DrawerContent className="max-h-[92vh] md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-lg md:rounded-2xl md:border">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>
                            {editing ? 'Edit Produk Grosir' : 'Tambah Produk Grosir'}
                        </DrawerTitle>
                    </DrawerHeader>
                    <form onSubmit={submit} className="space-y-3 overflow-y-auto px-4 pb-4">
                        <div className="flex items-center gap-3 rounded-xl border bg-muted/20 p-2.5">
                            <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-background">
                                {previewUrl ? (
                                    <img
                                        src={previewUrl}
                                        alt="Preview"
                                        className="size-full object-cover"
                                    />
                                ) : (
                                    <Package className="size-5 text-muted-foreground" />
                                )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            image: e.target.files?.[0] ?? null,
                                        })
                                    }
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-8 gap-1.5 rounded-lg text-xs"
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    <ImagePlus className="size-3.5" />
                                    {previewUrl ? 'Ganti Foto' : 'Upload Foto'}
                                </Button>
                                {form.image && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 gap-1 rounded-lg px-2 text-xs text-muted-foreground"
                                        onClick={() => setForm({ ...form, image: null })}
                                    >
                                        <X className="size-3.5" />
                                        Batal
                                    </Button>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs">Nama Produk</Label>
                            <Input
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                placeholder="Misal: Air Mineral 600ml (Dus isi 24)"
                                className="h-10 rounded-xl"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label className="text-xs">Kategori</Label>
                                <Combobox
                                    options={categoryOptions}
                                    value={form.category_name}
                                    onValueChange={(value) =>
                                        setForm({ ...form, category_name: value })
                                    }
                                    placeholder="Pilih kategori..."
                                    searchPlaceholder="Cari kategori (Sembako, Minuman)..."
                                    emptyText="Kategori tidak ditemukan."
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">SKU (Opsional)</Label>
                                <Input
                                    value={form.sku}
                                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                                    placeholder="SUP-001"
                                    className="h-10 rounded-xl"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label className="text-xs">Harga Grosir (Rp)</Label>
                                <CurrencyInput
                                    value={form.price}
                                    onValueChange={(raw) => setForm({ ...form, price: raw })}
                                    className="h-10 rounded-xl"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">Satuan</Label>
                                <Combobox
                                    options={unitOptions}
                                    value={form.unit}
                                    onValueChange={(value) => setForm({ ...form, unit: value })}
                                    placeholder="Pilih satuan..."
                                    searchPlaceholder="Cari satuan (dus, pcs, kg)..."
                                    emptyText="Satuan tidak ditemukan."
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label className="text-xs">
                                    Isi per {form.unit || 'satuan'}
                                </Label>
                                <Input
                                    type="number"
                                    min={1}
                                    value={form.unit_qty}
                                    onChange={(e) =>
                                        setForm({ ...form, unit_qty: e.target.value })
                                    }
                                    className="h-10 rounded-xl tabular-nums"
                                    placeholder="Contoh: 24"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">Keterangan Isi (Opsional)</Label>
                                <Input
                                    value={form.unit_note}
                                    onChange={(e) =>
                                        setForm({ ...form, unit_note: e.target.value })
                                    }
                                    className="h-10 rounded-xl"
                                    placeholder="Contoh: 24 sachet/dus"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label className="text-xs">Minimal Order (MOQ)</Label>
                                <Input
                                    type="number"
                                    min={1}
                                    value={form.min_order_qty}
                                    onChange={(e) =>
                                        setForm({ ...form, min_order_qty: e.target.value })
                                    }
                                    className="h-10 rounded-xl tabular-nums"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">Stok Tersedia</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    value={form.stock}
                                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                                    className="h-10 rounded-xl tabular-nums"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs">Keterangan (Opsional)</Label>
                            <Textarea
                                value={form.description}
                                onChange={(e) =>
                                    setForm({ ...form, description: e.target.value })
                                }
                                rows={2}
                                className="rounded-xl"
                            />
                        </div>

                        <div className="space-y-2.5 rounded-xl border bg-muted/15 p-3">
                            <div className="flex items-center justify-between gap-2">
                                <div>
                                    <Label className="text-xs font-semibold">Satuan Jual Tambahan</Label>
                                    <p className="text-[10px] text-muted-foreground">
                                        Misal: selain {form.unit || 'dus'}, jual juga per pack / karton / bal dengan isi & harga berbeda.
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    className="h-7 shrink-0 gap-1 rounded-lg px-2 text-[11px]"
                                    onClick={() =>
                                        setExtraUnits((prev) => [
                                            ...prev,
                                            { unit: '', unit_qty: '1', unit_note: '', price: '0' },
                                        ])
                                    }
                                >
                                    <Plus className="size-3" />
                                    Tambah
                                </Button>
                            </div>

                            {extraUnits.length > 0 && (
                                <div className="space-y-2">
                                    {extraUnits.map((eu, idx) => (
                                        <div key={idx} className="space-y-2 rounded-lg border bg-background p-2.5">
                                            <div className="grid grid-cols-12 items-end gap-2">
                                                <div className="col-span-5 space-y-1">
                                                    <Label className="text-[10px] text-muted-foreground">Satuan</Label>
                                                    <Combobox
                                                        options={unitOptions}
                                                        value={eu.unit}
                                                        onValueChange={(value) =>
                                                            setExtraUnits((prev) =>
                                                                prev.map((r, i) => (i === idx ? { ...r, unit: value } : r)),
                                                            )
                                                        }
                                                        placeholder="Pilih..."
                                                        searchPlaceholder="Cari satuan..."
                                                        emptyText="Tidak ditemukan"
                                                    />
                                                </div>
                                                <div className="col-span-3 space-y-1">
                                                    <Label className="text-[10px] text-muted-foreground">Isi</Label>
                                                    <Input
                                                        type="number"
                                                        min={1}
                                                        value={eu.unit_qty}
                                                        onChange={(e) =>
                                                            setExtraUnits((prev) =>
                                                                prev.map((r, i) =>
                                                                    i === idx ? { ...r, unit_qty: e.target.value } : r,
                                                                ),
                                                            )
                                                        }
                                                        className="h-9 rounded-lg text-xs tabular-nums"
                                                    />
                                                </div>
                                                <div className="col-span-3 space-y-1">
                                                    <Label className="text-[10px] text-muted-foreground">Harga</Label>
                                                    <CurrencyInput
                                                        value={eu.price}
                                                        onValueChange={(raw) =>
                                                            setExtraUnits((prev) =>
                                                                prev.map((r, i) =>
                                                                    i === idx ? { ...r, price: raw } : r,
                                                                ),
                                                            )
                                                        }
                                                        className="h-9 rounded-lg text-xs"
                                                    />
                                                </div>
                                                <div className="col-span-1 flex justify-end">
                                                    <Button
                                                        type="button"
                                                        size="icon"
                                                        variant="ghost"
                                                        className="size-8 text-destructive"
                                                        onClick={() =>
                                                            setExtraUnits((prev) => prev.filter((_, i) => i !== idx))
                                                        }
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </div>
                                            </div>
                                            <Input
                                                value={eu.unit_note}
                                                onChange={(e) =>
                                                    setExtraUnits((prev) =>
                                                        prev.map((r, i) =>
                                                            i === idx ? { ...r, unit_note: e.target.value } : r,
                                                        ),
                                                    )
                                                }
                                                placeholder="Keterangan isi (opsional, mis. Isi 6 botol/pack)"
                                                className="h-8 rounded-lg text-[11px]"
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex items-center justify-between rounded-xl border bg-muted/20 px-3.5 py-2.5">
                            <div>
                                <p className="text-xs font-semibold">Aktifkan Produk</p>
                                <p className="text-[11px] text-muted-foreground">
                                    Tampil untuk dipesan oleh toko langganan.
                                </p>
                            </div>
                            <Switch
                                checked={form.is_active}
                                onCheckedChange={(checked) =>
                                    setForm({ ...form, is_active: checked })
                                }
                            />
                        </div>

                        <DrawerFooter className="px-0">
                            <Button
                                type="submit"
                                className="h-11 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                {editing ? 'Simpan Perubahan' : 'Tambah ke Katalog'}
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
                        <AlertDialogTitle>Hapus produk grosir?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Produk &ldquo;{deleteTarget?.name}&rdquo; akan dihapus permanen dari katalog Anda.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={() => {
                                if (!deleteTarget) return;
                                router.delete(`/supplier/catalog/${deleteTarget.id}`, {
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
