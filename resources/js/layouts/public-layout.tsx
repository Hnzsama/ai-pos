import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, CreditCard, Menu, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { dashboard, login, register } from '@/routes';
import type { User } from '@/types/auth';

const navLinks = [
    { label: 'Fitur', href: '/fitur' },
    { label: 'Ulasan', href: '/ulasan' },
    { label: 'Paket & Harga', href: '/paket' },
    { label: 'FAQ', href: '/faq' },
    { label: 'Panduan', href: '/panduan' },
    { label: 'Kontak', href: '/kontak' },
];

export default function PublicLayout({
    children,
    subtitle = 'Toko & Supplier Platform',
}: {
    children: ReactNode;
    subtitle?: string;
}) {
    const page = usePage<{ auth: { user: User | null } }>();
    const { auth } = page.props;
    const currentUrl = page.url.split('?')[0];

    const isActive = (href: string): boolean => currentUrl === href || currentUrl.startsWith(`${href}/`);

    return (
        <div className="min-h-screen bg-background text-foreground">
            {/* Sticky Header */}
            <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
                <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:h-16 sm:px-6">
                    <Link href="/" className="flex shrink-0 items-center gap-2.5">
                        <img
                            src="/favicon.svg"
                            alt="Inventrack"
                            className="size-8 rounded-xl object-cover shadow-sm sm:size-9"
                        />
                        <div className="flex flex-col leading-none">
                            <span className="whitespace-nowrap text-sm font-bold tracking-tight sm:text-base">
                                Inventrack
                            </span>
                            <span className="hidden text-[10px] text-muted-foreground sm:block">
                                {subtitle}
                            </span>
                        </div>
                    </Link>

                    <nav className="hidden items-center gap-0.5 lg:flex">
                        {navLinks.map((item) => (
                            <Button
                                key={item.href}
                                asChild
                                variant="ghost"
                                size="sm"
                                className={cn(
                                    'text-muted-foreground hover:text-foreground',
                                    isActive(item.href) && 'bg-primary/10 font-semibold text-primary hover:bg-primary/15 hover:text-primary',
                                )}
                            >
                                <Link href={item.href}>{item.label}</Link>
                            </Button>
                        ))}
                    </nav>

                    <div className="flex items-center gap-1.5 sm:gap-2">
                        <ThemeToggle />

                        {auth.user ? (
                            <Button asChild size="sm" className="h-9 rounded-lg px-3 sm:h-10 sm:px-4">
                                <Link href={dashboard()}>
                                    Dashboard
                                    <ArrowRight className="ml-1 size-3.5" />
                                </Link>
                            </Button>
                        ) : (
                            <>
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="sm"
                                    className="hidden h-10 sm:inline-flex"
                                >
                                    <Link href={login()}>Masuk</Link>
                                </Button>
                                <Button
                                    asChild
                                    size="sm"
                                    className="h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90 sm:h-10 sm:px-4 sm:text-sm"
                                >
                                    <Link href={register()}>Daftar Gratis</Link>
                                </Button>
                            </>
                        )}

                        <Sheet>
                            <SheetTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-9 rounded-lg lg:hidden"
                                    aria-label="Buka menu navigasi"
                                >
                                    <Menu className="size-5" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="right" className="w-72">
                                <SheetHeader className="text-left">
                                    <SheetTitle className="flex items-center gap-2">
                                        <img
                                            src="/favicon.svg"
                                            alt="Inventrack"
                                            className="size-7 rounded-lg object-cover"
                                        />
                                        Inventrack
                                    </SheetTitle>
                                </SheetHeader>
                                <div className="mt-6 flex flex-col gap-1 px-4">
                                    <Button
                                        asChild
                                        variant="ghost"
                                        className="h-11 justify-start rounded-lg text-sm"
                                    >
                                        <Link href="/">Beranda</Link>
                                    </Button>
                                    {navLinks.map((item) => (
                                        <Button
                                            key={item.href}
                                            asChild
                                            variant="ghost"
                                            className={cn(
                                                'h-11 justify-start rounded-lg text-sm',
                                                isActive(item.href) && 'bg-primary/10 font-semibold text-primary',
                                            )}
                                        >
                                            <Link href={item.href}>{item.label}</Link>
                                        </Button>
                                    ))}
                                    <Button
                                        asChild
                                        variant="ghost"
                                        className="h-11 justify-start rounded-lg text-sm"
                                    >
                                        <Link href="/invoice/verify">Verifikasi Invoice</Link>
                                    </Button>
                                </div>
                            </SheetContent>
                        </Sheet>
                    </div>
                </div>
            </header>

            <main>{children}</main>

            {/* Footer */}
            <footer className="mt-16 border-t bg-muted/20">
                <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                    <div className="grid grid-cols-2 gap-8 md:grid-cols-12 md:gap-10">
                        <div className="col-span-2 space-y-4 md:col-span-5">
                            <Link href="/" className="inline-flex items-center gap-2.5">
                                <img
                                    src="/favicon.svg"
                                    alt="Inventrack"
                                    className="size-9 rounded-xl object-cover shadow-sm"
                                />
                                <div className="flex flex-col leading-none">
                                    <span className="text-base font-bold tracking-tight">
                                        Inventrack
                                    </span>
                                    <span className="text-[11px] text-muted-foreground">
                                        Toko &amp; Supplier Platform
                                    </span>
                                </div>
                            </Link>
                            <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                                Platform kasir POS, manajemen stok AI Camera, dan ekosistem supplier grosir untuk UMKM Indonesia.
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                    variant="secondary"
                                    className="h-6 gap-1.5 rounded-md bg-primary/10 px-2.5 text-[11px] font-medium text-primary"
                                >
                                    <ShieldCheck className="size-3.5" />
                                    Isolasi Multi-Tenant
                                </Badge>
                                <Badge
                                    variant="secondary"
                                    className="h-6 gap-1.5 rounded-md px-2.5 text-[11px] font-medium text-muted-foreground"
                                >
                                    <CreditCard className="size-3.5" />
                                    Midtrans Ready
                                </Badge>
                            </div>
                        </div>

                        <div className="space-y-3 text-xs md:col-span-2">
                            <p className="font-semibold text-foreground">Halaman</p>
                            <ul className="space-y-2 text-muted-foreground">
                                <li><Link href="/fitur" className="hover:text-foreground">Fitur</Link></li>
                                <li><Link href="/ulasan" className="hover:text-foreground">Ulasan</Link></li>
                                <li><Link href="/paket" className="hover:text-foreground">Paket &amp; Harga</Link></li>
                                <li><Link href="/faq" className="hover:text-foreground">FAQ</Link></li>
                            </ul>
                        </div>

                        <div className="space-y-3 text-xs md:col-span-3">
                            <p className="font-semibold text-foreground">Dukungan</p>
                            <ul className="space-y-2 text-muted-foreground">
                                <li><Link href="/panduan" className="hover:text-foreground">Panduan Pengguna</Link></li>
                                <li><Link href="/kontak" className="hover:text-foreground">Hubungi Kami</Link></li>
                                <li><Link href="/invoice/verify" className="hover:text-foreground">Verifikasi Invoice</Link></li>
                            </ul>
                        </div>

                        <div className="col-span-2 space-y-3 text-xs md:col-span-2">
                            <p className="font-semibold text-foreground">Akun</p>
                            <ul className="space-y-2 text-muted-foreground">
                                {auth.user ? (
                                    <li>
                                        <Link href={dashboard()} className="hover:text-foreground">
                                            Dashboard
                                        </Link>
                                    </li>
                                ) : (
                                    <>
                                        <li><Link href={login()} className="hover:text-foreground">Masuk</Link></li>
                                        <li><Link href={register()} className="hover:text-foreground">Daftar Gratis</Link></li>
                                    </>
                                )}
                            </ul>
                        </div>
                    </div>

                    <div className="mt-10 border-t pt-6 text-center text-xs text-muted-foreground sm:flex sm:items-center sm:justify-between sm:text-left">
                        <p>© {new Date().getFullYear()} Inventrack. Hak cipta dilindungi.</p>
                        <p className="mt-2 sm:mt-0">Kasir POS • AI Stock Scan • Ekosistem Supplier</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
