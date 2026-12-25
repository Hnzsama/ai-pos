import { Head, Link, router } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    ArrowUpRight,
    Clock,
    CreditCard,
    History,
    List,
    ReceiptText,
    Search,
    UserPlus,
    UserX,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/data-table';
import { TenantEmptyState, TenantPageHeader } from '@/components/tenant/page-header';
import { PeriodFilterButton } from '@/components/tenant/period-filter-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDateTime, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

type Category = 'subscription' | 'invoice' | 'account' | 'registration';

type AuditRow = {
    id: string;
    category: Category;
    category_label: string;
    actor: string;
    title: string;
    description: string;
    status: string;
    href: string | null;
    timestamp: string | null;
};

type Props = {
    logs: AuditRow[];
    filters: {
        period: string;
        from: string;
        to: string;
    };
    summary: {
        total: number;
        subscription: number;
        invoice: number;
        account: number;
        registration: number;
    };
};

const categoryMeta: Record<Category, { icon: typeof History; className: string }> = {
    subscription: {
        icon: CreditCard,
        className: 'border-primary/25 bg-primary/10 text-primary',
    },
    invoice: {
        icon: ReceiptText,
        className: 'border-primary/25 bg-primary/5 text-primary',
    },
    account: {
        icon: UserX,
        className: 'border-destructive/30 bg-destructive/10 text-destructive',
    },
    registration: {
        icon: UserPlus,
        className: 'border-border bg-muted/50 text-foreground',
    },
};

const columns: ColumnDef<AuditRow>[] = [
    {
        accessorKey: 'category_label',
        header: 'Kategori',
        cell: ({ row }) => {
            const meta = categoryMeta[row.original.category] ?? categoryMeta.subscription;
            const Icon = meta.icon;
            return (
                <Badge
                    variant="outline"
                    className={cn(
                        'h-6 gap-1 rounded-lg border px-2 text-[10px] font-semibold whitespace-nowrap',
                        meta.className,
                    )}
                >
                    <Icon className="size-3" />
                    {row.original.category_label}
                </Badge>
            );
        },
    },
    {
        accessorKey: 'title',
        header: 'Aktivitas',
        cell: ({ row }) => {
            const log = row.original;
            return (
                <div className="min-w-[220px] space-y-0.5">
                    {log.href ? (
                        <Link
                            href={log.href}
                            className="inline-flex items-center gap-1 text-xs font-semibold hover:text-primary hover:underline"
                        >
                            {log.title}
                            <ArrowUpRight className="size-3 opacity-60" />
                        </Link>
                    ) : (
                        <p className="text-xs font-semibold">{log.title}</p>
                    )}
                    <p className="text-[11px] text-muted-foreground">{log.description}</p>
                </div>
            );
        },
    },
    {
        accessorKey: 'actor',
        header: 'Oleh',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground">{row.original.actor}</span>
        ),
    },
    {
        accessorKey: 'timestamp',
        header: 'Waktu',
        cell: ({ row }) => (
            <span className="text-xs text-muted-foreground tabular-nums">
                {row.original.timestamp ? formatDateTime(row.original.timestamp) : '-'}
            </span>
        ),
    },
];

export default function AdminAuditLogsIndex({ logs, filters, summary }: Props) {
    const [categoryFilter, setCategoryFilter] = useState<'all' | Category>('all');
    const [viewMode, setViewMode] = useState<'timeline' | 'table'>('timeline');
    const [search, setSearch] = useState('');

    const filteredLogs = useMemo(() => {
        const q = search.trim().toLowerCase();
        return logs.filter((log) => {
            if (categoryFilter !== 'all' && log.category !== categoryFilter) return false;
            if (
                q &&
                !log.title.toLowerCase().includes(q) &&
                !log.description.toLowerCase().includes(q) &&
                !log.actor.toLowerCase().includes(q)
            ) {
                return false;
            }
            return true;
        });
    }, [logs, categoryFilter, search]);

    const applyPeriod = (next: { period: string; from?: string; to?: string }) => {
        router.get(
            '/admin/audit-logs',
            {
                period: next.period !== 'all' ? next.period : undefined,
                from: next.period === 'custom' && next.from ? next.from : undefined,
                to: next.period === 'custom' && next.to ? next.to : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Log Aktivitas Admin" />
            <div className="space-y-4">
                <TenantPageHeader
                    icon={History}
                    title="Log Aktivitas Admin"
                    description="Jejak terpadu perubahan langganan, invoice platform, akun nonaktif, dan registrasi baru."
                    action={
                        <PeriodFilterButton
                            period={filters.period || 'all'}
                            from={filters.from || ''}
                            to={filters.to || ''}
                            includeAll
                            onApply={applyPeriod}
                        />
                    }
                />

                {/* 5-Column Clickable KPI Strip */}
                <div className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card sm:grid-cols-3 lg:grid-cols-5">
                    {[
                        {
                            key: 'all' as const,
                            label: 'Total Aktivitas',
                            value: summary.total,
                            icon: History,
                        },
                        {
                            key: 'subscription' as const,
                            label: 'Langganan',
                            value: summary.subscription,
                            icon: CreditCard,
                        },
                        {
                            key: 'invoice' as const,
                            label: 'Invoice',
                            value: summary.invoice,
                            icon: ReceiptText,
                        },
                        {
                            key: 'account' as const,
                            label: 'Akun Nonaktif',
                            value: summary.account,
                            icon: UserX,
                        },
                        {
                            key: 'registration' as const,
                            label: 'Registrasi Baru',
                            value: summary.registration,
                            icon: UserPlus,
                        },
                    ].map((item) => {
                        const Icon = item.icon;
                        const active = categoryFilter === item.key;
                        return (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => setCategoryFilter(item.key)}
                                className={cn(
                                    'flex flex-col items-start gap-1 border-b border-r px-4 py-3 text-left transition-colors hover:bg-muted/40 lg:border-b-0',
                                    active && 'bg-primary/5 ring-1 ring-inset ring-primary/30',
                                )}
                            >
                                <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                    <Icon className="size-3.5 text-primary" />
                                    {item.label}
                                </span>
                                <span className="text-xl font-bold tabular-nums">
                                    {formatNumber(item.value)}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Controls + Content */}
                <div className="overflow-hidden rounded-xl border bg-card">
                    <div className="flex flex-col gap-3 border-b bg-muted/20 p-3 lg:flex-row lg:items-center lg:justify-between">
                        <Tabs
                            value={categoryFilter}
                            onValueChange={(v) => setCategoryFilter(v as 'all' | Category)}
                        >
                            <TabsList className="h-auto w-fit flex-wrap gap-1 rounded-xl bg-muted/60 p-1">
                                <TabsTrigger
                                    value="all"
                                    className="rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    Semua ({summary.total})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="subscription"
                                    className="rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    Langganan ({summary.subscription})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="invoice"
                                    className="rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    Invoice ({summary.invoice})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="account"
                                    className="rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    Akun ({summary.account})
                                </TabsTrigger>
                                <TabsTrigger
                                    value="registration"
                                    className="rounded-lg px-2.5 py-1.5 text-xs data-[state=active]:bg-background"
                                >
                                    Registrasi ({summary.registration})
                                </TabsTrigger>
                            </TabsList>
                        </Tabs>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative w-full sm:w-56">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari aktivitas atau aktor..."
                                    className="h-9 rounded-lg pl-8 text-xs"
                                />
                            </div>
                            <div className="flex items-center gap-1 rounded-xl border bg-background p-1">
                                <Button
                                    size="sm"
                                    variant={viewMode === 'timeline' ? 'secondary' : 'ghost'}
                                    className="h-7 gap-1 rounded-lg px-2.5 text-xs"
                                    onClick={() => setViewMode('timeline')}
                                >
                                    <Clock className="size-3.5" />
                                    Linimasa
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
                    </div>

                    {filteredLogs.length === 0 ? (
                        <div className="p-6">
                            <TenantEmptyState
                                icon={History}
                                title="Belum ada aktivitas"
                                description="Tidak ditemukan jejak aktivitas yang sesuai dengan filter saat ini."
                            />
                        </div>
                    ) : viewMode === 'timeline' ? (
                        <div className="divide-y">
                            {filteredLogs.map((log) => {
                                const meta = categoryMeta[log.category] ?? categoryMeta.subscription;
                                const Icon = meta.icon;
                                return (
                                    <div
                                        key={log.id}
                                        className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-muted/20 sm:flex-row sm:items-center sm:justify-between"
                                    >
                                        <div className="flex items-start gap-3">
                                            <div
                                                className={cn(
                                                    'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border',
                                                    meta.className,
                                                )}
                                            >
                                                <Icon className="size-4" />
                                            </div>
                                            <div className="min-w-0 space-y-0.5">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {log.href ? (
                                                        <Link
                                                            href={log.href}
                                                            className="inline-flex items-center gap-1 text-xs font-bold hover:text-primary hover:underline"
                                                        >
                                                            {log.title}
                                                            <ArrowUpRight className="size-3 opacity-60" />
                                                        </Link>
                                                    ) : (
                                                        <span className="text-xs font-bold">
                                                            {log.title}
                                                        </span>
                                                    )}
                                                    <Badge
                                                        variant="outline"
                                                        className="h-4 rounded px-1.5 text-[9px] font-medium"
                                                    >
                                                        {log.category_label}
                                                    </Badge>
                                                </div>
                                                <p className="text-xs text-muted-foreground">
                                                    {log.description}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="shrink-0 pl-11 text-left sm:pl-0 sm:text-right">
                                            <p className="text-[11px] font-medium">{log.actor}</p>
                                            <p className="text-[10px] text-muted-foreground tabular-nums">
                                                {log.timestamp ? formatDateTime(log.timestamp) : '-'}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="p-3">
                            <DataTable
                                columns={columns}
                                data={filteredLogs}
                                hideToolbar
                                pageSize={15}
                            />
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
