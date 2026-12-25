import { Head, router, useForm } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    CheckCircle2,
    Crown,
    LayoutGrid,
    List,
    Pencil,
    Plus,
    ScanLine,
    Store,
    Trash2,
    Truck,
    Users,
    Wallet,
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
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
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
import { Textarea } from '@/components/ui/textarea';
import { formatNumber, formatRupiah } from '@/lib/format';
import { cn } from '@/lib/utils';

type Plan = {
    id: number;
    name: string;
    slug: string;
    target_role: 'tenant' | 'supplier';
    description: string | null;
    price: number;
    duration_days: number;
    ai_quota: number;
    features: string[];
    is_active: boolean;
    sort_order: number;
    subscriptions_count: number;
    active_subscriptions_count: number;
    paid_revenue: number;
};

type Props = {
    plans: Plan[];
    summary: {
        total_plans: number;
        active_plans: number;
        tenant_plans: number;
        supplier_plans: number;
        total_active_subs: number;
        total_mrr: number;
    };
};

function renderQuotaBadge(quota: number) {
    if (quota === -1) {
        return (
            <Badge
                variant="outline"
                className="h-5 gap-1 rounded-md border-primary/30 bg-primary/10 px-2 text-[10px] font-semibold text-primary"
            >
                <ScanLine className="size-2.5" />
                Unlimited AI
            </Badge>
        );
    }
    if (quota === 0) {
        return (
            <Badge
                variant="outline"
                className="h-5 rounded-md border-border bg-muted/50 px-2 text-[10px] font-medium text-muted-foreground"
            >
                Tanpa AI
            </Badge>
        );
    }
    return (
        <Badge
            variant="outline"
            className="h-5 gap-1 rounded-md border-primary/25 bg-primary/5 px-2 text-[10px] font-semibold text-primary tabular-nums"
        >
            <ScanLine className="size-2.5" />
            {formatNumber(quota)} scan
        </Badge>
    );
}

function renderRoleBadge(role: Plan['target_role']) {
    const isSupplier = role === 'supplier';
    return (
        <Badge
            variant="outline"
            className={cn(
                'h-5 gap-1 rounded-md px-1.5 text-[10px] font-medium',
                isSupplier
                    ? 'border-border bg-muted/50 text-foreground'
                    : 'border-primary/25 bg-primary/10 text-primary',
            )}
        >
            {isSupplier ? <Truck className="size-2.5" /> : <Store className="size-2.5" />}
            {isSupplier ? 'Supplier' : 'Tenant'}
        </Badge>
    );
}

export default function AdminPlansIndex({ plans, summary }: Props) {
    const [roleFilter, setRoleFilter] = useState<'all' | 'tenant' | 'supplier'>('all');
    const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Plan | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Plan | null>(null);

    const form = useForm({
        name: '',
        target_role: 'tenant' as 'tenant' | 'supplier',
        description: '',
        price: 0,
        duration_days: 30,
        ai_quota: 0,
        features_text: '',
        is_active: true,
        sort_order: 0,
    });

    const filteredPlans = useMemo(() => {
        if (roleFilter === 'all') return plans;
        return plans.filter((p) => p.target_role === roleFilter);
    }, [plans, roleFilter]);

    const openCreate = () => {
        setEditing(null);
        form.setData({
            name: '',
            target_role: roleFilter === 'supplier' ? 'supplier' : 'tenant',
            description: '',
            price: 0,
            duration_days: 30,
            ai_quota: 100,
            features_text: '',
            is_active: true,
            sort_order: plans.length + 1,
        });
        setOpen(true);
    };

    const openEdit = (plan: Plan) => {
        setEditing(plan);
        form.setData({
            name: plan.name,
            target_role: plan.target_role,
            description: plan.description ?? '',
            price: plan.price,
            duration_days: plan.duration_days,
            ai_quota: plan.ai_quota,
            features_text: (plan.features ?? []).join('\n'),
            is_active: plan.is_active,
            sort_order: plan.sort_order,
        });
        setOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            name: form.data.name,
            target_role: form.data.target_role,
            description: form.data.description,
            price: Number(form.data.price),
            duration_days: Number(form.data.duration_days),
            ai_quota: Number(form.data.ai_quota),
            features: form.data.features_text
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
            is_active: form.data.is_active,
            sort_order: Number(form.data.sort_order),
        };

        if (editing) {
            router.put(`/admin/plans/${editing.id}`, payload, {
                onSuccess: () => setOpen(false),
            });
        } else {
            router.post('/admin/plans', payload, {
                onSuccess: () => setOpen(false),
            });
        }
    };

    const columns: ColumnDef<Plan>[] = [
        {
            accessorKey: 'name',
            header: 'Nama Paket',
            cell: ({ row }) => {
                const p = row.original;
                return (
                    <div className="min-w-[180px] space-y-1">
                        <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold">{p.name}</span>
                            {renderRoleBadge(p.target_role)}
                        </div>
                        <p className="line-clamp-1 text-[11px] text-muted-foreground">
                            {p.description ?? '-'}
                        </p>
                    </div>
                );
            },
        },
        {
            accessorKey: 'price',
            header: 'Harga & Durasi',
            cell: ({ row }) => (
                <div className="tabular-nums">
                    <p className="text-xs font-bold text-primary">
                        {row.original.price === 0 ? 'Gratis' : formatRupiah(row.original.price)}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                        {row.original.duration_days} hari
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'ai_quota',
            header: 'Kuota AI',
            cell: ({ row }) => renderQuotaBadge(row.original.ai_quota),
        },
        {
            id: 'usage',
            header: 'Langganan & Omzet',
            cell: ({ row }) => (
                <div className="tabular-nums">
                    <p className="text-xs font-semibold">
                        {formatNumber(row.original.active_subscriptions_count)} aktif{' '}
                        <span className="font-normal text-muted-foreground">
                            ({formatNumber(row.original.subscriptions_count)} total)
                        </span>
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                        {formatRupiah(row.original.paid_revenue)}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'is_active',
            header: 'Status',
            cell: ({ row }) => (
                <Badge
                    variant="outline"
                    className={cn(
                        'h-5 rounded-md px-2 text-[10px] font-semibold',
                        row.original.is_active
                            ? 'border-primary/30 bg-primary/10 text-primary'
                            : 'border-border bg-muted/60 text-muted-foreground',
                    )}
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
                <div className="flex items-center gap-1.5">
                    <Button
                        variant="outline"
                        size="sm"
                        className="h-7 gap-1 rounded-lg px-2.5 text-[11px]"
                        onClick={() => openEdit(row.original)}
                    >
                        <Pencil className="size-3" />
                        Edit
                    </Button>
                    <Button
                        variant="outline"
                        size="icon"
                        className="size-7 rounded-lg border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive"
                        onClick={() => setDeleteTarget(row.original)}
                    >
                        <Trash2 className="size-3.5" />
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <>
            <Head title="Paket AI & Langganan" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={Crown}
                    title="Paket AI & Langganan"
                    description="Atur harga, durasi, kuota AI Camera, dan fitur untuk Tenant Toko serta Supplier Grosir."
                    action={
                        <Button
                            onClick={openCreate}
                            size="sm"
                            className="h-9 gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                        >
                            <Plus className="size-4" />
                            Tambah Paket
                        </Button>
                    }
                />

                {/* 5-Column KPI Strip */}
                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-3 lg:grid-cols-5 lg:divide-y-0">
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Crown className="size-3.5 text-primary" />
                            Total Paket
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(summary.total_plans)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                            {summary.active_plans} aktif
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Store className="size-3.5 text-primary" />
                            Paket Tenant
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(summary.tenant_plans)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Untuk toko / kasir</p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Truck className="size-3.5 text-primary" />
                            Paket Supplier
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(summary.supplier_plans)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Untuk grosir / gudang</p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Users className="size-3.5 text-primary" />
                            Langganan Aktif
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(summary.total_active_subs)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Sedang berjalan</p>
                    </div>
                    <div className="col-span-2 bg-primary/5 px-4 py-3 sm:col-span-1">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Wallet className="size-3.5 text-primary" />
                            Potensi MRR
                        </p>
                        <p className="mt-1 text-xl font-bold text-primary tabular-nums">
                            {formatRupiah(summary.total_mrr)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Dari paket aktif</p>
                    </div>
                </div>

                {/* Filter Tabs + View Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Tabs
                        value={roleFilter}
                        onValueChange={(v) => setRoleFilter(v as 'all' | 'tenant' | 'supplier')}
                    >
                        <TabsList className="h-auto gap-1 rounded-xl bg-muted/60 p-1">
                            <TabsTrigger
                                value="all"
                                className="gap-1.5 rounded-lg px-3 py-1.5 text-xs data-[state=active]:bg-background"
                            >
                                Semua
                                <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                    {summary.total_plans}
                                </Badge>
                            </TabsTrigger>
                            <TabsTrigger
                                value="tenant"
                                className="gap-1.5 rounded-lg px-3 py-1.5 text-xs data-[state=active]:bg-background"
                            >
                                <Store className="size-3.5" />
                                Tenant
                                <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                    {summary.tenant_plans}
                                </Badge>
                            </TabsTrigger>
                            <TabsTrigger
                                value="supplier"
                                className="gap-1.5 rounded-lg px-3 py-1.5 text-xs data-[state=active]:bg-background"
                            >
                                <Truck className="size-3.5" />
                                Supplier
                                <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                                    {summary.supplier_plans}
                                </Badge>
                            </TabsTrigger>
                        </TabsList>
                    </Tabs>

                    <div className="flex items-center gap-1 rounded-xl border bg-card p-1">
                        <Button
                            size="sm"
                            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                            className="h-7 gap-1 rounded-lg px-2.5 text-xs"
                            onClick={() => setViewMode('grid')}
                        >
                            <LayoutGrid className="size-3.5" />
                            Kartu
                        </Button>
                        <Button
                            size="sm"
                            variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                            className="h-7 gap-1 rounded-lg px-2.5 text-xs"
                            onClick={() => setViewMode('table')}
                        >
                            <List className="size-3.5" />
                            Tabel
                        </Button>
                    </div>
                </div>

                {/* Plans Grid / Table */}
                {filteredPlans.length === 0 ? (
                    <div className="rounded-xl border bg-card">
                        <TenantEmptyState
                            icon={Crown}
                            title="Belum ada paket"
                            description="Tambahkan paket langganan AI untuk tenant atau supplier."
                        />
                    </div>
                ) : viewMode === 'grid' ? (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {filteredPlans.map((plan) => (
                            <div
                                key={plan.id}
                                className={cn(
                                    'flex flex-col overflow-hidden rounded-xl border bg-card transition-colors',
                                    plan.is_active
                                        ? 'hover:border-primary/40'
                                        : 'opacity-75',
                                )}
                            >
                                <div className="border-b bg-muted/20 px-4 py-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {renderRoleBadge(plan.target_role)}
                                            {renderQuotaBadge(plan.ai_quota)}
                                        </div>
                                        <Badge
                                            variant="outline"
                                            className={cn(
                                                'h-5 rounded-md px-2 text-[10px] font-semibold',
                                                plan.is_active
                                                    ? 'border-primary/30 bg-primary/10 text-primary'
                                                    : 'border-border bg-muted/60 text-muted-foreground',
                                            )}
                                        >
                                            {plan.is_active ? 'Aktif' : 'Nonaktif'}
                                        </Badge>
                                    </div>
                                    <h3 className="mt-2.5 text-base font-bold">{plan.name}</h3>
                                    <p className="mt-0.5 line-clamp-2 min-h-[2rem] text-xs text-muted-foreground">
                                        {plan.description ?? 'Tidak ada deskripsi.'}
                                    </p>
                                </div>

                                <div className="flex flex-1 flex-col gap-4 p-4">
                                    <div className="flex items-baseline gap-1.5 tabular-nums">
                                        <span className="text-2xl font-bold text-primary">
                                            {plan.price === 0 ? 'Gratis' : formatRupiah(plan.price)}
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            / {plan.duration_days} hari
                                        </span>
                                    </div>

                                    {plan.features.length > 0 ? (
                                        <ul className="space-y-1.5 text-xs">
                                            {plan.features.map((feat, idx) => (
                                                <li key={idx} className="flex items-start gap-2">
                                                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />
                                                    <span>{feat}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            Belum ada daftar fitur.
                                        </p>
                                    )}

                                    <div className="mt-auto grid grid-cols-2 gap-2 rounded-lg border bg-muted/20 p-2.5 text-[11px] tabular-nums">
                                        <div>
                                            <p className="text-muted-foreground">Langganan Aktif</p>
                                            <p className="font-bold">
                                                {formatNumber(plan.active_subscriptions_count)}{' '}
                                                <span className="font-normal text-muted-foreground">
                                                    / {formatNumber(plan.subscriptions_count)}
                                                </span>
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground">Total Pendapatan</p>
                                            <p className="font-bold text-primary">
                                                {formatRupiah(plan.paid_revenue)}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-2 border-t bg-muted/10 px-4 py-2.5">
                                    <span className="text-[10px] text-muted-foreground tabular-nums">
                                        Urutan #{plan.sort_order}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-8 gap-1.5 rounded-lg px-3 text-xs font-medium"
                                            onClick={() => openEdit(plan)}
                                        >
                                            <Pencil className="size-3.5" />
                                            Edit
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="icon"
                                            className="size-8 rounded-lg border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive"
                                            onClick={() => setDeleteTarget(plan)}
                                        >
                                            <Trash2 className="size-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-xl border bg-card p-3.5">
                        <DataTable
                            columns={columns}
                            data={filteredPlans}
                            searchPlaceholder="Cari nama paket..."
                        />
                    </div>
                )}
            </div>

            {/* Create / Edit Dialog */}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Crown className="size-4 text-primary" />
                            {editing ? 'Edit Paket Langganan' : 'Tambah Paket Baru'}
                        </DialogTitle>
                        <DialogDescription>
                            Gunakan nilai kuota AI <strong>-1</strong> untuk unlimited dan{' '}
                            <strong>0</strong> untuk tanpa akses AI Camera.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <div className="space-y-1.5 sm:col-span-2">
                                <Label>Nama Paket</Label>
                                <Input
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    placeholder="Misal: Pro AI"
                                    className="rounded-lg"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Target Role</Label>
                                <Select
                                    value={form.data.target_role}
                                    onValueChange={(v) =>
                                        form.setData('target_role', v as 'tenant' | 'supplier')
                                    }
                                >
                                    <SelectTrigger className="rounded-lg">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="tenant">Tenant Toko</SelectItem>
                                        <SelectItem value="supplier">Supplier Grosir</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label>Deskripsi Singkat</Label>
                            <Textarea
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                                placeholder="Cocok untuk toko kelontong atau grosir berkembang..."
                                className="rounded-lg"
                                rows={2}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <div className="space-y-1.5 sm:col-span-2">
                                <Label>Harga (Rp)</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    value={form.data.price}
                                    onChange={(e) => form.setData('price', Number(e.target.value))}
                                    className="rounded-lg tabular-nums"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Durasi (hari)</Label>
                                <Input
                                    type="number"
                                    min={1}
                                    value={form.data.duration_days}
                                    onChange={(e) =>
                                        form.setData('duration_days', Number(e.target.value))
                                    }
                                    className="rounded-lg tabular-nums"
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label>Kuota AI</Label>
                                <Input
                                    type="number"
                                    min={-1}
                                    value={form.data.ai_quota}
                                    onChange={(e) =>
                                        form.setData('ai_quota', Number(e.target.value))
                                    }
                                    className="rounded-lg tabular-nums"
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label>Daftar Fitur (1 baris per fitur)</Label>
                            <Textarea
                                value={form.data.features_text}
                                onChange={(e) => form.setData('features_text', e.target.value)}
                                placeholder={'Scan AI Barang Masuk\nLaporan Laba Rugi Lengkap\nPrioritas Dukungan'}
                                className="rounded-lg"
                                rows={4}
                            />
                        </div>

                        <div className="flex items-center justify-between gap-4 rounded-xl border bg-muted/20 px-3 py-2.5">
                            <div className="flex items-center gap-3">
                                <Label className="text-xs">Urutan Tampil</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    value={form.data.sort_order}
                                    onChange={(e) =>
                                        form.setData('sort_order', Number(e.target.value))
                                    }
                                    className="h-8 w-20 rounded-lg text-xs tabular-nums"
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <Label className="text-xs">Aktifkan Paket</Label>
                                <Switch
                                    checked={form.data.is_active}
                                    onCheckedChange={(v) => form.setData('is_active', v)}
                                />
                            </div>
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                className="rounded-xl"
                                onClick={() => setOpen(false)}
                            >
                                Batal
                            </Button>
                            <Button type="submit" className="rounded-xl">
                                Simpan Paket
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation */}
            <AlertDialog
                open={deleteTarget !== null}
                onOpenChange={(isOpen) => !isOpen && setDeleteTarget(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Hapus Paket {deleteTarget?.name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {deleteTarget && deleteTarget.subscriptions_count > 0
                                ? `Paket ini memiliki ${deleteTarget.subscriptions_count} riwayat langganan sehingga tidak dapat dihapus. Silakan nonaktifkan paket saja melalui menu Edit.`
                                : 'Tindakan ini tidak dapat dibatalkan. Paket akan dihapus secara permanen.'}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-xl">Tutup</AlertDialogCancel>
                        {deleteTarget && deleteTarget.subscriptions_count === 0 && (
                            <AlertDialogAction
                                className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => {
                                    router.delete(`/admin/plans/${deleteTarget.id}`, {
                                        onSuccess: () => setDeleteTarget(null),
                                    });
                                }}
                            >
                                Ya, Hapus Paket
                            </AlertDialogAction>
                        )}
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
