import { Head, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Pencil, Plus, Receipt, RotateCcw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CurrencyInput } from '@/components/currency-input';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import {
    PeriodFilterButton,
    type PeriodPreset,
} from '@/components/tenant/period-filter-button';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { formatDate, formatRupiah } from '@/lib/format';

type ExpenseItem = {
    id: number;
    expense_category_id?: number | null;
    category: string;
    title: string;
    amount: number;
    expense_date: string;
    notes: string | null;
};

type ExpenseCategoryOption = {
    id: number;
    name: string;
};

type Props = {
    expenses: ExpenseItem[];
    totalAmount: number;
    categories: string[];
    expenseCategories?: ExpenseCategoryOption[];
    filters?: {
        expense_category_id: string;
        from: string;
        to: string;
    };
};

function toIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function resolvePresetRange(preset: Exclude<PeriodPreset, 'custom'>): {
    from: string;
    to: string;
} {
    const now = new Date();
    const to = toIsoDate(now);

    if (preset === 'today') {
        return { from: to, to };
    }
    if (preset === 'week') {
        const start = new Date(now);
        const day = start.getDay();
        const diff = day === 0 ? 6 : day - 1;
        start.setDate(start.getDate() - diff);
        return { from: toIsoDate(start), to };
    }
    if (preset === 'month') {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        return { from: toIsoDate(start), to };
    }
    const start = new Date(now.getFullYear(), 0, 1);
    return { from: toIsoDate(start), to };
}

export default function TenantExpensesIndex({
    expenses,
    totalAmount,
    categories,
    expenseCategories = [],
    filters = { expense_category_id: '', from: '', to: '' },
}: Props) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<ExpenseItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<ExpenseItem | null>(null);
    const [activePeriod, setActivePeriod] = useState<string>(
        filters.from || filters.to ? 'custom' : '',
    );

    const defaultCategory = categories[0] ?? 'Operasional Lainnya';
    const [form, setForm] = useState({
        category: defaultCategory,
        title: '',
        amount: '',
        expense_date: new Date().toISOString().slice(0, 10),
        notes: '',
    });

    const hasFilters = Boolean(filters.expense_category_id || filters.from || filters.to);

    const applyFilters = (next: {
        expense_category_id?: string;
        from?: string;
        to?: string;
    }) => {
        const params: Record<string, string> = {};
        const catId = next.expense_category_id ?? filters.expense_category_id;
        const from = next.from ?? filters.from;
        const to = next.to ?? filters.to;
        if (catId && catId !== 'all') params.expense_category_id = catId;
        if (from) params.from = from;
        if (to) params.to = to;

        router.get('/tenant/expenses', params, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handlePeriodApply = (next: {
        period: PeriodPreset;
        from?: string;
        to?: string;
    }) => {
        setActivePeriod(next.period);
        if (next.period === 'custom') {
            applyFilters({ from: next.from ?? '', to: next.to ?? '' });
            return;
        }
        const range = resolvePresetRange(next.period);
        applyFilters({ from: range.from, to: range.to });
    };

    const resetFilters = () => {
        setActivePeriod('');
        router.get('/tenant/expenses', {}, { preserveState: true, preserveScroll: true });
    };

    const avgAmount = expenses.length > 0 ? totalAmount / expenses.length : 0;

    const topCategory = useMemo(() => {
        const map = new Map<string, number>();
        for (const e of expenses) {
            map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
        }
        let bestName = '-';
        let bestTotal = 0;
        for (const [name, total] of map.entries()) {
            if (total > bestTotal) {
                bestName = name;
                bestTotal = total;
            }
        }
        return { name: bestName, total: bestTotal };
    }, [expenses]);

    const openCreate = () => {
        setEditing(null);
        setForm({
            category: defaultCategory,
            title: '',
            amount: '',
            expense_date: new Date().toISOString().slice(0, 10),
            notes: '',
        });
        setOpen(true);
    };

    const openEdit = (expense: ExpenseItem) => {
        setEditing(expense);
        setForm({
            category: expense.category || defaultCategory,
            title: expense.title,
            amount: String(expense.amount),
            expense_date: expense.expense_date,
            notes: expense.notes ?? '',
        });
        setOpen(true);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            ...form,
            amount: Number(form.amount),
        };
        if (editing) {
            router.put(`/tenant/expenses/${editing.id}`, payload, {
                onSuccess: () => {
                    setOpen(false);
                    setEditing(null);
                },
            });
            return;
        }
        router.post('/tenant/expenses', payload, {
            onSuccess: () => {
                setOpen(false);
                setForm({
                    category: defaultCategory,
                    title: '',
                    amount: '',
                    expense_date: new Date().toISOString().slice(0, 10),
                    notes: '',
                });
            },
        });
    };

    const categoryOptions = Array.from(
        new Set([
            ...(categories.length > 0
                ? categories
                : ['Listrik & Air', 'Sewa Tempat', 'Kemasan', 'Operasional Lainnya']),
            ...(form.category ? [form.category] : []),
        ]),
    );

    const columns = useMemo<ColumnDef<ExpenseItem>[]>(
        () => [
            {
                accessorKey: 'expense_date',
                header: 'Tanggal',
                cell: ({ row }) => (
                    <span className="whitespace-nowrap text-xs font-medium text-muted-foreground tabular-nums">
                        {formatDate(row.original.expense_date)}
                    </span>
                ),
            },
            {
                accessorKey: 'title',
                header: 'Pengeluaran',
                cell: ({ row }) => {
                    const item = row.original;
                    return (
                        <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">{item.title}</p>
                            {item.notes && (
                                <p className="max-w-[260px] truncate text-[11px] text-muted-foreground">
                                    {item.notes}
                                </p>
                            )}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'category',
                header: 'Kategori',
                cell: ({ row }) => (
                    <Badge
                        variant="outline"
                        className="h-5 rounded-md px-2 text-[10px] font-medium"
                    >
                        {row.original.category}
                    </Badge>
                ),
            },
            {
                accessorKey: 'amount',
                header: 'Nominal',
                cell: ({ row }) => (
                    <span className="text-xs font-bold text-destructive tabular-nums">
                        {formatRupiah(row.original.amount)}
                    </span>
                ),
            },
            {
                id: 'actions',
                header: 'Aksi',
                enableHiding: false,
                cell: ({ row }) => {
                    const item = row.original;
                    return (
                        <div className="flex items-center justify-end gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Edit ${item.title}`}
                                className="size-7 rounded-md"
                                onClick={() => openEdit(item)}
                            >
                                <Pencil className="size-3.5" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Hapus ${item.title}`}
                                className="size-7 rounded-md text-destructive hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeleteTarget(item)}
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
            <Head title="Pengeluaran Operasional" />
            <div className="space-y-3.5">
                <TenantPageHeader
                    icon={Receipt}
                    title="Pengeluaran"
                    description="Catat biaya listrik, sewa, gaji, kemasan, dan operasional."
                    action={
                        <Button
                            onClick={openCreate}
                            className="h-9 rounded-lg bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            <Plus className="mr-1.5 size-4" />
                            Catat
                        </Button>
                    }
                />

                {/* Compact Summary Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Total Pengeluaran</p>
                        <p className="mt-0.5 text-sm font-bold text-amber-600 tabular-nums sm:text-base dark:text-amber-400">
                            {formatRupiah(totalAmount)}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Jumlah Catatan</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {expenses.length}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Rata-rata / Catatan</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums sm:text-base">
                            {formatRupiah(avgAmount)}
                        </p>
                    </div>
                    <div className="px-3.5 py-2.5">
                        <p className="text-[11px] text-muted-foreground">Kategori Terbesar</p>
                        <p className="mt-0.5 truncate text-sm font-bold sm:text-base">
                            {topCategory.name}
                        </p>
                        {topCategory.total > 0 && (
                            <p className="text-[10px] text-muted-foreground tabular-nums">
                                {formatRupiah(topCategory.total)}
                            </p>
                        )}
                    </div>
                </div>

                {/* Filter Bar */}
                <div className="flex flex-wrap items-center gap-2">
                    <Select
                        value={filters.expense_category_id || 'all'}
                        onValueChange={(value) =>
                            applyFilters({ expense_category_id: value === 'all' ? '' : value })
                        }
                    >
                        <SelectTrigger className="h-8 w-auto min-w-[160px] rounded-lg bg-background text-xs">
                            <SelectValue placeholder="Semua Kategori" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">Semua Kategori</SelectItem>
                            {expenseCategories.map((cat) => (
                                <SelectItem key={cat.id} value={String(cat.id)}>
                                    {cat.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <PeriodFilterButton
                        period={activePeriod || 'month'}
                        from={filters.from}
                        to={filters.to}
                        onApply={handlePeriodApply}
                    />

                    {hasFilters && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 gap-1 rounded-lg px-2.5 text-xs text-muted-foreground hover:text-foreground"
                            onClick={resetFilters}
                        >
                            <RotateCcw className="size-3.5" />
                            Reset
                        </Button>
                    )}
                </div>

                {/* Desktop DataTable */}
                <div className="hidden rounded-xl border bg-card p-3.5 md:block">
                    <DataTable
                        columns={columns}
                        data={expenses}
                        searchPlaceholder="Cari nama pengeluaran, kategori, atau catatan..."
                        emptyMessage="Belum ada catatan pengeluaran."
                        pageSize={10}
                    />
                </div>

                {/* Mobile Compact List */}
                <div className="md:hidden">
                    {expenses.length === 0 ? (
                        <TenantEmptyState
                            icon={Receipt}
                            title="Belum ada pengeluaran"
                            description="Catat biaya operasional toko agar perhitungan laba bersih akurat."
                            action={
                                <Button
                                    onClick={openCreate}
                                    className="h-9 rounded-lg bg-primary text-xs text-primary-foreground hover:bg-primary/90"
                                >
                                    <Plus className="mr-1.5 size-4" />
                                    Catat Pengeluaran
                                </Button>
                            }
                        />
                    ) : (
                        <div className="divide-y overflow-hidden rounded-xl border bg-card">
                            {expenses.map((expense) => (
                                <div
                                    key={expense.id}
                                    className="flex items-center justify-between gap-3 p-3.5"
                                >
                                    <div className="min-w-0 space-y-0.5">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <p className="truncate text-sm font-semibold">
                                                {expense.title}
                                            </p>
                                            <Badge
                                                variant="outline"
                                                className="h-4.5 rounded-md px-1.5 text-[10px]"
                                            >
                                                {expense.category}
                                            </Badge>
                                        </div>
                                        <p className="truncate text-xs text-muted-foreground">
                                            {formatDate(expense.expense_date)}
                                            {expense.notes ? ` · ${expense.notes}` : ''}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                        <span className="mr-1 text-sm font-bold text-destructive tabular-nums">
                                            {formatRupiah(expense.amount)}
                                        </span>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label={`Edit ${expense.title}`}
                                            className="size-8 rounded-lg"
                                            onClick={() => openEdit(expense)}
                                        >
                                            <Pencil className="size-3.5" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            aria-label={`Hapus ${expense.title}`}
                                            className="size-8 rounded-lg text-destructive"
                                            onClick={() => setDeleteTarget(expense)}
                                        >
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <Drawer
                open={open}
                onOpenChange={(next) => {
                    setOpen(next);
                    if (!next) setEditing(null);
                }}
            >
                <DrawerContent>
                    <DrawerHeader className="text-left">
                        <DrawerTitle>
                            {editing ? 'Edit Pengeluaran' : 'Catat Pengeluaran Baru'}
                        </DrawerTitle>
                    </DrawerHeader>
                    <form onSubmit={submit} className="space-y-3 px-4 pb-4">
                        <div className="space-y-1.5">
                            <Label className="text-xs">Kategori</Label>
                            <Select
                                value={form.category}
                                onValueChange={(v) => setForm({ ...form, category: v })}
                            >
                                <SelectTrigger className="h-10 rounded-xl">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {categoryOptions.map((c) => (
                                        <SelectItem key={c} value={c}>
                                            {c}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs">Nama Pengeluaran</Label>
                            <Input
                                value={form.title}
                                onChange={(e) => setForm({ ...form, title: e.target.value })}
                                placeholder="Misal: Token listrik toko"
                                className="h-10 rounded-xl"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label className="text-xs">Nominal (Rp)</Label>
                                <CurrencyInput
                                    value={form.amount}
                                    allowEmpty
                                    onValueChange={(raw) => setForm({ ...form, amount: raw })}
                                    className="h-10 rounded-xl"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label className="text-xs">Tanggal</Label>
                                <Input
                                    type="date"
                                    value={form.expense_date}
                                    onChange={(e) =>
                                        setForm({ ...form, expense_date: e.target.value })
                                    }
                                    className="h-10 rounded-xl"
                                    required
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs">Catatan (Opsional)</Label>
                            <Textarea
                                value={form.notes}
                                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                rows={2}
                                className="rounded-xl"
                            />
                        </div>
                        <DrawerFooter className="px-0">
                            <Button
                                type="submit"
                                className="h-11 w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90"
                            >
                                {editing ? 'Simpan Perubahan' : 'Simpan Pengeluaran'}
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
                        <AlertDialogTitle>Hapus pengeluaran?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Catatan &ldquo;{deleteTarget?.title}&rdquo; senilai{' '}
                            {deleteTarget ? formatRupiah(deleteTarget.amount) : ''} akan dihapus permanen.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={() => {
                                if (!deleteTarget) return;
                                router.delete(`/tenant/expenses/${deleteTarget.id}`, {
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
