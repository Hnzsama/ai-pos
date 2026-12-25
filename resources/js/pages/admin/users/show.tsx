import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Crown,
    Mail,
    ReceiptText,
    ScanLine,
    ShieldCheck,
    ShoppingCart,
    Store,
    Truck,
    UserCheck,
    Users,
    UserX,
} from 'lucide-react';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDate, formatDateTime, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type LogItem = {
    id: number;
    mode: string;
    provider: string;
    status: string;
    processing_ms: number | null;
    created_at: string;
};

type Props = {
    user: {
        id: number;
        name: string;
        email: string;
        role: 'admin' | 'tenant' | 'supplier';
        is_active: boolean;
        is_self: boolean;
        email_verified_at: string | null;
        created_at: string | null;
        updated_at: string | null;
    };
    entity: {
        type: 'tenant' | 'supplier';
        id: number;
        name: string;
        plan_name: string;
        href: string;
    } | null;
    stats: {
        transactions_count: number;
        purchase_orders_count: number;
        ai_scans_count: number;
    };
    recentAiLogs: LogItem[];
};

const roleMeta: Record<
    Props['user']['role'],
    { label: string; className: string; icon: typeof ShieldCheck }
> = {
    admin: {
        label: 'Super Admin',
        className: 'border-primary/30 bg-primary/15 text-primary',
        icon: ShieldCheck,
    },
    tenant: {
        label: 'Tenant Toko',
        className: 'border-primary/25 bg-primary/10 text-primary',
        icon: Store,
    },
    supplier: {
        label: 'Supplier Grosir',
        className: 'border-border bg-muted/50 text-foreground',
        icon: Truck,
    },
};

const logColumns: ColumnDef<LogItem>[] = [
    {
        accessorKey: 'created_at',
        header: 'Waktu',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {formatDateTime(row.original.created_at)}
            </span>
        ),
    },
    { accessorKey: 'mode', header: 'Mode' },
    { accessorKey: 'provider', header: 'Provider' },
    {
        accessorKey: 'processing_ms',
        header: 'Durasi',
        cell: ({ row }) => (
            <span className="text-xs tabular-nums">
                {row.original.processing_ms ? `${row.original.processing_ms} ms` : '-'}
            </span>
        ),
    },
    {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
            <Badge
                variant="secondary"
                className={cn(
                    'h-5 rounded-md px-2 text-[10px] font-semibold',
                    row.original.status === 'success'
                        ? 'bg-primary/15 text-primary'
                        : 'bg-destructive/15 text-destructive',
                )}
            >
                {row.original.status === 'success' ? 'Sukses' : 'Gagal'}
            </Badge>
        ),
    },
];

export default function AdminUserShow({ user, entity, stats, recentAiLogs }: Props) {
    const rMeta = roleMeta[user.role];
    const RoleIcon = rMeta.icon;

    return (
        <>
            <Head title={`Detail Pengguna - ${user.name}`} />
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <Button asChild variant="outline" size="icon" className="size-9 shrink-0 rounded-xl">
                            <Link href="/admin/users">
                                <ArrowLeft className="size-4" />
                            </Link>
                        </Button>
                        <TenantPageHeader
                            icon={Users}
                            title={user.name}
                            description={`${user.email} · Bergabung ${user.created_at ? formatDate(user.created_at) : '-'}`}
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Badge
                            variant="outline"
                            className={cn(
                                'h-9 gap-1.5 rounded-xl border px-3 text-xs font-semibold',
                                rMeta.className,
                            )}
                        >
                            <RoleIcon className="size-3.5" />
                            {rMeta.label}
                        </Badge>
                        {!user.is_self && (
                            <Button
                                size="sm"
                                variant="outline"
                                className={cn(
                                    'h-9 gap-1.5 rounded-xl px-3.5 text-xs font-semibold',
                                    user.is_active
                                        ? 'border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15 hover:text-destructive'
                                        : 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary',
                                )}
                                onClick={() => router.patch(`/admin/users/${user.id}/toggle-status`)}
                            >
                                {user.is_active ? (
                                    <>
                                        <UserX className="size-3.5" />
                                        Nonaktifkan Akun
                                    </>
                                ) : (
                                    <>
                                        <UserCheck className="size-3.5" />
                                        Aktifkan Akun
                                    </>
                                )}
                            </Button>
                        )}
                    </div>
                </div>

                {/* 3-Metric Strip */}
                <div className="grid grid-cols-3 divide-x overflow-hidden rounded-xl border bg-card">
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <ShoppingCart className="size-3.5 text-primary" />
                            Transaksi POS
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(stats.transactions_count)}
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <ReceiptText className="size-3.5 text-primary" />
                            Pesanan PO Dibuat
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(stats.purchase_orders_count)}
                        </p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <ScanLine className="size-3.5 text-primary" />
                            Total Scan AI
                        </p>
                        <p className="mt-1 text-xl font-bold tabular-nums">
                            {formatNumber(stats.ai_scans_count)}
                        </p>
                    </div>
                </div>

                {/* Profile & Linked Entity */}
                <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-3 rounded-xl border bg-card p-4 text-xs">
                        <div className="flex items-center gap-3 border-b pb-3">
                            <Avatar className="size-11 shrink-0 border">
                                <AvatarFallback className="bg-primary/10 text-sm font-bold text-primary">
                                    {user.name.slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-bold">{user.name}</p>
                                <p className="truncate text-muted-foreground">{user.email}</p>
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-muted-foreground">
                                <Mail className="size-3.5 text-primary" />
                                Verifikasi Email
                            </span>
                            <Badge variant="outline" className="gap-1 text-[10px]">
                                {user.email_verified_at && <CheckCircle2 className="size-3 text-primary" />}
                                {user.email_verified_at ? 'Terverifikasi' : 'Belum'}
                            </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Status Akun</span>
                            <Badge
                                variant="secondary"
                                className={cn(
                                    'h-5 text-[10px] font-semibold',
                                    user.is_active
                                        ? 'bg-primary/15 text-primary'
                                        : 'bg-destructive/15 text-destructive',
                                )}
                            >
                                {user.is_active ? 'Aktif' : 'Nonaktif'}
                            </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">Pembaruan Terakhir</span>
                            <span className="font-medium tabular-nums">
                                {user.updated_at ? formatDateTime(user.updated_at) : '-'}
                            </span>
                        </div>
                    </div>

                    <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-4 text-xs">
                        <h2 className="flex items-center gap-1.5 border-b border-primary/20 pb-2 text-sm font-bold">
                            {entity?.type === 'supplier' ? (
                                <Truck className="size-4 text-primary" />
                            ) : (
                                <Store className="size-4 text-primary" />
                            )}
                            Entitas Terhubung
                        </h2>
                        {entity ? (
                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <p className="text-sm font-bold">{entity.name}</p>
                                    <div className="flex items-center gap-2 text-muted-foreground">
                                        <span className="capitalize">{entity.type}</span>
                                        <span>·</span>
                                        <span className="inline-flex items-center gap-1 font-medium text-primary">
                                            <Crown className="size-3" />
                                            {entity.plan_name}
                                        </span>
                                    </div>
                                </div>
                                <Button asChild size="sm" variant="outline" className="h-9 gap-1.5 rounded-xl bg-background text-xs font-semibold">
                                    <Link href={entity.href}>
                                        Lihat Detail {entity.type === 'supplier' ? 'Supplier' : 'Tenant'}
                                        <ArrowRight className="size-3.5" />
                                    </Link>
                                </Button>
                            </div>
                        ) : (
                            <p className="py-4 text-muted-foreground">
                                Akun ini tidak terikat ke tenant atau supplier tertentu.
                            </p>
                        )}
                    </div>
                </div>

                {/* Recent AI Logs */}
                <div className="overflow-hidden rounded-xl border bg-card">
                    <div className="border-b bg-muted/20 px-4 py-3">
                        <h2 className="flex items-center gap-1.5 text-sm font-bold">
                            <ScanLine className="size-4 text-primary" />
                            Riwayat Scan AI Terbaru
                        </h2>
                    </div>
                    <div className="p-4">
                        {recentAiLogs.length === 0 ? (
                            <TenantEmptyState
                                icon={ScanLine}
                                title="Belum ada aktivitas scan AI"
                                description="Log pengenalan barang lewat kamera AI oleh pengguna ini akan tampil di sini."
                            />
                        ) : (
                            <DataTable
                                columns={logColumns}
                                data={recentAiLogs}
                                searchPlaceholder="Cari mode atau provider..."
                                pageSize={6}
                            />
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
