import { Link, usePage } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import {
    ArrowRight,
    BookOpen,
    ChevronRight,
    Crown,
    HelpCircle,
    Home,
    Menu,
    MessageCircle,
    MessageSquareQuote,
    ReceiptText,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { dashboard, login, register } from '@/routes';
import type { User } from '@/types/auth';

type MenuItem = {
    label: string;
    description: string;
    href: string;
    icon: LucideIcon;
};

const mainItems: MenuItem[] = [
    {
        label: 'Beranda',
        description: 'Ringkasan platform Inventrack',
        href: '/',
        icon: Home,
    },
    {
        label: 'Fitur',
        description: 'POS, AI Scan & Supplier',
        href: '/fitur',
        icon: Sparkles,
    },
    {
        label: 'Ulasan',
        description: 'Testimoni toko & distributor',
        href: '/ulasan',
        icon: MessageSquareQuote,
    },
    {
        label: 'Paket & Harga',
        description: 'Pilihan paket gratis hingga AI',
        href: '/paket',
        icon: Crown,
    },
    {
        label: 'FAQ',
        description: 'Pertanyaan yang sering diajukan',
        href: '/faq',
        icon: HelpCircle,
    },
];

const supportItems: MenuItem[] = [
    {
        label: 'Panduan Pengguna',
        description: 'Panduan per menu & akun demo',
        href: '/panduan',
        icon: BookOpen,
    },
    {
        label: 'Kontak',
        description: 'Hubungi tim via WhatsApp',
        href: '/kontak',
        icon: MessageCircle,
    },
    {
        label: 'Kebijakan Privasi',
        description: 'Cara kami melindungi data Anda',
        href: '/privasi',
        icon: ShieldCheck,
    },
    {
        label: 'Verifikasi Invoice',
        description: 'Cek keaslian invoice PO',
        href: '/invoice/verify',
        icon: ReceiptText,
    },
];

export function PublicMobileMenu({
    triggerClassName = 'lg:hidden',
}: {
    triggerClassName?: string;
}) {
    const page = usePage<{ auth: { user: User | null } }>();
    const { auth } = page.props;
    const currentUrl = page.url.split('?')[0];

    const isActive = (href: string): boolean => {
        if (href === '/') return currentUrl === '/';
        return currentUrl === href || currentUrl.startsWith(`${href}/`);
    };

    const renderGroup = (label: string, items: MenuItem[]) => (
        <div className="space-y-1.5">
            <p className="px-2.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {label}
            </p>
            <div className="space-y-1">
                {items.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);

                    return (
                        <SheetClose asChild key={item.href}>
                            <Link
                                href={item.href}
                                className={cn(
                                    'group flex min-h-12 items-center gap-3 rounded-xl px-2.5 py-2 transition-colors',
                                    active
                                        ? 'bg-primary/10 text-primary'
                                        : 'text-foreground hover:bg-muted/70',
                                )}
                            >
                                <div
                                    className={cn(
                                        'flex size-9 shrink-0 items-center justify-center rounded-lg border transition-colors',
                                        active
                                            ? 'border-primary/20 bg-primary/15 text-primary'
                                            : 'border-border/60 bg-muted/40 text-muted-foreground group-hover:text-foreground',
                                    )}
                                >
                                    <Icon className="size-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p
                                        className={cn(
                                            'truncate text-sm leading-tight',
                                            active ? 'font-semibold text-primary' : 'font-medium',
                                        )}
                                    >
                                        {item.label}
                                    </p>
                                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                        {item.description}
                                    </p>
                                </div>
                                <ChevronRight
                                    className={cn(
                                        'size-4 shrink-0 transition-transform group-hover:translate-x-0.5',
                                        active ? 'text-primary' : 'text-muted-foreground/50',
                                    )}
                                />
                            </Link>
                        </SheetClose>
                    );
                })}
            </div>
        </div>
    );

    return (
        <Sheet>
            <SheetTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className={cn('size-9 rounded-lg', triggerClassName)}
                    aria-label="Buka menu navigasi"
                >
                    <Menu className="size-5" />
                </Button>
            </SheetTrigger>
            <SheetContent
                side="right"
                className="flex w-[86vw] max-w-xs flex-col gap-0 p-0"
            >
                {/* Header */}
                <SheetHeader className="border-b px-4 py-4 pr-12 text-left">
                    <div className="flex items-center gap-2.5">
                        <img
                            src="/favicon.svg"
                            alt="Inventrack"
                            className="size-9 shrink-0 rounded-xl object-cover shadow-sm"
                        />
                        <div className="min-w-0">
                            <SheetTitle className="truncate text-base font-bold leading-tight tracking-tight">
                                Inventrack
                            </SheetTitle>
                            <SheetDescription className="truncate text-[11px] text-muted-foreground">
                                Toko &amp; Supplier Platform
                            </SheetDescription>
                        </div>
                    </div>
                </SheetHeader>

                {/* Scrollable Nav */}
                <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
                    {renderGroup('Navigasi', mainItems)}
                    <Separator />
                    {renderGroup('Bantuan & Lainnya', supportItems)}
                </div>

                {/* Sticky Bottom CTA */}
                <div className="mt-auto space-y-2.5 border-t bg-muted/20 p-4">
                    {auth.user ? (
                        <SheetClose asChild>
                            <Button
                                asChild
                                className="h-11 w-full rounded-xl bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
                            >
                                <Link href={dashboard()}>
                                    Buka Dashboard
                                    <ArrowRight className="ml-1.5 size-4" />
                                </Link>
                            </Button>
                        </SheetClose>
                    ) : (
                        <div className="flex flex-col gap-2">
                            <SheetClose asChild>
                                <Button
                                    asChild
                                    variant="outline"
                                    className="h-11 w-full rounded-xl font-medium"
                                >
                                    <Link href={login()}>Masuk</Link>
                                </Button>
                            </SheetClose>
                            <SheetClose asChild>
                                <Button
                                    asChild
                                    className="h-11 w-full rounded-xl bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
                                >
                                    <Link href={register()}>
                                        Daftar Toko / Supplier
                                        <ArrowRight className="ml-1.5 size-4" />
                                    </Link>
                                </Button>
                            </SheetClose>
                        </div>
                    )}
                    <p className="text-center text-[10px] text-muted-foreground">
                        Kasir POS • AI Stock Scan • Ekosistem Supplier
                    </p>
                </div>
            </SheetContent>
        </Sheet>
    );
}
