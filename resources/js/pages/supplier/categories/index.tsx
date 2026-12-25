import { Head, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Ruler, Tag, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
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
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from '@/components/ui/drawer';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type CategoryRow = {
    id: number;
    slug: string;
    name: string;
    description: string | null;
    is_active: boolean;
    sort_order: number;
};

type UnitRow = {
    id: number;
    code: string;
    name: string;
    description: string | null;
    is_active: boolean;
    sort_order: number;
};

type Props = {
    categories: CategoryRow[];
    units: UnitRow[];
};

export default function SupplierCategoriesIndex({ categories, units }: Props) {
    const [tab, setTab] = useState<'categories' | 'units'>('categories');

    // Category drawer state
    const [catOpen, setCatOpen] = useState(false);
    const [editingCat, setEditingCat] = useState<CategoryRow | null>(null);
    const [catForm, setCatForm] = useState({ name: '', description: '', is_active: true });
    const [deleteCat, setDeleteCat] = useState<CategoryRow | null>(null);

    // Unit drawer state
    const [unitOpen, setUnitOpen] = useState(false);
    const [editingUnit, setEditingUnit] = useState<UnitRow | null>(null);
    const [unitForm, setUnitForm] = useState({ code: '', name: '', description: '', is_active: true });
    const [deleteUnit, setDeleteUnit] = useState<UnitRow | null>(null);

    const openCreateCat = () => {
        setEditingCat(null);
        setCatForm({ name: '', description: '', is_active: true });
        setCatOpen(true);
    };

    const openEditCat = (cat: CategoryRow) => {
        setEditingCat(cat);
        setCatForm({
            name: cat.name,
            description: cat.description ?? '',
            is_active: cat.is_active,
        });
        setCatOpen(true);
    };

    const submitCat = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingCat) {
            router.put(`/supplier/categories/${editingCat.id}`, catForm, {
                onSuccess: () => setCatOpen(false),
            });
            return;
        }
        router.post('/supplier/categories', catForm, {
            onSuccess: () => setCatOpen(false),
        });
    };

    const openCreateUnit = () => {
        setEditingUnit(null);
        setUnitForm({ code: '', name: '', description: '', is_active: true });
        setUnitOpen(true);
    };

    const openEditUnit = (unit: UnitRow) => {
        setEditingUnit(unit);
        setUnitForm({
            code: unit.code,
            name: unit.name,
            description: unit.description ?? '',
            is_active: unit.is_active,
        });
        setUnitOpen(true);
    };

    const submitUnit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingUnit) {
            router.put(`/supplier/units/${editingUnit.id}`, unitForm, {
                onSuccess: () => setUnitOpen(false),
            });
            return;
        }
        router.post('/supplier/units', unitForm, {
            onSuccess: () => setUnitOpen(false),
        });
    };

    const categoryColumns = useMemo<ColumnDef<CategoryRow>[]>(
        () => [
            {
                accessorKey: 'name',
                header: 'Nama Kategori',
                cell: ({ row }) => (
                    <div>
                        <p className="text-xs font-semibold">{row.original.name}</p>
                        {row.original.description && (
                            <p className="text-[11px] text-muted-foreground">
                                {row.original.description}
                            </p>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: 'slug',
                header: 'Slug',
                cell: ({ row }) => (
                    <span className="font-mono text-[11px] text-muted-foreground">
                        {row.original.slug}
                    </span>
                ),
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
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 rounded-md"
                            aria-label={`Edit ${row.original.name}`}
                            onClick={() => openEditCat(row.original)}
                        >
                            <Pencil className="size-3.5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive"
                            aria-label={`Hapus ${row.original.name}`}
                            onClick={() => setDeleteCat(row.original)}
                        >
                            <Trash2 className="size-3.5" />
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    const unitColumns = useMemo<ColumnDef<UnitRow>[]>(
        () => [
            {
                accessorKey: 'code',
                header: 'Kode',
                cell: ({ row }) => (
                    <Badge variant="outline" className="h-5 rounded-md font-mono text-[10px]">
                        {row.original.code}
                    </Badge>
                ),
            },
            {
                accessorKey: 'name',
                header: 'Nama Satuan',
                cell: ({ row }) => (
                    <div>
                        <p className="text-xs font-semibold">{row.original.name}</p>
                        {row.original.description && (
                            <p className="text-[11px] text-muted-foreground">
                                {row.original.description}
                            </p>
                        )}
                    </div>
                ),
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
                cell: ({ row }) => (
                    <div className="flex items-center justify-end gap-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 rounded-md"
                            aria-label={`Edit ${row.original.name}`}
                            onClick={() => openEditUnit(row.original)}
                        >
                            <Pencil className="size-3.5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="size-7 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive"
                            aria-label={`Hapus ${row.original.name}`}
                            onClick={() => setDeleteUnit(row.original)}
                        >
                            <Trash2 className="size-3.5" />
                        </Button>
                    </div>
                ),
            },
        ],
        [],
    );

    return (
        <>
            <Head title="Kategori & Satuan" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={Tag}
                    title="Kategori & Satuan"
                    description="Kelola daftar kategori produk grosir dan satuan yang dipakai pada katalog & barang masuk."
                    action={
                        <Button
                            onClick={tab === 'categories' ? openCreateCat : openCreateUnit}
                            className="h-9 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            <Plus className="mr-1.5 size-4" />
                            {tab === 'categories' ? 'Tambah Kategori' : 'Tambah Satuan'}
                        </Button>
                    }
                />

                <div className="grid grid-cols-2 divide-x overflow-hidden rounded-xl border bg-card sm:grid-cols-4">
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total Kategori</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {categories.length}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Kategori Aktif</p>
                        <p className="mt-0.5 text-sm font-bold text-primary tabular-nums sm:text-base">
                            {categories.filter((c) => c.is_active).length}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total Satuan</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {units.length}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Satuan Aktif</p>
                        <p className="mt-0.5 text-sm font-bold text-primary tabular-nums sm:text-base">
                            {units.filter((u) => u.is_active).length}
                        </p>
                    </div>
                </div>

                <Tabs
                    value={tab}
                    onValueChange={(v) => setTab(v as 'categories' | 'units')}
                    className="space-y-3"
                >
                    <TabsList className="grid h-9 w-full grid-cols-2 rounded-xl sm:inline-grid sm:w-auto">
                        <TabsTrigger value="categories" className="gap-1.5 rounded-lg px-4 text-xs">
                            <Tag className="size-3.5" />
                            Kategori ({categories.length})
                        </TabsTrigger>
                        <TabsTrigger value="units" className="gap-1.5 rounded-lg px-4 text-xs">
                            <Ruler className="size-3.5" />
                            Satuan ({units.length})
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="categories" className="mt-0">
                        <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                            <DataTable
                                columns={categoryColumns}
                                data={categories}
                                searchPlaceholder="Cari kategori..."
                                emptyMessage="Belum ada kategori."
                                pageSize={10}
                            />
                        </div>
                        <div className="md:hidden">
                            {categories.length === 0 ? (
                                <TenantEmptyState
                                    icon={Tag}
                                    title="Belum ada kategori"
                                    description="Tambahkan kategori produk untuk mempermudah pengelompokan katalog."
                                />
                            ) : (
                                <div className="divide-y overflow-hidden rounded-xl border bg-card">
                                    {categories.map((cat) => (
                                        <div key={cat.id} className="flex items-center justify-between gap-2 p-3.5">
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold">{cat.name}</p>
                                                {cat.description && (
                                                    <p className="truncate text-[11px] text-muted-foreground">
                                                        {cat.description}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex shrink-0 items-center gap-0.5">
                                                <Button variant="ghost" size="icon" className="size-8" onClick={() => openEditCat(cat)}>
                                                    <Pencil className="size-3.5" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="size-8 text-destructive" onClick={() => setDeleteCat(cat)}>
                                                    <Trash2 className="size-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </TabsContent>

                    <TabsContent value="units" className="mt-0">
                        <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                            <DataTable
                                columns={unitColumns}
                                data={units}
                                searchPlaceholder="Cari kode atau nama satuan..."
                                emptyMessage="Belum ada satuan."
                                pageSize={10}
                            />
                        </div>
                        <div className="md:hidden">
                            {units.length === 0 ? (
                                <TenantEmptyState
                                    icon={Ruler}
                                    title="Belum ada satuan"
                                    description="Tambahkan satuan barang (pcs, dus, sak, kg, dll)."
                                />
                            ) : (
                                <div className="divide-y overflow-hidden rounded-xl border bg-card">
                                    {units.map((u) => (
                                        <div key={u.id} className="flex items-center justify-between gap-2 p-3.5">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <Badge variant="outline" className="h-4.5 rounded px-1.5 font-mono text-[10px]">
                                                        {u.code}
                                                    </Badge>
                                                    <p className="truncate text-sm font-semibold">{u.name}</p>
                                                </div>
                                                {u.description && (
                                                    <p className="truncate text-[11px] text-muted-foreground">
                                                        {u.description}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex shrink-0 items-center gap-0.5">
                                                <Button variant="ghost" size="icon" className="size-8" onClick={() => openEditUnit(u)}>
                                                    <Pencil className="size-3.5" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="size-8 text-destructive" onClick={() => setDeleteUnit(u)}>
                                                    <Trash2 className="size-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
            </div>

            {/* Category Drawer */}
            <Drawer open={catOpen} onOpenChange={setCatOpen}>
                <DrawerContent className="md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-md md:rounded-2xl md:border">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>{editingCat ? 'Edit Kategori' : 'Tambah Kategori'}</DrawerTitle>
                    </DrawerHeader>
                    <form onSubmit={submitCat} className="space-y-3 px-4 pb-4">
                        <div className="space-y-1.5">
                            <Label className="text-xs">Nama Kategori</Label>
                            <Input
                                value={catForm.name}
                                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                                placeholder="Mis. Sembako, Minuman"
                                className="h-10 rounded-xl"
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs">Deskripsi (Opsional)</Label>
                            <Input
                                value={catForm.description}
                                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                                placeholder="Keterangan singkat kategori"
                                className="h-10 rounded-xl"
                            />
                        </div>
                        <div className="flex items-center justify-between rounded-xl border bg-muted/20 px-3 py-2">
                            <span className="text-xs font-semibold">Aktifkan Kategori</span>
                            <Switch
                                checked={catForm.is_active}
                                onCheckedChange={(checked) => setCatForm({ ...catForm, is_active: checked })}
                            />
                        </div>
                        <DrawerFooter className="px-0">
                            <Button type="submit" className="h-10 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90">
                                {editingCat ? 'Simpan Perubahan' : 'Tambah Kategori'}
                            </Button>
                        </DrawerFooter>
                    </form>
                </DrawerContent>
            </Drawer>

            {/* Unit Drawer */}
            <Drawer open={unitOpen} onOpenChange={setUnitOpen}>
                <DrawerContent className="md:mx-auto md:mb-4 md:w-[calc(100%-2rem)] md:max-w-md md:rounded-2xl md:border">
                    <DrawerHeader className="text-left">
                        <DrawerTitle>{editingUnit ? 'Edit Satuan' : 'Tambah Satuan'}</DrawerTitle>
                    </DrawerHeader>
                    <form onSubmit={submitUnit} className="space-y-3 px-4 pb-4">
                        <div className="grid grid-cols-3 gap-2">
                            <div className="space-y-1.5">
                                <Label className="text-xs">Kode</Label>
                                <Input
                                    value={unitForm.code}
                                    onChange={(e) => setUnitForm({ ...unitForm, code: e.target.value.toLowerCase() })}
                                    placeholder="dus"
                                    className="h-10 rounded-xl font-mono"
                                    required
                                />
                            </div>
                            <div className="col-span-2 space-y-1.5">
                                <Label className="text-xs">Nama Satuan</Label>
                                <Input
                                    value={unitForm.name}
                                    onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })}
                                    placeholder="Dus / Kardus"
                                    className="h-10 rounded-xl"
                                    required
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs">Deskripsi (Opsional)</Label>
                            <Input
                                value={unitForm.description}
                                onChange={(e) => setUnitForm({ ...unitForm, description: e.target.value })}
                                placeholder="Keterangan singkat satuan"
                                className="h-10 rounded-xl"
                            />
                        </div>
                        <div className="flex items-center justify-between rounded-xl border bg-muted/20 px-3 py-2">
                            <span className="text-xs font-semibold">Aktifkan Satuan</span>
                            <Switch
                                checked={unitForm.is_active}
                                onCheckedChange={(checked) => setUnitForm({ ...unitForm, is_active: checked })}
                            />
                        </div>
                        <DrawerFooter className="px-0">
                            <Button type="submit" className="h-10 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90">
                                {editingUnit ? 'Simpan Perubahan' : 'Tambah Satuan'}
                            </Button>
                        </DrawerFooter>
                    </form>
                </DrawerContent>
            </Drawer>

            <AlertDialog open={deleteCat !== null} onOpenChange={(next) => !next && setDeleteCat(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus kategori?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Kategori &ldquo;{deleteCat?.name}&rdquo; akan dihapus dari daftar pilihan.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={() => {
                                if (!deleteCat) return;
                                router.delete(`/supplier/categories/${deleteCat.id}`, {
                                    onSuccess: () => setDeleteCat(null),
                                });
                            }}
                        >
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <AlertDialog open={deleteUnit !== null} onOpenChange={(next) => !next && setDeleteUnit(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus satuan?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Satuan &ldquo;{deleteUnit?.name}&rdquo; ({deleteUnit?.code}) akan dihapus dari daftar pilihan.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={() => {
                                if (!deleteUnit) return;
                                router.delete(`/supplier/units/${deleteUnit.id}`, {
                                    onSuccess: () => setDeleteUnit(null),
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
