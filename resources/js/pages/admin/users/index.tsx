import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, Users } from 'lucide-react';
import { DataTable } from '@/components/data-table';
import { TenantPageHeader } from '@/components/tenant/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { formatDate, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type UserRow = {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'tenant' | 'supplier';
    entity_name: string | null;
    is_active: boolean;
    is_self: boolean;
    created_at: string | null;
};

type Props = {
    users: UserRow[];
    filters: { role: string; status: string };
    summary: {
        total: number;
        tenants: number;
        suppliers: number;
        admins: number;
    };
};

const roleMeta: Record<UserRow['role'], { label: string; className: string }> = {
    admin: { label: 'Admin', className: 'bg-primary text-primary-foreground' },
    tenant: { label: 'Tenant', className: 'bg-primary/15 text-primary' },
    supplier: { label: 'Supplier', className: 'bg-secondary text-secondary-foreground' },
};

const columns: ColumnDef<UserRow>[] = [
    {
        accessorKey: 'name',
        header: 'Nama & Email',
        cell: ({ row }) => (
            <div className="min-w-[180px]">
                <p className="text-xs font-semibold">{row.original.name}</p>
                <p className="text-[11px] text-muted-foreground">{row.original.email}</p>
            </div>
        ),
    },
    {
        accessorKey: 'role',
        header: 'Role',
        cell: ({ row }) => {
            const meta = roleMeta[row.original.role];
            return (
                <Badge className={cn('h-5 rounded-md px-2 text-[10px] font-semibold', meta.className)}>
                    {meta.label}
                </Badge>
            );
        },
    },
    {
        accessorKey: 'entity_name',
        header: 'Toko / Supplier',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground">
                {row.original.entity_name ?? '-'}
            </span>
        ),
    },
    {
        accessorKey: 'is_active',
        header: 'Status',
        cell: ({ row }) => (
            <Badge
                variant="secondary"
                className={cn(
                    'h-5 rounded-md px-2 text-[10px] font-semibold',
                    row.original.is_active
                        ? 'bg-primary/15 text-primary'
                        : 'bg-destructive/15 text-destructive',
                )}
            >
                {row.original.is_active ? 'Aktif' : 'Nonaktif'}
            </Badge>
        ),
    },
    {
        accessorKey: 'created_at',
        header: 'Bergabung',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {row.original.created_at ? formatDate(row.original.created_at) : '-'}
            </span>
        ),
    },
    {
        id: 'actions',
        header: 'Aksi',
        enableHiding: false,
        cell: ({ row }) => {
            const u = row.original;
            return (
                <div className="flex justify-end gap-1.5">
                    <Button asChild variant="outline" size="sm" className="h-7 gap-1 rounded-md px-2.5 text-[11px]">
                        <Link href={`/admin/users/${u.id}`}>
                            <Eye className="size-3" />
                            Detail
                        </Link>
                    </Button>
                    {u.is_self ? (
                        <Badge variant="outline" className="h-7 px-2 text-[10px]">
                            Anda
                        </Badge>
                    ) : (
                        <Button
                            size="sm"
                            variant={u.is_active ? 'outline' : 'default'}
                            className={cn(
                                'h-7 rounded-md px-2.5 text-[11px]',
                                u.is_active && 'text-destructive hover:bg-destructive/10 hover:text-destructive',
                            )}
                            onClick={() => router.patch(`/admin/users/${u.id}/toggle-status`)}
                        >
                            {u.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                        </Button>
                    )}
                </div>
            );
        },
    },
];

export default function AdminUsersIndex({ users, filters, summary }: Props) {
    const applyFilter = (patch: Partial<Props['filters']>) => {
        const next = { ...filters, ...patch };
        router.get(
            '/admin/users',
            {
                role: next.role === 'all' ? undefined : next.role,
                status: next.status === 'all' ? undefined : next.status,
            },
            { preserveState: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Pengguna Platform" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={Users}
                    title="Pengguna Platform"
                    description="Daftar seluruh akun admin, tenant toko, dan supplier yang terdaftar."
                />

                <div className="grid grid-cols-2 divide-x divide-y overflow-hidden rounded-xl border bg-card sm:grid-cols-4 sm:divide-y-0">
                    <div className="px-4 py-3">
                        <p className="text-[11px] text-muted-foreground">Total Pengguna</p>
                        <p className="mt-0.5 text-lg font-bold tabular-nums">{formatNumber(summary.total)}</p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="text-[11px] text-muted-foreground">Tenant</p>
                        <p className="mt-0.5 text-lg font-bold text-primary tabular-nums">{formatNumber(summary.tenants)}</p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="text-[11px] text-muted-foreground">Supplier</p>
                        <p className="mt-0.5 text-lg font-bold tabular-nums">{formatNumber(summary.suppliers)}</p>
                    </div>
                    <div className="px-4 py-3">
                        <p className="text-[11px] text-muted-foreground">Admin</p>
                        <p className="mt-0.5 text-lg font-bold tabular-nums">{formatNumber(summary.admins)}</p>
                    </div>
                </div>

                <div className="rounded-xl border bg-card p-3.5">
                    <DataTable
                        columns={columns}
                        data={users}
                        searchPlaceholder="Cari nama, email, atau toko..."
                        toolbar={
                            <div className="flex items-center gap-2">
                                <Select
                                    value={filters.role || 'all'}
                                    onValueChange={(v) => applyFilter({ role: v })}
                                >
                                    <SelectTrigger className="h-9 w-[140px] rounded-lg text-xs">
                                        <SelectValue placeholder="Role" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Role</SelectItem>
                                        <SelectItem value="tenant">Tenant</SelectItem>
                                        <SelectItem value="supplier">Supplier</SelectItem>
                                        <SelectItem value="admin">Admin</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Select
                                    value={filters.status || 'all'}
                                    onValueChange={(v) => applyFilter({ status: v })}
                                >
                                    <SelectTrigger className="h-9 w-[140px] rounded-lg text-xs">
                                        <SelectValue placeholder="Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Status</SelectItem>
                                        <SelectItem value="active">Aktif</SelectItem>
                                        <SelectItem value="inactive">Nonaktif</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        }
                    />
                </div>
            </div>
        </>
    );
}
