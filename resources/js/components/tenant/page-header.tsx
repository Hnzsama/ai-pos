import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';

export function TenantPageHeader({
    title,
    description,
    icon: Icon,
    action,
}: {
    title: string;
    description?: string;
    icon?: LucideIcon;
    action?: ReactNode;
}) {
    return (
        <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
                {Icon && (
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="size-4" />
                    </div>
                )}
                <div className="min-w-0">
                    <h1 className="truncate text-base font-bold tracking-tight sm:text-xl">
                        {title}
                    </h1>
                    {description && (
                        <p className="truncate text-xs text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
            </div>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
}

export function TenantEmptyState({
    icon: Icon,
    title,
    description,
    action,
}: {
    icon: LucideIcon;
    title: string;
    description: string;
    action?: ReactNode;
}) {
    return (
        <Card className="border-dashed py-0 shadow-none">
            <CardContent className="flex flex-col items-center justify-center px-4 py-8 text-center">
                <div className="mb-2.5 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Icon className="size-5" />
                </div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="mt-0.5 max-w-xs text-xs text-muted-foreground">
                    {description}
                </p>
                {action && <div className="mt-3.5">{action}</div>}
            </CardContent>
        </Card>
    );
}
