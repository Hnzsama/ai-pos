import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    ChevronRight,
    Lock,
    Pencil,
    Plus,
    Receipt,
    Ruler,
    Tag,
    Trash2,
} from 'lucide-react';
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
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type CategoryItem = {
    id: number;
    name: string;
    items_count: number;
    is_system?: boolean;
};

type UnitItem = {
    id: number;
    code: string;
    name: string;
    description: string | null;
    is_active: boolean;
    items_count: number;
};

type Props = {
    productCategories: CategoryItem[];
    expenseCategories: CategoryItem[];
    units: UnitItem[];
};

export default function TenantCategoriesIndex({
    productCategories,
    expenseCategories,
    units,
}: Props) {
    const [tab, setTab] = useState<'product' | 'expense' | 'unit'>('product');
    const [newName, setNewName] = useState('');
    const [editing, setEditing] = useState<{ type: 'product' | 'expense'; item: CategoryItem } | null>(null);
    const [editName, setEditName] = useState('');
    const [deleteTarget, setDeleteTarget] = useState<{ type: 'product' | 'expense' | 'unit'; id: number; name: string; items_count: number } | null>(null);
    const [editingUnit, setEditingUnit] = useState<UnitItem | null>(null);
    const [editUnitForm, setEditUnitForm] = useState({ name: '', description: '' });

    const activeItems = tab === 'product' ? productCategories : tab === 'expense' ? expenseCategories : units;
    const totalLinked = activeItems.reduce((sum, i) => sum + i.items_count, 0);
    const unusedCount = activeItems.filter((i) => i.items_count === 0).length;

    const handleAdd = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName.trim()) return;
        const url =
            tab === 'product'
                ? '/tenant/categories'
                : tab === 'expense'
                  ? '/tenant/expense-categories'
                  : '/tenant/units';
        router.post(
            url,
            { name: newName.trim() },
            { onSuccess: () => setNewName('') },
        );
    };

    const handleUpdate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editing || !editName.trim()) return;
        const url =
            editing.type === 'product'
                ? `/tenant/categories/${editing.item.id}`
                : `/tenant/expense-categories/${editing.item.id}`;
        router.put(
            url,
            { name: editName.trim() },
            { onSuccess: () => setEditing(null) },
        );
    };

    const handleUpdateUnit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUnit || !editUnitForm.name.trim()) return;
        router.put(
            `/tenant/units/${editingUnit.id}`,
            {
                name: editUnitForm.name.trim(),
                description: editUnitForm.description.trim() || null,
            },
            { onSuccess: () => setEditingUnit(null) },
        );
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        const url =
            deleteTarget.type === 'product'
                ? `/tenant/categories/${deleteTarget.id}`
                : deleteTarget.type === 'expense'
                  ? `/tenant/expense-categories/${deleteTarget.id}`
                  : `/tenant/units/${deleteTarget.id}`;
        router.delete(url, {
            onSuccess: () => setDeleteTarget(null),
        });
    };

    const buildColumns = useMemo(
        () =>
            (type: 'product' | 'expense'): ColumnDef<CategoryItem>[] => {
                const Icon = type === 'product' ? Tag : Receipt;
                const unitLabel = type === 'product' ? 'produk' : 'pengeluaran';
                return [
                    {
                        accessorKey: 'name',
                        header: 'Nama Kategori',
                        cell: ({ row }) => (
                            <div className="flex items-center gap-2.5">
                                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <Icon className="size-3.5" />
                                </div>
                                <span className="text-xs font-semibold sm:text-sm">
                                    {row.original.name}
                                </span>
                                {row.original.is_system && (
                                    <Badge variant="outline" className="h-4.5 gap-1 rounded-full border-primary/30 bg-primary/10 px-1.5 text-[9px] font-semibold text-primary">
                                        <Lock className="size-2.5" />
                                        Sistem
                                    </Badge>
                                )}
                            </div>
                        ),
                    },
                    {
                        accessorKey: 'items_count',
                        header: type === 'product' ? 'Jumlah Produk' : 'Jumlah Catatan',
                        cell: ({ row }) => {
                            const item = row.original;
                            const viewHref =
                                type === 'product'
                                    ? `/tenant/products?category_id=${item.id}`
                                    : `/tenant/expenses?expense_category_id=${item.id}`;
                            return (
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-medium tabular-nums">
                                        {item.items_count} {unitLabel}
                                    </span>
                                    {item.items_count > 0 && (
                                        <Link
                                            href={viewHref}
                                            className="inline-flex items-center text-[11px] font-medium text-primary hover:underline"
                                        >
                                            Lihat
                                            <ChevronRight className="size-3" />
                                        </Link>
                                    )}
                                </div>
                            );
                        },
                    },
                    {
                        id: 'status',
                        header: 'Status',
                        accessorFn: (item) => (item.items_count > 0 ? 'Digunakan' : 'Kosong'),
                        cell: ({ row }) => {
                            const used = row.original.items_count > 0;
                            return (
                                <Badge
                                    variant="secondary"
                                    className={
                                        used
                                            ? 'h-5 rounded-md bg-primary/15 px-2 text-[10px] text-primary '
                                            : 'h-5 rounded-md px-2 text-[10px] text-muted-foreground'
                                    }
                                >
                                    {used ? 'Digunakan' : 'Belum Dipakai'}
                                </Badge>
                            );
                        },
                    },
                    {
                        id: 'actions',
                        header: 'Aksi',
                        enableHiding: false,
                        cell: ({ row }) => {
                            const item = row.original;
                            if (item.is_system) {
                                return (
                                    <div className="flex items-center justify-end">
                                        <Badge variant="outline" className="h-6 gap-1 rounded-md px-2 text-[10px] text-muted-foreground">
                                            <Lock className="size-3" />
                                            Terkunci
                                        </Badge>
                                    </div>
                                );
                            }
                            return (
                                <div className="flex items-center justify-end gap-1">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Edit ${item.name}`}
                                        className="size-7 rounded-md"
                                        onClick={() => {
                                            setEditing({ type, item });
                                            setEditName(item.name);
                                        }}
                                    >
                                        <Pencil className="size-3.5" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        aria-label={`Hapus ${item.name}`}
                                        className="size-7 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() =>
                                            setDeleteTarget({
                                                type,
                                                id: item.id,
                                                name: item.name,
                                                items_count: item.items_count,
                                            })
                                        }
                                    >
                                        <Trash2 className="size-3.5" />
                                    </Button>
                                </div>
                            );
                        },
                    },
                ];
            },
        [],
    );

    const unitColumns = useMemo<ColumnDef<UnitItem>[]>(
        () => [
            {
                accessorKey: 'name',
                header: 'Nama Satuan',
                cell: ({ row }) => (
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Ruler className="size-3.5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold sm:text-sm">{row.original.name}</p>
                            {row.original.description && (
                                <p className="truncate text-[11px] text-muted-foreground">
                                    {row.original.description}
                                </p>
                            )}
                        </div>
                    </div>
                ),
            },
            {
                accessorKey: 'code',
                header: 'Kode',
                cell: ({ row }) => (
                    <Badge variant="outline" className="font-mono text-[10px]">
                        {row.original.code}
                    </Badge>
                ),
            },
            {
                accessorKey: 'items_count',
                header: 'Dipakai Produk',
                cell: ({ row }) => (
                    <Badge variant="secondary" className="text-[11px] tabular-nums">
                        {row.original.items_count} produk
                    </Badge>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableHiding: false,
                cell: ({ row }) => {
                    const u = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8 rounded-lg"
                                onClick={() => {
                                    setEditingUnit(u);
                                    setEditUnitForm({
                                        name: u.name,
                                        description: u.description ?? '',
                                    });
                                }}
                            >
                                <Pencil className="size-3.5" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8 rounded-lg text-destructive"
                                onClick={() =>
                                    setDeleteTarget({
                                        type: 'unit',
                                        id: u.id,
                                        name: u.name,
                                        items_count: u.items_count,
                                    })
                                }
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

    const renderSection = (items: CategoryItem[], type: 'product' | 'expense') => {
        const Icon = type === 'product' ? Tag : Receipt;
        const unitLabel = type === 'product' ? 'produk' : 'pengeluaran';

        return (
            <>
                {/* Desktop DataTable */}
                <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                    <DataTable
                        columns={buildColumns(type)}
                        data={items}
                        searchPlaceholder={`Cari kategori ${unitLabel}...`}
                        emptyMessage={`Belum ada kategori ${unitLabel}.`}
                        pageSize={10}
                    />
                </div>

                {/* Mobile Compact List */}
                <div className="md:hidden">
                    {items.length === 0 ? (
                        <TenantEmptyState
                            icon={Icon}
                            title={`Belum ada kategori ${unitLabel}`}
                            description="Tambahkan kategori baru melalui form di atas."
                        />
                    ) : (
                        <div className="divide-y overflow-hidden rounded-xl border bg-card">
                            {items.map((item) => {
                                const viewHref =
                                    type === 'product'
                                        ? `/tenant/products?category_id=${item.id}`
                                        : `/tenant/expenses?expense_category_id=${item.id}`;
                                return (
                                    <div
                                        key={item.id}
                                        className="flex items-center gap-3 px-3.5 py-2.5"
                                    >
                                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                            <Icon className="size-4" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold">{item.name}</p>
                                            <div className="mt-0.5 flex items-center gap-2">
                                                <Badge variant="secondary" className="h-4.5 rounded px-1.5 text-[10px]">
                                                    {item.items_count} {unitLabel}
                                                </Badge>
                                                {item.items_count > 0 && (
                                                    <Link
                                                        href={viewHref}
                                                        className="inline-flex items-center text-[11px] font-medium text-primary"
                                                    >
                                                        Lihat
                                                        <ChevronRight className="size-3" />
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1">
                                            {item.is_system ? (
                                                <Badge variant="outline" className="h-6 gap-1 rounded-md px-2 text-[10px] text-muted-foreground">
                                                    <Lock className="size-3" />
                                                    Terkunci
                                                </Badge>
                                            ) : (
                                                <>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        aria-label={`Edit ${item.name}`}
                                                        className="size-8 rounded-lg"
                                                        onClick={() => {
                                                            setEditing({ type, item });
                                                            setEditName(item.name);
                                                        }}
                                                    >
                                                        <Pencil className="size-3.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        aria-label={`Hapus ${item.name}`}
                                                        className="size-8 rounded-lg text-destructive"
                                                        onClick={() =>
                                                            setDeleteTarget({
                                                                type,
                                                                id: item.id,
                                                                name: item.name,
                                                                items_count: item.items_count,
                                                            })
                                                        }
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </>
        );
    };

    return (
        <>
            <Head title="Kategori & Satuan" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={Tag}
                    title="Kategori & Satuan"
                    description="Kelola kategori produk, pengeluaran, serta satuan barang agar stok dan laporan rapi."
                />

                <Tabs
                    value={tab}
                    onValueChange={(v) => setTab(v as 'product' | 'expense' | 'unit')}
                    className="space-y-3.5"
                >
                    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                        <TabsList className="grid h-10 w-full grid-cols-3 rounded-xl sm:w-auto sm:min-w-80">
                            <TabsTrigger value="product" className="rounded-lg px-3 text-xs">
                                Produk ({productCategories.length})
                            </TabsTrigger>
                            <TabsTrigger value="expense" className="rounded-lg px-3 text-xs">
                                Pengeluaran ({expenseCategories.length})
                            </TabsTrigger>
                            <TabsTrigger value="unit" className="rounded-lg px-3 text-xs">
                                Satuan ({units.length})
                            </TabsTrigger>
                        </TabsList>

                        <form
                            onSubmit={handleAdd}
                            className="flex flex-1 items-center gap-2 lg:max-w-md"
                        >
                            <Input
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                placeholder={
                                    tab === 'product'
                                        ? 'Nama kategori produk baru...'
                                        : tab === 'expense'
                                          ? 'Nama kategori pengeluaran baru...'
                                          : 'Nama satuan baru (mis. renceng, ikat)...'
                                }
                                className="h-9 flex-1 rounded-lg bg-background text-xs sm:text-sm"
                                required
                            />
                            <Button
                                type="submit"
                                size="sm"
                                className="h-9 shrink-0 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                                <Plus className="mr-1 size-4" />
                                Tambah
                            </Button>
                        </form>
                    </div>

                    {/* Compact Summary Strip */}
                    <div className="grid grid-cols-3 divide-x overflow-hidden rounded-xl border bg-card">
                        <div className="px-3.5 py-2.5">
                            <p className="text-[11px] text-muted-foreground">
                                {tab === 'unit' ? 'Total Satuan' : 'Total Kategori'}
                            </p>
                            <p className="mt-0.5 text-sm font-bold sm:text-base">{activeItems.length}</p>
                        </div>
                        <div className="px-3.5 py-2.5">
                            <p className="text-[11px] text-muted-foreground">
                                {tab === 'expense' ? 'Catatan Terkait' : 'Produk Terkait'}
                            </p>
                            <p className="mt-0.5 text-sm font-bold text-primary sm:text-base">
                                {totalLinked}
                            </p>
                        </div>
                        <div className="px-3.5 py-2.5">
                            <p className="text-[11px] text-muted-foreground">Belum Dipakai</p>
                            <p className="mt-0.5 text-sm font-bold sm:text-base">{unusedCount}</p>
                        </div>
                    </div>

                    <TabsContent value="product" className="mt-0">
                        {renderSection(productCategories, 'product')}
                    </TabsContent>
                    <TabsContent value="expense" className="mt-0">
                        {renderSection(expenseCategories, 'expense')}
                    </TabsContent>
                    <TabsContent value="unit" className="mt-0">
                        <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                            <DataTable
                                columns={unitColumns}
                                data={units}
                                searchPlaceholder="Cari satuan (pcs, dus, renceng, kg)..."
                                emptyMessage="Belum ada satuan."
                                pageSize={10}
                            />
                        </div>
                        <div className="divide-y overflow-hidden rounded-xl border bg-card md:hidden">
                            {units.length === 0 ? (
                                <div className="p-4">
                                    <TenantEmptyState
                                        icon={Ruler}
                                        title="Belum ada satuan"
                                        description="Tambahkan satuan baru lewat form di atas."
                                    />
                                </div>
                            ) : (
                                units.map((u) => (
                                    <div key={u.id} className="flex items-center gap-3 px-3.5 py-2.5">
                                        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                            <Ruler className="size-4" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5">
                                                <p className="truncate text-sm font-semibold">{u.name}</p>
                                                <Badge variant="outline" className="font-mono text-[9px]">
                                                    {u.code}
                                                </Badge>
                                            </div>
                                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                {u.items_count} produk
                                                {u.description ? ` · ${u.description}` : ''}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 rounded-lg"
                                                onClick={() => {
                                                    setEditingUnit(u);
                                                    setEditUnitForm({
                                                        name: u.name,
                                                        description: u.description ?? '',
                                                    });
                                                }}
                                            >
                                                <Pencil className="size-3.5" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 rounded-lg text-destructive"
                                                onClick={() =>
                                                    setDeleteTarget({
                                                        type: 'unit',
                                                        id: u.id,
                                                        name: u.name,
                                                        items_count: u.items_count,
                                                    })
                                                }
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
            </div>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => !open && setEditing(null)}
            >
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Edit Kategori</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleUpdate} className="space-y-3.5">
                        <div className="space-y-1.5">
                            <Label className="text-xs">Nama Kategori</Label>
                            <Input
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="h-10 rounded-lg"
                                required
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditing(null)}
                            >
                                Batal
                            </Button>
                            <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90">
                                Simpan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={editingUnit !== null}
                onOpenChange={(open) => !open && setEditingUnit(null)}
            >
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Edit Satuan</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleUpdateUnit} className="space-y-3.5">
                        <div className="space-y-1.5">
                            <Label className="text-xs">Nama Satuan</Label>
                            <Input
                                value={editUnitForm.name}
                                onChange={(e) =>
                                    setEditUnitForm({ ...editUnitForm, name: e.target.value })
                                }
                                className="h-10 rounded-lg"
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs">Keterangan (Opsional)</Label>
                            <Input
                                value={editUnitForm.description}
                                onChange={(e) =>
                                    setEditUnitForm({ ...editUnitForm, description: e.target.value })
                                }
                                className="h-10 rounded-lg"
                                placeholder="Misal: satuan eceran, per renceng..."
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setEditingUnit(null)}
                            >
                                Batal
                            </Button>
                            <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90">
                                Simpan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <AlertDialog
                open={deleteTarget !== null}
                onOpenChange={(next) => !next && setDeleteTarget(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Hapus {deleteTarget?.type === 'unit' ? 'satuan' : 'kategori'}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {deleteTarget?.type === 'unit' ? 'Satuan' : 'Kategori'} &ldquo;{deleteTarget?.name}&rdquo;
                            {deleteTarget && deleteTarget.items_count > 0
                                ? ` saat ini dipakai oleh ${deleteTarget.items_count} ${deleteTarget.type === 'expense' ? 'pengeluaran' : 'produk'}.`
                                : ' akan dihapus permanen.'}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={confirmDelete}
                        >
                            Hapus
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
