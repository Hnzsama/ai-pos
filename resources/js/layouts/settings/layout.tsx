import { Link } from '@inertiajs/react';
import { Palette, Shield, User as UserIcon } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { TenantPageHeader } from '@/components/tenant/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { NavItem } from '@/types';

const sidebarNavItems: NavItem[] = [
    {
        title: 'Profil',
        href: edit(),
        icon: UserIcon,
    },
    {
        title: 'Keamanan',
        href: editSecurity(),
        icon: Shield,
    },
    {
        title: 'Tampilan',
        href: editAppearance(),
        icon: Palette,
    },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <div className="space-y-4">
            <TenantPageHeader
                icon={UserIcon}
                title="Pengaturan Akun"
                description="Kelola profil, password, keamanan, dan tema aplikasi."
            />

            <div className="grid grid-cols-3 gap-1.5 rounded-xl border bg-card p-1 sm:w-fit sm:min-w-[340px]">
                {sidebarNavItems.map((item, index) => {
                    const active = isCurrentOrParentUrl(item.href);
                    return (
                        <Button
                            key={`${toUrl(item.href)}-${index}`}
                            size="sm"
                            variant="ghost"
                            asChild
                            className={cn(
                                'h-9 justify-center gap-1.5 rounded-lg px-3 text-xs',
                                active
                                    ? 'bg-primary/10 font-semibold text-primary hover:bg-primary/10 hover:text-primary'
                                    : 'text-muted-foreground',
                            )}
                        >
                            <Link href={item.href}>
                                {item.icon && <item.icon className="size-3.5" />}
                                <span>{item.title}</span>
                            </Link>
                        </Button>
                    );
                })}
            </div>

            <Card className="gap-0 py-0 shadow-none">
                <CardContent className="p-4 sm:p-5">
                    <section className="max-w-xl space-y-8">{children}</section>
                </CardContent>
            </Card>
        </div>
    );
}
