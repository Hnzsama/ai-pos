import { Head, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    AlertTriangle,
    Camera,
    ImagePlus,
    LayoutGrid,
    Package,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    Table2,
    Trash2,
    Wrench,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Combobox } from '@/components/combobox';
import { CurrencyInput } from '@/components/currency-input';
import { DataTable } from '@/components/data-table';
import { ImageCropperDialog } from '@/components/image-cropper-dialog';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatNumber, formatRupiah } from '@/lib/format';

type ExtraUnitItem = {
    id?: number;
    unit: string;
    conversion_qty: number;
    selling_price: number;
    sku?: string | null;
};

type ExtraUnitFormRow = {
    id?: number;
    unit: string;
    conversion_qty: string;
    selling_price: string;
};

type ProductItem = {
    id: number;
    category_id: number | null;
    category_name: string | null;
    supplier_id: number | null;
    supplier_name: string | null;
    type: 'product' | 'service';
    name: string;
    sku: string | null;
    unit: string;
    cost_price: number;
    selling_price: number;
    margin_amount: number;
    margin_percent: number;
    stock: number;
    min_stock: number;
    is_low_stock: boolean;
    image_url: string | null;
    is_active: boolean;
    extra_units?: ExtraUnitItem[];
};

type UnitOption = {
    id: number;
    code: string;
    name: string;
    description: string | null;
};

type Props = {
    products: ProductItem[];
    categories: Array<{ id: number; name: string }>;
    suppliers: Array<{ id: number; name: string; supplier_type: string | null }>;
    units: UnitOption[];
};

export default function TenantProductsIndex({
    products,
    categories,
    suppliers,
    units,
}: Props) {
    const [search, setSearch] = useState('');
    const [typeTab, setTypeTab] = useState<'all' | 'product' | 'service'>('all');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [supplierFilter, setSupplierFilter] = useState('all');
    const [stockFilter, setStockFilter] = useState<'all' | 'safe' | 'low' | 'out'>('all');
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
    const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editing, setEditing] = useState<ProductItem | null>(null);
    const [newCategory, setNewCategory] = useState('');
    const [cropSrc, setCropSrc] = useState<string | null>(null);
    const [cropOpen, setCropOpen] = useState(false);
    const imageInputRef = useRef<HTMLInputElement>(null);

    const [form, setForm] = useState({
        type: 'product' as 'product' | 'service',
        name: '',
        sku: '',
        category_id: '',
        supplier_id: '',
        unit: 'pcs',
        cost_price: '',
        selling_price: '',
        stock: '0',
        min_stock: '5',
        is_active: true,
        image: null as File | null,
    });
    const [extraUnits, setExtraUnits] = useState<ExtraUnitFormRow[]>([]);
    const unitOptions = useMemo(
        () =>
            units.map((u) => ({
                value: u.code,
                label: u.name,
                description: u.description ?? undefined,
            })),
        [units],
    );

    const imagePreviewUrl = useMemo(() => {
        if (form.image) {
            return URL.createObjectURL(form.image);
        }
        return editing?.image_url ?? null;
    }, [form.image, editing?.image_url]);

    useEffect(() => {
        return () => {
            if (imagePreviewUrl && imagePreviewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(imagePreviewUrl);
            }
        };
    }, [imagePreviewUrl]);

    const hasActiveFilter =
        search.trim() !== '' ||
        typeTab !== 'all' ||
        categoryFilter !== 'all' ||
        supplierFilter !== 'all' ||
        stockFilter !== 'all' ||
        statusFilter !== 'all';

    const resetFilters = () => {
        setSearch('');
        setTypeTab('all');
        setCategoryFilter('all');
        setSupplierFilter('all');
        setStockFilter('all');
        setStatusFilter('all');
    };

    const filtered = products.filter((item) => {
        const matchType = typeTab === 'all' || item.type === typeTab;
        const matchCat = categoryFilter === 'all' || String(item.category_id) === categoryFilter;
        const matchSupplier = supplierFilter === 'all' || String(item.supplier_id) === supplierFilter;
        const matchStatus =
            statusFilter === 'all' ||
            (statusFilter === 'active' ? item.is_active : !item.is_active);
        const matchStock =
            stockFilter === 'all' ||
            (item.type === 'product' &&
                (stockFilter === 'out'
                    ? item.stock <= 0
                    : stockFilter === 'low'
                      ? item.stock > 0 && item.is_low_stock
                      : !item.is_low_stock));
        const q = search.trim().toLowerCase();
        const matchSearch =
            q === '' ||
            item.name.toLowerCase().includes(q) ||
            (item.sku ?? '').toLowerCase().includes(q) ||
            (item.category_name ?? '').toLowerCase().includes(q) ||
            (item.supplier_name ?? '').toLowerCase().includes(q);
        return matchType && matchCat && matchSupplier && matchStatus && matchStock && matchSearch;
    });

    const costNum = Number(form.cost_price || 0);
    const sellNum = Number(form.selling_price || 0);
    const marginNominal = sellNum - costNum;
    const marginPct = sellNum > 0 ? (marginNominal / sellNum) * 100 : 0;

    const openCreate = () => {
        setEditing(null);
        setForm({
            type: 'product',
            name: '',
            sku: '',
            category_id: '',
            supplier_id: '',
            unit: 'pcs',
            cost_price: '',
            selling_price: '',
            stock: '0',
            min_stock: '5',
            is_active: true,
            image: null,
        });
        setExtraUnits([]);
        setDrawerOpen(true);
    };

    const openEdit = (item: ProductItem) => {
        setEditing(item);
        setForm({
            type: item.type,
            name: item.name,
            sku: item.sku ?? '',
            category_id: item.category_id ? String(item.category_id) : '',
            supplier_id: item.supplier_id ? String(item.supplier_id) : '',
            unit: item.unit,
            cost_price: String(item.cost_price),
            selling_price: String(item.selling_price),
            stock: String(item.stock),
            min_stock: String(item.min_stock),
            is_active: item.is_active,
            image: null,
        });
        setExtraUnits(
            (item.extra_units ?? []).map((u) => ({
                id: u.id,
                unit: u.unit,
                conversion_qty: String(u.conversion_qty),
                selling_price: String(u.selling_price),
            })),
        );
        setDrawerOpen(true);
    };

    const submitProduct = (e: React.FormEvent) => {
        e.preventDefault();
        const fd = new FormData();
        fd.append('type', form.type);
        fd.append('name', form.name);
        if (form.sku) fd.append('sku', form.sku);
        if (form.category_id) fd.append('category_id', form.category_id);
        if (form.supplier_id) fd.append('supplier_id', form.supplier_id);
        fd.append('unit', form.unit);
        fd.append('cost_price', form.cost_price || '0');
        fd.append('selling_price', form.selling_price || '0');
        if (!editing) fd.append('stock', form.stock || '0');
        fd.append('min_stock', form.min_stock || '0');
        fd.append('is_active', form.is_active ? '1' : '0');
        fd.append(
            'extra_units',
            JSON.stringify(
                extraUnits
                    .filter((u) => u.unit.trim() !== '' && Number(u.conversion_qty) > 0)
                    .map((u) => ({
                        id: u.id ?? null,
                        unit: u.unit.trim(),
                        conversion_qty: Number(u.conversion_qty),
                        selling_price: Number(u.selling_price || 0),
                    })),
            ),
        );
        if (form.image) fd.append('image', form.image);

        if (editing) {
            fd.append('_method', 'PUT');
            router.post(`/tenant/products/${editing.id}`, fd, {
                onSuccess: () => setDrawerOpen(false),
            });
        } else {
            router.post('/tenant/products', fd, {
                onSuccess: () => setDrawerOpen(false),
            });
        }
    };

    const columns: ColumnDef<ProductItem>[] = [
        {
            accessorKey: 'name',
            header: 'Produk / Jasa',
            cell: ({ row }) => {
                const item = row.original;
                return (
                    <div className="flex min-w-[160px] items-center gap-2.5">
                        <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted/70">
                            {item.image_url ? (
                                <img
                                    src={item.image_url}
                                    alt={item.name}
                                    className="size-full object-cover"
                                />
                            ) : item.type === 'service' ? (
                                <Wrench className="size-3.5 text-primary" />
                            ) : (
                                <span className="text-[10px] font-bold text-muted-foreground">
                                    {item.name.slice(0, 2).toUpperCase()}
                                </span>
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{item.name}</p>
                            <p className="truncate text-[11px] text-muted-foreground">
                                {item.category_name ?? 'Tanpa Kategori'}
                                {item.sku ? ` · ${item.sku}` : ''}
                            </p>
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'type',
            header: 'Tipe',
            cell: ({ row }) => (
                <Badge variant={row.original.type === 'service' ? 'secondary' : 'outline'} className="text-[10px]">
                    {row.original.type === 'service' ? 'Jasa' : 'Barang'}
                </Badge>
            ),
        },
        {
            accessorKey: 'selling_price',
            header: 'Harga Jual',
            cell: ({ row }) => (
                <span className="whitespace-nowrap font-semibold text-primary">
                    {formatRupiah(row.original.selling_price)}
                    <span className="text-xs font-normal text-muted-foreground">/{row.original.unit}</span>
                </span>
            ),
        },
        {
            accessorKey: 'cost_price',
            header: 'HPP / Margin',
            cell: ({ row }) => (
                <div className="whitespace-nowrap text-xs">
                    <p>{formatRupiah(row.original.cost_price)}</p>
                    <p className="font-medium text-primary">
                        +{row.original.margin_percent}%
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'stock',
            header: 'Stok',
            cell: ({ row }) => {
                const item = row.original;
                if (item.type === 'service') {
                    return <span className="text-xs text-muted-foreground">-</span>;
                }
                return (
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <span className="text-sm font-medium">
                            {formatNumber(item.stock)} {item.unit}
                        </span>
                        {item.is_low_stock && (
                            <AlertTriangle className="size-3.5 text-amber-500" />
                        )}
                    </div>
                );
            },
        },
        {
            id: 'actions',
            header: 'Aksi',
            enableHiding: false,
            cell: ({ row }) => (
                <div className="flex gap-1">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-lg"
                        onClick={() => openEdit(row.original)}
                    >
                        <Pencil className="size-3.5" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 rounded-lg text-destructive"
                        onClick={() => router.delete(`/tenant/products/${row.original.id}`)}
                    >
                        <Trash2 className="size-3.5" />
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <>
            <Head title="Produk & Jasa" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={Package}
                    title="Produk & Jasa"
                    description="Kelola barang, jasa, HPP, dan margin."
                    action={
                        <Button onClick={openCreate} className="h-9 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90">
                            <Plus className="mr-1.5 size-4" />
                            Tambah
                        </Button>
                    }
                />

                <div className="space-y-2 rounded-xl border bg-card p-2.5">
                    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama, SKU, kategori, atau supplier..."
                                className="h-9 rounded-lg bg-background pl-9 text-xs sm:text-sm"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <Tabs
                                value={typeTab}
                                onValueChange={(v) => setTypeTab(v as 'all' | 'product' | 'service')}
                                className="flex-1 sm:flex-none"
                            >
                                <TabsList className="grid h-9 w-full grid-cols-3 rounded-lg sm:w-auto">
                                    <TabsTrigger value="all" className="rounded-md px-3 text-xs">Semua</TabsTrigger>
                                    <TabsTrigger value="product" className="rounded-md px-3 text-xs">Barang</TabsTrigger>
                                    <TabsTrigger value="service" className="rounded-md px-3 text-xs">Jasa</TabsTrigger>
                                </TabsList>
                            </Tabs>
                            <div className="flex shrink-0 rounded-lg border bg-background p-0.5">
                                <Button
                                    type="button"
                                    size="icon"
                                    variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                                    className="size-8 rounded-md"
                                    aria-label="Tampilan Grid"
                                    onClick={() => setViewMode('grid')}
                                >
                                    <LayoutGrid className="size-4" />
                                </Button>
                                <Button
                                    type="button"
                                    size="icon"
                                    variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                                    className="size-8 rounded-md"
                                    aria-label="Tampilan Tabel"
                                    onClick={() => setViewMode('table')}
                                >
                                    <Table2 className="size-4" />
                                </Button>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                            <SelectTrigger className="h-8 w-auto min-w-[130px] rounded-lg bg-background text-xs">
                                <SelectValue placeholder="Kategori" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Kategori</SelectItem>
                                {categories.map((c) => (
                                    <SelectItem key={c.id} value={String(c.id)}>
                                        {c.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select value={supplierFilter} onValueChange={setSupplierFilter}>
                            <SelectTrigger className="h-8 w-auto min-w-[130px] rounded-lg bg-background text-xs">
                                <SelectValue placeholder="Supplier" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Supplier</SelectItem>
                                {suppliers.map((s) => (
                                    <SelectItem key={s.id} value={String(s.id)}>
                                        {s.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={stockFilter}
                            onValueChange={(v) => setStockFilter(v as 'all' | 'safe' | 'low' | 'out')}
                        >
                            <SelectTrigger className="h-8 w-auto min-w-[120px] rounded-lg bg-background text-xs">
                                <SelectValue placeholder="Stok" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Stok</SelectItem>
                                <SelectItem value="safe">Stok Aman</SelectItem>
                                <SelectItem value="low">Menipis</SelectItem>
                                <SelectItem value="out">Habis</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select
                            value={statusFilter}
                            onValueChange={(v) => setStatusFilter(v as 'all' | 'active' | 'inactive')}
                        >
                            <SelectTrigger className="h-8 w-auto min-w-[115px] rounded-lg bg-background text-xs">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Status</SelectItem>
                                <SelectItem value="active">Aktif</SelectItem>
                                <SelectItem value="inactive">Nonaktif</SelectItem>
                            </SelectContent>
                        </Select>

                        {hasActiveFilter && (
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="h-8 gap-1 rounded-lg px-2 text-xs text-muted-foreground hover:text-foreground"
                                onClick={resetFilters}
                            >
                                <RotateCcw className="size-3.5" />
                                Reset
                            </Button>
                        )}

                        <span className="ml-auto text-[11px] text-muted-foreground">
                            {filtered.length} dari {products.length} item
                        </span>
                    </div>
                </div>

                {filtered.length === 0 ? (
                    <TenantEmptyState
                        icon={Package}
                        title={hasActiveFilter ? 'Tidak ada item cocok dengan filter' : 'Belum ada produk atau jasa'}
                        description={
                            hasActiveFilter
                                ? 'Coba ubah filter kategori, supplier, status stok, atau kata kunci pencarian.'
                                : 'Tambahkan item pertama Anda untuk mulai mencatat stok dan berjualan.'
                        }
                        action={
                            hasActiveFilter ? (
                                <Button variant="outline" onClick={resetFilters} className="h-9 rounded-lg">
                                    Reset Filter
                                </Button>
                            ) : (
                                <Button onClick={openCreate} className="h-9 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90">
                                    <Plus className="mr-1.5 size-4" />
                                    Tambah Item
                                </Button>
                            )
                        }
                    />
                ) : viewMode === 'table' ? (
                    <Card className="gap-0 overflow-hidden py-0 shadow-none">
                        <CardContent className="p-3 sm:p-4">
                            <DataTable
                                columns={columns}
                                data={filtered}
                                searchPlaceholder="Cari cepat di tabel..."
                                emptyMessage="Tidak ada item yang cocok."
                                pageSize={10}
                            />
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                        {filtered.map((item) => {
                            const isOut = item.type === 'product' && item.stock <= 0;
                            return (
                                <Card
                                    key={item.id}
                                    className="group gap-0 overflow-hidden py-0 shadow-none transition-colors hover:border-primary/50"
                                >
                                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted/60">
                                        {item.image_url ? (
                                            <img
                                                src={item.image_url}
                                                alt={item.name}
                                                className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="flex size-full items-center justify-center">
                                                {item.type === 'service' ? (
                                                    <Wrench className="size-7 text-primary/70" />
                                                ) : (
                                                    <Package className="size-7 text-muted-foreground/60" />
                                                )}
                                            </div>
                                        )}
                                        <div className="absolute top-2 right-2 flex gap-1">
                                            {isOut ? (
                                                <Badge variant="destructive" className="h-5 rounded-md px-1.5 text-[10px]">
                                                    Habis
                                                </Badge>
                                            ) : item.is_low_stock ? (
                                                <Badge className="h-5 rounded-md bg-amber-500 px-1.5 text-[10px] text-white hover:bg-amber-500">
                                                    Menipis
                                                </Badge>
                                            ) : null}
                                            {!item.is_active && (
                                                <Badge variant="secondary" className="h-5 rounded-md px-1.5 text-[10px]">
                                                    Nonaktif
                                                </Badge>
                                            )}
                                        </div>
                                    </div>

                                    <CardContent className="flex h-full flex-col gap-2 p-3">
                                        <div className="flex-1 space-y-0.5">
                                            <p className="line-clamp-1 text-xs font-semibold sm:text-sm">
                                                {item.name}
                                            </p>
                                            <p className="truncate text-[11px] text-muted-foreground">
                                                {item.category_name ?? 'Umum'} · {item.type === 'service' ? 'Jasa' : 'Barang'}
                                            </p>
                                            <div className="flex items-baseline justify-between gap-1 pt-1">
                                                <p className="text-sm font-bold text-primary tabular-nums">
                                                    {formatRupiah(item.selling_price)}
                                                    <span className="text-[10px] font-normal text-muted-foreground">
                                                        /{item.unit}
                                                    </span>
                                                </p>
                                                <span className="shrink-0 text-[10px] font-semibold text-primary">
                                                    +{item.margin_percent}%
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-1 border-t pt-2">
                                            <span className="truncate text-[11px] text-muted-foreground">
                                                {item.type === 'service'
                                                    ? 'Tanpa stok'
                                                    : `Stok ${formatNumber(item.stock)} ${item.unit}`}
                                                {item.is_low_stock && (
                                                    <AlertTriangle className="ml-1 inline size-3 text-amber-500" />
                                                )}
                                            </span>
                                            <div className="flex shrink-0 gap-0.5">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Edit ${item.name}`}
                                                    className="size-7 rounded-md"
                                                    onClick={() => openEdit(item)}
                                                >
                                                    <Pencil className="size-3.5" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Hapus ${item.name}`}
                                                    className="size-7 rounded-md text-destructive"
                                                    onClick={() => router.delete(`/tenant/products/${item.id}`)}
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                )}
            </div>

            <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
                <DrawerContent className="max-h-[92vh]">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>
                            {editing ? 'Edit Produk / Jasa' : 'Tambah Produk / Jasa'}
                        </DrawerTitle>
                        <DrawerDescription>
                            Margin otomatis dihitung dari selisih harga jual dan HPP.
                        </DrawerDescription>
                    </DrawerHeader>
                    <form onSubmit={submitProduct} className="space-y-3.5 overflow-y-auto px-4 pb-4">
                        {/* Foto Produk Preview & Picker */}
                        <div className="flex items-center gap-3 rounded-xl border bg-muted/25 p-3">
                            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-background">
                                {imagePreviewUrl ? (
                                    <img
                                        src={imagePreviewUrl}
                                        alt="Preview produk"
                                        className="size-full object-cover"
                                    />
                                ) : (
                                    <Camera className="size-6 text-muted-foreground" />
                                )}
                            </div>
                            <div className="min-w-0 flex-1 space-y-1.5">
                                <div>
                                    <p className="text-xs font-semibold">
                                        Foto Produk (Referensi AI)
                                    </p>
                                    <p className="text-[11px] text-muted-foreground">
                                        {imagePreviewUrl
                                            ? 'Digunakan untuk katalog & pengenalan AI.'
                                            : 'Belum ada foto. Upload agar AI lebih akurat.'}
                                    </p>
                                </div>
                                <input
                                    ref={imageInputRef}
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0] ?? null;
                                        if (file) {
                                            if (cropSrc && cropSrc.startsWith('blob:')) {
                                                URL.revokeObjectURL(cropSrc);
                                            }
                                            setCropSrc(URL.createObjectURL(file));
                                            setCropOpen(true);
                                        }
                                        e.target.value = '';
                                    }}
                                />
                                <div className="flex flex-wrap gap-1.5">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="h-8 rounded-lg px-2.5 text-xs"
                                        onClick={() => imageInputRef.current?.click()}
                                    >
                                        <ImagePlus className="mr-1.5 size-3.5" />
                                        {imagePreviewUrl ? 'Ganti Foto' : 'Pilih Foto'}
                                    </Button>
                                    {form.image && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            className="h-8 rounded-lg px-2 text-xs text-destructive hover:text-destructive"
                                            onClick={() => setForm({ ...form, image: null })}
                                        >
                                            Batal
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label className="text-xs">Tipe Item</Label>
                                <Select
                                    value={form.type}
                                    onValueChange={(v) =>
                                        setForm({ ...form, type: v as 'product' | 'service' })
                                    }
                                >
                                    <SelectTrigger className="h-10 w-full rounded-xl">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="product">Barang (Berstok)</SelectItem>
                                        <SelectItem value="service">Jasa (Tanpa Stok)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">Satuan</Label>
                                <Combobox
                                    options={(() => {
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
                                    })()}
                                    value={form.unit}
                                    onValueChange={(value) => setForm({ ...form, unit: value })}
                                    placeholder="Pilih satuan..."
                                    searchPlaceholder="Cari satuan (pcs, kg, botol)..."
                                    emptyText="Satuan tidak ditemukan."
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs">Nama Produk / Jasa</Label>
                            <Input
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                className="h-10 rounded-xl"
                                required
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label className="text-xs">SKU / Barcode</Label>
                                <Input
                                    value={form.sku}
                                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                                    className="h-10 rounded-xl"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">Kategori</Label>
                                <Select
                                    value={form.category_id || 'none'}
                                    onValueChange={(v) =>
                                        setForm({ ...form, category_id: v === 'none' ? '' : v })
                                    }
                                >
                                    <SelectTrigger className="h-10 w-full rounded-xl">
                                        <SelectValue placeholder="Pilih" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="none">Tanpa Kategori</SelectItem>
                                        {categories.map((c) => (
                                            <SelectItem key={c.id} value={String(c.id)}>
                                                {c.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <Input
                                placeholder="Tambah kategori baru..."
                                value={newCategory}
                                onChange={(e) => setNewCategory(e.target.value)}
                                className="h-9 flex-1 rounded-xl text-xs"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                className="h-9 shrink-0 rounded-xl text-xs"
                                onClick={() => {
                                    if (!newCategory.trim()) return;
                                    router.post(
                                        '/tenant/categories',
                                        { name: newCategory.trim() },
                                        { onSuccess: () => setNewCategory('') },
                                    );
                                }}
                            >
                                + Kategori
                            </Button>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label className="text-xs">HPP / Harga Modal</Label>
                                <CurrencyInput
                                    value={form.cost_price}
                                    onValueChange={(raw) =>
                                        setForm({ ...form, cost_price: raw })
                                    }
                                    className="h-10 rounded-xl"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">Harga Jual</Label>
                                <CurrencyInput
                                    value={form.selling_price}
                                    onValueChange={(raw) =>
                                        setForm({ ...form, selling_price: raw })
                                    }
                                    className="h-10 rounded-xl"
                                    required
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between rounded-xl bg-primary/10 px-3.5 py-2.5 text-xs">
                            <span>Estimasi Margin Otomatis</span>
                            <span className="font-bold text-primary">
                                {formatRupiah(marginNominal)} ({marginPct.toFixed(1)}%)
                            </span>
                        </div>

                        {form.type === 'product' && (
                            <div className={`grid gap-3 ${editing ? 'grid-cols-1' : 'grid-cols-2'}`}>
                                {!editing && (
                                    <div className="space-y-1.5">
                                        <Label className="text-xs">Stok Awal</Label>
                                        <Input
                                            type="number"
                                            value={form.stock}
                                            onChange={(e) =>
                                                setForm({ ...form, stock: e.target.value })
                                            }
                                            className="h-10 rounded-xl"
                                        />
                                    </div>
                                )}
                                <div className="space-y-1.5">
                                    <Label className="text-xs">Batas Kritikal (Min Stok)</Label>
                                    <Input
                                        type="number"
                                        value={form.min_stock}
                                        onChange={(e) =>
                                            setForm({ ...form, min_stock: e.target.value })
                                        }
                                        className="h-10 rounded-xl"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label className="text-xs">Supplier Default</Label>
                            <Select
                                value={form.supplier_id || 'none'}
                                onValueChange={(v) =>
                                    setForm({ ...form, supplier_id: v === 'none' ? '' : v })
                                }
                            >
                                <SelectTrigger className="h-10 w-full rounded-xl">
                                    <SelectValue placeholder="Pilih supplier" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">Tidak ada</SelectItem>
                                    {suppliers.map((s) => (
                                        <SelectItem key={s.id} value={String(s.id)}>
                                            {s.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {form.type === 'product' && (
                            <div className="space-y-2.5 rounded-xl border bg-muted/15 p-3">
                                <div className="flex items-center justify-between gap-2">
                                    <div>
                                        <Label className="text-xs font-semibold">Satuan Jual Tambahan</Label>
                                        <p className="text-[10px] text-muted-foreground">
                                            Misal: 1 renceng = 10 {form.unit || 'pcs'}, 1 dus = 120 {form.unit || 'pcs'}.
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
                                                { unit: '', conversion_qty: '10', selling_price: '0' },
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
                                            <div key={idx} className="grid grid-cols-12 items-end gap-2 rounded-lg border bg-background p-2">
                                                <div className="col-span-4 space-y-1">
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
                                                    <Label className="text-[10px] text-muted-foreground">
                                                        Isi ({form.unit || 'pcs'})
                                                    </Label>
                                                    <Input
                                                        type="number"
                                                        min={0.01}
                                                        step="any"
                                                        value={eu.conversion_qty}
                                                        onChange={(e) =>
                                                            setExtraUnits((prev) =>
                                                                prev.map((r, i) =>
                                                                    i === idx ? { ...r, conversion_qty: e.target.value } : r,
                                                                ),
                                                            )
                                                        }
                                                        className="h-9 rounded-lg text-xs tabular-nums"
                                                    />
                                                </div>
                                                <div className="col-span-4 space-y-1">
                                                    <Label className="text-[10px] text-muted-foreground">Harga Jual</Label>
                                                    <CurrencyInput
                                                        value={eu.selling_price}
                                                        onValueChange={(raw) =>
                                                            setExtraUnits((prev) =>
                                                                prev.map((r, i) =>
                                                                    i === idx ? { ...r, selling_price: raw } : r,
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
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="flex items-center justify-between rounded-xl border bg-muted/20 px-3.5 py-2.5">
                            <div>
                                <Label className="text-xs font-medium">Status Aktif</Label>
                                <p className="text-[11px] text-muted-foreground">
                                    Tampilkan di Kasir POS & AI Scan
                                </p>
                            </div>
                            <Switch
                                checked={form.is_active}
                                onCheckedChange={(v) => setForm({ ...form, is_active: v })}
                            />
                        </div>

                        <DrawerFooter className="px-0 pt-2">
                            <Button type="submit" className="h-11 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90">
                                {editing ? 'Simpan Perubahan' : 'Simpan Item Baru'}
                            </Button>
                        </DrawerFooter>
                    </form>
                </DrawerContent>
            </Drawer>

            <ImageCropperDialog
                open={cropOpen}
                imageSrc={cropSrc}
                aspectRatio={16 / 10}
                outputWidth={640}
                outputHeight={400}
                fileName={`product-${Date.now()}.jpg`}
                onClose={() => {
                    setCropOpen(false);
                    if (cropSrc && cropSrc.startsWith('blob:')) {
                        URL.revokeObjectURL(cropSrc);
                    }
                    setCropSrc(null);
                }}
                onCropped={(croppedFile) => {
                    setForm((prev) => ({ ...prev, image: croppedFile }));
                    setCropOpen(false);
                    if (cropSrc && cropSrc.startsWith('blob:')) {
                        URL.revokeObjectURL(cropSrc);
                    }
                    setCropSrc(null);
                }}
            />
        </>
    );
}
