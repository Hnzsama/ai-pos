import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    CheckCircle2,
    ChevronRight,
    ClipboardCheck,
    Clock,
    Plus,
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
    Drawer,
    DrawerContent,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from '@/components/ui/drawer';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { formatDateTime, formatRupiah } from '@/lib/format';

type OpnameRow = {
    id: number;
    code: string;
    category_name: string;
    status: string;
    items_count: number;
    total_difference_value: number;
    notes: string | null;
    finalized_at: string | null;
    created_at: string;
};

type Props = {
    opnames: OpnameRow[];
    categories: Array<{ id: number; name: string }>;
};

export default function TenantOpnameIndex({ opnames, categories }: Props) {
    const [open, setOpen] = useState(false);
    const [categoryId, setCategoryId] = useState('all');
    const [notes, setNotes] = useState('');
    const [deleteTarget, setDeleteTarget] = useState<OpnameRow | null>(null);

    const draftCount = opnames.filter((o) => o.status === 'draft').length;
    const finalizedCount = opnames.filter((o) => o.status === 'finalized').length;
    const totalDiff = opnames.reduce((sum, o) => sum + o.total_difference_value, 0);

    const createSession = (e: React.FormEvent) => {
        e.preventDefault();
        router.post(
            '/tenant/opname',
            {
                category_id: categoryId === 'all' ? null : categoryId,
                notes,
            },
            {
                onSuccess: () => {
                    setOpen(false);
                    setNotes('');
                    setCategoryId('all');
                },
            },
        );
    };

    const columns = useMemo<ColumnDef<OpnameRow>[]>(
        () => [
            {
                accessorKey: 'code',
                header: 'Kode & Waktu',
                cell: ({ row }) => {
                    const o = row.original;
                    return (
                        <Link href={`/tenant/opname/${o.id}`} className="block hover:underline">
                            <p className="font-mono text-xs font-bold">{o.code}</p>
                            <p className="text-[11px] font-normal text-muted-foreground">
                                {formatDateTime(o.created_at)}
                            </p>
                        </Link>
                    );
                },
            },
            {
                accessorKey: 'category_name',
                header: 'Kategori',
                cell: ({ row }) => (
                    <Badge variant="outline" className="h-5 rounded-md px-2 text-[10px] font-medium">
                        {row.original.category_name}
                    </Badge>
                ),
            },
            {
                accessorKey: 'items_count',
                header: 'Jumlah Barang',
                cell: ({ row }) => (
                    <span className="text-xs font-medium tabular-nums">
                        {row.original.items_count} barang
                    </span>
                ),
            },
            {
                accessorKey: 'total_difference_value',
                header: 'Nilai Selisih',
                cell: ({ row }) => {
                    const val = row.original.total_difference_value;
                    return (
                        <span
                            className={`text-xs font-bold tabular-nums ${
                                val < 0
                                    ? 'text-destructive'
                                    : val > 0
                                      ? 'text-primary '
                                      : 'text-muted-foreground'
                            }`}
                        >
                            {val > 0 ? `+${formatRupiah(val)}` : formatRupiah(val)}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => {
                    const isDone = row.original.status === 'finalized';
                    return (
                        <Badge
                            variant="secondary"
                            className={
                                isDone
                                    ? 'h-5 gap-1 rounded-md bg-primary/15 px-2 text-[10px] text-primary '
                                    : 'h-5 gap-1 rounded-md bg-amber-500/15 px-2 text-[10px] text-amber-700 dark:text-amber-300'
                            }
                        >
                            {isDone ? (
                                <CheckCircle2 className="size-3" />
                            ) : (
                                <Clock className="size-3" />
                            )}
                            {isDone ? 'Selesai' : 'Draft'}
                        </Badge>
                    );
                },
            },
            {
                accessorKey: 'notes',
                header: 'Catatan',
                cell: ({ row }) => (
                    <span className="max-w-[200px] truncate text-xs text-muted-foreground">
                        {row.original.notes || '-'}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableHiding: false,
                cell: ({ row }) => {
                    const o = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1">
                            {o.status === 'draft' && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Hapus draft ${o.code}`}
                                    className="size-7 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setDeleteTarget(o)}
                                >
                                    <Trash2 className="size-3.5" />
                                </Button>
                            )}
                            <Button
                                asChild
                                size="sm"
                                variant={o.status === 'draft' ? 'default' : 'outline'}
                                className={`h-7 gap-0.5 rounded-md px-2.5 text-[11px] ${
                                    o.status === 'draft'
                                        ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                                        : ''
                                }`}
                            >
                                <Link href={`/tenant/opname/${o.id}`}>
                                    {o.status === 'draft' ? 'Lanjutkan' : 'Detail'}
                                    <ChevronRight className="size-3" />
                                </Link>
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
            <Head title="Stok Opname" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={ClipboardCheck}
                    title="Stok Opname"
                    description="Cocokkan stok sistem dengan jumlah fisik barang di toko."
                    action={
                        <Button
                            onClick={() => setOpen(true)}
                            className="h-9 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            <Plus className="mr-1.5 size-4" />
                            Sesi Baru
                        </Button>
                    }
                />

                {/* Compact Summary Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total Sesi</p>
                        <p className="mt-0.5 text-sm font-bold sm:text-base">{opnames.length}</p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Draft Aktif</p>
                        <p className="mt-0.5 text-sm font-bold text-amber-600 sm:text-base dark:text-amber-400">
                            {draftCount}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Selesai</p>
                        <p className="mt-0.5 text-sm font-bold text-primary sm:text-base">
                            {finalizedCount}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Akumulasi Selisih</p>
                        <p
                            className={`mt-0.5 text-sm font-bold tabular-nums sm:text-base ${
                                totalDiff < 0
                                    ? 'text-destructive'
                                    : totalDiff > 0
                                      ? 'text-primary '
                                      : ''
                            }`}
                        >
                            {totalDiff > 0 ? `+${formatRupiah(totalDiff)}` : formatRupiah(totalDiff)}
                        </p>
                    </div>
                </div>

                {/* Desktop DataTable */}
                <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                    <DataTable
                        columns={columns}
                        data={opnames}
                        searchPlaceholder="Cari kode sesi, kategori, atau catatan..."
                        emptyMessage="Belum ada sesi stok opname."
                        pageSize={10}
                    />
                </div>

                {/* Mobile Compact List */}
                <div className="md:hidden">
                    {opnames.length === 0 ? (
                        <TenantEmptyState
                            icon={ClipboardCheck}
                            title="Belum ada sesi stok opname"
                            description="Buat sesi baru untuk menghitung stok fisik dan mencatat selisih."
                            action={
                                <Button
                                    onClick={() => setOpen(true)}
                                    className="h-9 rounded-lg bg-primary text-xs text-primary-foreground hover:bg-primary/90"
                                >
                                    <Plus className="mr-1.5 size-4" />
                                    Mulai Opname
                                </Button>
                            }
                        />
                    ) : (
                        <div className="divide-y overflow-hidden rounded-xl border bg-card">
                            {opnames.map((o) => {
                                const isDone = o.status === 'finalized';
                                return (
                                    <div
                                        key={o.id}
                                        className="flex items-center justify-between gap-3 p-3.5"
                                    >
                                        <div className="min-w-0 space-y-0.5">
                                            <div className="flex items-center gap-2">
                                                <p className="truncate font-mono text-xs font-bold">
                                                    {o.code}
                                                </p>
                                                <Badge
                                                    variant="secondary"
                                                    className={
                                                        isDone
                                                            ? 'h-4.5 bg-primary/15 px-1.5 text-[10px] text-primary '
                                                            : 'h-4.5 bg-amber-500/15 px-1.5 text-[10px] text-amber-700 dark:text-amber-300'
                                                    }
                                                >
                                                    {isDone ? 'Selesai' : 'Draft'}
                                                </Badge>
                                            </div>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {o.category_name} · {o.items_count} barang · {formatDateTime(o.created_at)}
                                            </p>
                                            <p
                                                className={`text-xs font-semibold tabular-nums ${
                                                    o.total_difference_value < 0
                                                        ? 'text-destructive'
                                                        : ''
                                                }`}
                                            >
                                                Selisih: {formatRupiah(o.total_difference_value)}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1">
                                            {!isDone && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Hapus draft ${o.code}`}
                                                    className="size-8 rounded-lg text-destructive"
                                                    onClick={() => setDeleteTarget(o)}
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </Button>
                                            )}
                                            <Button
                                                asChild
                                                size="sm"
                                                variant="outline"
                                                className="h-8 shrink-0 rounded-lg px-3 text-xs"
                                            >
                                                <Link href={`/tenant/opname/${o.id}`}>
                                                    {isDone ? 'Detail' : 'Lanjutkan'}
                                                </Link>
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            <Drawer open={open} onOpenChange={setOpen}>
                <DrawerContent>
                    <DrawerHeader className="text-left">
                        <DrawerTitle>Buat Sesi Stok Opname</DrawerTitle>
                    </DrawerHeader>
                    <form onSubmit={createSession} className="space-y-3 px-4 pb-4">
                        <div className="space-y-1.5">
                            <Label className="text-xs">Filter Kategori</Label>
                            <Select value={categoryId} onValueChange={setCategoryId}>
                                <SelectTrigger className="h-10 rounded-xl">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Barang</SelectItem>
                                    {categories.map((c) => (
                                        <SelectItem key={c.id} value={String(c.id)}>
                                            {c.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs">Catatan (Opsional)</Label>
                            <Textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Misal: Opname akhir bulan"
                                rows={2}
                                className="rounded-xl"
                            />
                        </div>
                        <DrawerFooter className="px-0">
                            <Button
                                type="submit"
                                className="h-11 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                Mulai Sesi Opname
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
                        <AlertDialogTitle>Hapus draft stok opname?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Sesi draft {deleteTarget?.code} akan dihapus permanen. Stok sistem tidak berubah.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={() => {
                                if (!deleteTarget) return;
                                router.delete(`/tenant/opname/${deleteTarget.id}`, {
                                    onSuccess: () => setDeleteTarget(null),
                                });
                            }}
                        >
                            Hapus Draft
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
