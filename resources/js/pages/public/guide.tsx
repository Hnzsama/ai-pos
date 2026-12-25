import { Head, Link, usePage } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import {
    ArrowLeft,
    ArrowRight,
    BarChart3,
    Bell,
    BookOpen,
    Camera,
    Check,
    ClipboardCheck,
    ClipboardList,
    Copy,
    CreditCard,
    Crown,
    History,
    KeyRound,
    LayoutDashboard,
    LayoutGrid,
    Lightbulb,
    Megaphone,
    Package,
    Receipt,
    ReceiptText,
    ScanLine,
    Search,
    Server,
    Settings,
    ShieldCheck,
    ShoppingCart,
    Store,
    Tag,
    Truck,
    Users,
    Wallet,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ThemeToggle } from '@/components/theme-toggle';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { dashboard, login, register } from '@/routes';
import type { User } from '@/types/auth';

type GuideRole = 'tenant' | 'supplier' | 'admin';

type MenuGuide = {
    title: string;
    href: string;
    group: string;
    icon: LucideIcon;
    summary: string;
    steps: string[];
    tips?: string;
};

type DemoUser = {
    role: GuideRole;
    roleLabel: string;
    name: string;
    email: string;
    password: string;
    plan: string;
    note: string;
};

const demoUsers: DemoUser[] = [
    {
        role: 'admin',
        roleLabel: 'Super Admin',
        name: 'Super Admin Platform',
        email: 'admin@aipos.test',
        password: 'password',
        plan: 'Full Access',
        note: 'Kelola tenant, supplier, pengguna, langganan, invoice platform, paket AI, broadcast, dan status sistem.',
    },
    {
        role: 'tenant',
        roleLabel: 'Tenant Toko',
        name: 'Toko Berkah Jaya (Budi Santoso)',
        email: 'owner@berkahjaya.test',
        password: 'password',
        plan: 'Pro AI (150 scan/bln)',
        note: 'Data demo paling lengkap: produk, multi-satuan, transaksi POS, stok opname, pengeluaran, supplier, dan log AI.',
    },
    {
        role: 'tenant',
        roleLabel: 'Tenant Toko',
        name: 'Warung Maju Mandiri (Siti Aminah)',
        email: 'owner@majumandiri.test',
        password: 'password',
        plan: 'Free / Basic',
        note: 'Memiliki 1 invoice pending upgrade ke Pro AI — cocok untuk mencoba alur pembayaran langganan Midtrans.',
    },
    {
        role: 'tenant',
        roleLabel: 'Tenant Toko',
        name: 'Toko Nusantara Makmur (Rina Wijaya)',
        email: 'owner@nusantara.test',
        password: 'password',
        plan: 'Unlimited AI',
        note: 'Akses scan kamera AI tanpa batas untuk mencoba restok otomatis multi-barang.',
    },
    {
        role: 'supplier',
        roleLabel: 'Supplier Grosir',
        name: 'CV Sumber Pangan Nusantara',
        email: 'supplier1@pos.test',
        password: 'password',
        plan: 'Sembako',
        note: 'Memiliki 12 produk grosir lengkap (beras, minyak, gula, telur, mie) dan riwayat pesanan PO.',
    },
    {
        role: 'supplier',
        roleLabel: 'Supplier Grosir',
        name: 'PT Segar Mandiri Distribusi',
        email: 'supplier2@pos.test',
        password: 'password',
        plan: 'Minuman',
        note: 'Distributor minuman kemasan (air mineral, teh botol, kopi susu kaleng, jus).',
    },
    {
        role: 'supplier',
        roleLabel: 'Supplier Grosir',
        name: 'Toko Plastik & Kemasan Murni',
        email: 'supplier3@pos.test',
        password: 'password',
        plan: 'Kemasan',
        note: 'Menjual kantong kresek, cup plastik, lakban, paper lunch box, dan sedotan.',
    },
    {
        role: 'supplier',
        roleLabel: 'Supplier Grosir',
        name: 'UD Snack & Biskuit Jaya',
        email: 'supplier4@pos.test',
        password: 'password',
        plan: 'Snack',
        note: 'Grosir keripik, wafer, kacang panggang, dan biskuit kaleng.',
    },
    {
        role: 'supplier',
        roleLabel: 'Supplier Grosir',
        name: 'PT Bersih Kinclong Sejahtera',
        email: 'supplier5@pos.test',
        password: 'password',
        plan: 'Kebersihan',
        note: 'Grosir sabun cuci piring dan kebutuhan kebersihan rumah tangga.',
    },
];

const tenantGuides: MenuGuide[] = [
    {
        title: 'Beranda',
        href: '/tenant',
        group: 'Utama',
        icon: LayoutDashboard,
        summary: 'Ringkasan performa toko harian hingga rentang waktu tertentu: omzet, laba kotor, transaksi, dan peringatan stok kritikal.',
        steps: [
            'Pantau kartu KPI omzet, estimasi laba bersih, jumlah transaksi, dan stok menipis.',
            'Gunakan filter linimasa (Hari Ini, 7 Hari, 30 Hari, atau rentang kustom) untuk membandingkan tren.',
            'Klik shortcut pada peringatan stok kritikal untuk langsung melakukan restock atau pesan PO ke supplier.',
        ],
    },
    {
        title: 'Kasir POS',
        href: '/tenant/pos',
        group: 'Utama',
        icon: ShoppingCart,
        summary: 'Halaman transaksi kasir mobile-first untuk melayani penjualan barang maupun jasa, multi-satuan, diskon, pajak, dan cetak struk PDF.',
        steps: [
            'Cari atau ketuk produk/jasa untuk masuk ke keranjang belanja.',
            'Jika produk punya multi-satuan (misal ½ kg, ¼ kg, renceng, dus), pilih satuan jual langsung di item keranjang.',
            'Atur diskon (nominal/persen), nama pelanggan opsional, dan pilih metode bayar (Tunai, QRIS, Debit, Transfer).',
            'Konfirmasi pembayaran. Stok produk fisik otomatis terpotong dan tercatat di kartu stok.',
            'Setelah transaksi sukses, gunakan tombol cetak struk PDF (80mm thermal) atau buka tab Riwayat untuk transaksi sebelumnya.',
        ],
        tips: 'Satuan pecahan seperti ½ kg (×0.5) otomatis memotong 0.5 kg dari stok dasar. Item bertipe Jasa tidak memotong stok.',
    },
    {
        title: 'Stok & AI Scan',
        href: '/tenant/stock',
        group: 'Utama',
        icon: Camera,
        summary: 'Kelola barang masuk, barang keluar, riwayat kartu stok, serta pemindaian foto otomatis dengan AI Camera Recognition.',
        steps: [
            'Untuk input cepat dengan AI: pilih mode Stok Masuk / Stok Keluar, lalu ambil atau unggah foto barang.',
            'AI akan mendeteksi barang terhadap katalog toko. Periksa nama produk, qty, dan harga beli (HPP) di keranjang hasil scan.',
            'Untuk input manual: pilih produk, isi jumlah perubahan, harga beli, dan catatan alasan.',
            'Simpan mutasi. Sistem otomatis memperbarui stok dan menyimpan catatan lengkap di kartu stok.',
        ],
        tips: 'Fitur AI Camera membutuhkan paket aktif Pro AI atau Unlimited AI. Jika kuota habis, input manual tetap berjalan tanpa batas.',
    },
    {
        title: 'Produk & Jasa',
        href: '/tenant/products',
        group: 'Inventori',
        icon: Package,
        summary: 'Master katalog barang fisik dan layanan jasa toko lengkap dengan SKU, HPP, harga jual, batas minimum stok, dan multi-satuan jual.',
        steps: [
            'Klik Tambah Produk untuk mendaftarkan barang fisik (mengurangi stok) atau Jasa (tanpa stok).',
            'Pilih kategori, supplier default, satuan dasar (pcs, kg, sak, botol), HPP, harga jual, dan stok minimum.',
            'Tambahkan Multi-Satuan Jual jika barang dijual ecer & grosir (contoh: 1 renceng = 10 sachet, atau ½ kg = 0.5 kg).',
            'Gunakan filter kategori atau pencarian SKU/nama untuk memperbarui harga dan data produk dengan cepat.',
        ],
    },
    {
        title: 'Kategori & Satuan',
        href: '/tenant/categories',
        group: 'Inventori',
        icon: Tag,
        summary: 'Kelola pengelompokan kategori produk serta daftar satuan custom khusus toko di luar satuan bawaan sistem.',
        steps: [
            'Di tab Kategori: tambah, ubah, atau hapus kategori barang/jasa agar kasir dan laporan rapi.',
            'Di tab Satuan: lihat satuan bawaan atau tambahkan satuan khusus toko Anda (misal: ikat, tampah, kaleng besar).',
        ],
    },
    {
        title: 'Supplier & WA',
        href: '/tenant/suppliers',
        group: 'Inventori',
        icon: Truck,
        summary: 'Daftar supplier terdaftar di ekosistem Inventrack maupun supplier manual milik toko sendiri dengan integrasi pesan WhatsApp.',
        steps: [
            'Jelajahi supplier terdaftar untuk melihat katalog grosir, jarak pengiriman, dan ongkir otomatis.',
            'Jika supplier langganan belum terdaftar, klik Tambah Supplier Manual (nama, PIC, nomor WA, lokasi/alamat).',
            'Klik tombol Chat WA pada supplier untuk mengirim daftar pesanan cepat langsung ke WhatsApp PIC.',
        ],
    },
    {
        title: 'Pesanan PO',
        href: '/tenant/orders',
        group: 'Inventori',
        icon: ReceiptText,
        summary: 'Kelola Purchase Order (PO) ke supplier, pantau status pengiriman, cocokkan barang diterima ke stok toko, dan unduh invoice.',
        steps: [
            'Buat PO baru dari katalog supplier terdaftar, tentukan jumlah dan satuan kemasan (dus/pack/kg).',
            'Pantau status pesanan mulai dari Menunggu, Diproses, Dikirim, hingga Selesai.',
            'Saat barang tiba, klik Terima Barang lalu cocokkan setiap item ke produk toko yang sudah ada atau tandai sebagai barang baru.',
            'Konfirmasi jumlah isi per kemasan agar stok dasar toko bertambah akurat, dan unduh Invoice PO jika diperlukan.',
        ],
        tips: 'Pembelian melalui PO otomatis tercatat di menu Pengeluaran pada kategori khusus tetap "Pesanan PO".',
    },
    {
        title: 'Stok Opname',
        href: '/tenant/opname',
        group: 'Inventori',
        icon: ClipboardCheck,
        summary: 'Audit kesesuaian antara stok di sistem dengan stok fisik rak/gudang menggunakan alur Draft hingga Finalize.',
        steps: [
            'Buat sesi opname baru (opsional pilih kategori tertentu seperti Minuman atau Sembako).',
            'Masukkan jumlah stok fisik hasil hitung di lapangan dan isi alasan jika terdapat selisih.',
            'Periksa total nilai selisih (kerugian/surplus) sebelum menekan tombol Finalisasi.',
            'Setelah difinalisasi, stok sistem otomatis disesuaikan dan tercatat permanen di kartu stok.',
        ],
    },
    {
        title: 'Pengeluaran',
        href: '/tenant/expenses',
        group: 'Keuangan',
        icon: Receipt,
        summary: 'Catat biaya operasional toko (listrik, kemasan, gaji, sewa, transportasi) serta pantau pengeluaran otomatis dari Pesanan PO.',
        steps: [
            'Klik Tambah Pengeluaran, pilih kategori biaya, isi judul, nominal, tanggal, dan catatan.',
            'Kelola kategori biaya custom Anda. Kategori bawaan "Pesanan PO" bersifat tetap agar pembukuan PO konsisten.',
            'Filter berdasarkan periode atau kategori untuk meninjau beban operasional toko.',
        ],
    },
    {
        title: 'Laporan',
        href: '/tenant/reports',
        group: 'Keuangan',
        icon: BarChart3,
        summary: 'Laporan Laba Rugi, margin per produk, metode pembayaran, tren harian, pengeluaran, dan export CSV.',
        steps: [
            'Pilih rentang periode laporan (Hari Ini, 7 Hari, 30 Hari, Bulan Ini, atau rentang kustom).',
            'Periksa ringkasan Omzet, HPP, Laba Kotor, Total Pengeluaran, dan Laba Bersih.',
            'Buka tab rincian produk untuk melihat barang paling laris dan margin tertipis.',
            'Klik Export CSV untuk mengunduh laporan ke Excel/spreadsheet.',
        ],
    },
    {
        title: 'Notifikasi',
        href: '/tenant/notifications',
        group: 'Sistem',
        icon: Bell,
        summary: 'Pusat peringatan stok kritikal, pembaruan pesanan PO, informasi tagihan, serta pengumuman broadcast dari admin.',
        steps: [
            'Cek notifikasi bertanda belum dibaca (ditunjukkan oleh badge angka di sidebar).',
            'Tindak lanjuti alert stok kritikal dengan klik tombol Restock atau pesan ke supplier.',
            'Tandai notifikasi telah dibaca agar daftar tetap rapi.',
        ],
    },
    {
        title: 'Tagihan',
        href: '/tenant/invoices',
        group: 'Sistem',
        icon: ReceiptText,
        summary: 'Riwayat tagihan langganan platform dan akses cepat untuk menyelesaikan pembayaran maupun mengunduh invoice PDF.',
        steps: [
            'Lihat daftar tagihan berstatus Pending, Lunas, atau Kedaluwarsa.',
            'Untuk tagihan Pending, klik Bayar untuk langsung diarahkan ke halaman pembayaran QRIS / Virtual Account.',
            'Klik Unduh Invoice pada tagihan yang sudah lunas.',
        ],
    },
    {
        title: 'Langganan AI',
        href: '/tenant/subscription',
        group: 'Sistem',
        icon: Crown,
        summary: 'Bandingkan paket AI Camera (Free/Basic, Pro AI, Unlimited AI), pantau sisa kuota scan, dan bayar langsung via Midtrans Core API.',
        steps: [
            'Pantau status paket aktif, masa berlaku, dan sisa kuota scan AI bulan berjalan.',
            'Pilih paket yang diinginkan, lalu pilih metode pembayaran aktif (QRIS atau Virtual Account bank).',
            'Biaya admin langsung terhitung transparan sebelum Anda membuat tagihan.',
            'Pada halaman pembayaran, scan QRIS atau salin nomor VA langsung di halaman tanpa redirect. Paket aktif otomatis setelah terverifikasi.',
        ],
        tips: 'Anda dapat mengganti metode pembayaran atau membatalkan tagihan pending kapan saja langsung dari halaman pembayaran.',
    },
    {
        title: 'Pengaturan Toko',
        href: '/tenant/settings/store',
        group: 'Sistem',
        icon: Settings,
        summary: 'Ubah identitas toko, alamat, titik koordinat peta (untuk hitung ongkir PO), tarif pajak default, dan footer struk.',
        steps: [
            'Perbarui nama toko, nama pemilik, nomor telepon/WA, dan alamat lengkap.',
            'Tentukan titik lokasi toko di peta agar kalkulasi ongkir otomatis dari supplier akurat.',
            'Atur tarif pajak default (jika toko menggunakan PPN) dan pesan ucapan pada footer struk PDF.',
            'Klik Simpan Perubahan.',
        ],
    },
];

const supplierGuides: MenuGuide[] = [
    {
        title: 'Beranda',
        href: '/supplier',
        group: 'Utama',
        icon: LayoutGrid,
        summary: 'Ringkasan aktivitas grosir supplier: pesanan masuk terbaru, total omzet, piutang tempo, dan alert stok gudang menipis.',
        steps: [
            'Pantau metrik utama pesanan menunggu diproses, total penjualan, dan tagihan belum lunas.',
            'Periksa daftar pesanan terbaru dan stok menipis yang perlu segera ditambah.',
        ],
    },
    {
        title: 'Pesanan Masuk',
        href: '/supplier/orders',
        group: 'Utama',
        icon: ClipboardList,
        summary: 'Kelola seluruh Purchase Order (PO) dari toko langganan mulai dari konfirmasi, pengiriman, penagihan, hingga verifikasi pembayaran.',
        steps: [
            'Filter pesanan berdasarkan status (Menunggu, Diproses, Dikirim, Selesai, Dibatalkan).',
            'Buka detail pesanan untuk melihat daftar item, satuan kemasan, jarak pengiriman, dan kalkulasi ongkir otomatis.',
            'Perbarui status pesanan saat barang dikemas dan dikirim ke toko tujuan.',
            'Cetak atau bagikan invoice resmi lengkap dengan kode QR verifikasi publik.',
        ],
    },
    {
        title: 'Katalog Grosir',
        href: '/supplier/catalog',
        group: 'Usaha',
        icon: Package,
        summary: 'Kelola produk grosir yang bisa dipesan oleh toko langganan lengkap dengan harga grosir, MOQ, stok gudang, dan multi-satuan kemasan.',
        steps: [
            'Klik Tambah Produk untuk mengisi nama barang, SKU, kategori, harga grosir, minimal order (MOQ), dan stok gudang.',
            'Tambahkan informasi multi-satuan kemasan & isi per kemasan (contoh: 1 dus isi 12 botol atau 1 pack isi 20 pcs) agar toko mudah menghitung konversi stok.',
            'Perbarui harga atau nonaktifkan produk sementara jika sedang kosong.',
        ],
    },
    {
        title: 'Kategori & Satuan',
        href: '/supplier/categories',
        group: 'Usaha',
        icon: Tag,
        summary: 'Atur kategori produk grosir dan satuan custom untuk mempermudah toko mencari barang di katalog Anda.',
        steps: [
            'Tambahkan kategori sesuai lini distribusi (misal: Sembako, Minuman, Kemasan, Kebersihan).',
            'Kelola satuan jual grosir seperti dus, karton, bal, sak, box, atau pack.',
        ],
    },
    {
        title: 'Stok & AI Scan',
        href: '/supplier/stock-in',
        group: 'Usaha',
        icon: Camera,
        summary: 'Catat penambahan stok gudang secara manual maupun dengan pemindaian kamera AI (khusus paket Supplier Pro/Unlimited AI).',
        steps: [
            'Untuk input manual: pilih produk katalog, masukkan qty restok dan catatan.',
            'Untuk scan AI: unggah/ambil foto barang masuk, periksa hasil deteksi AI terhadap katalog grosir, lalu simpan.',
        ],
    },
    {
        title: 'Toko Langganan',
        href: '/supplier/stores',
        group: 'Usaha',
        icon: Store,
        summary: 'Daftar toko/tenant yang pernah bertransaksi atau didaftarkan manual sebagai pelanggan tetap beserta limit/riwayat tempo dan lokasi.',
        steps: [
            'Lihat daftar toko terdaftar yang memesan barang dari supplier Anda.',
            'Tambahkan toko manual (nama, kontak WA, alamat/lokasi) jika toko belum menggunakan Inventrack.',
            'Gunakan tombol WhatsApp untuk koordinasi jadwal pengiriman atau penagihan.',
        ],
    },
    {
        title: 'Tagihan & Tempo',
        href: '/supplier/invoices',
        group: 'Keuangan',
        icon: ReceiptText,
        summary: 'Pantau seluruh piutang toko, jadwal jatuh tempo pembayaran, serta status lunas setiap pesanan PO.',
        steps: [
            'Filter tagihan berdasarkan status (Belum Lunas, Jatuh Tempo, Lunas).',
            'Klik detail tagihan untuk melihat rincian subtotal barang, ongkir, dan jatuh tempo.',
            'Tandai lunas untuk pembayaran tunai/transfer manual, atau biarkan sistem memperbarui otomatis jika toko membayar via Midtrans.',
        ],
    },
    {
        title: 'Metode Pembayaran',
        href: '/supplier/payment-methods',
        group: 'Keuangan',
        icon: Wallet,
        summary: 'Aktifkan/nonaktifkan kanal pembayaran Midtrans milik supplier sendiri (VA bank, QRIS, e-wallet) untuk pembayaran pesanan PO toko.',
        steps: [
            'Pastikan Server Key & Client Key Midtrans sudah diisi di menu Profil Supplier.',
            'Jika belum dikonfigurasi, menu ini otomatis terkunci demi keamanan.',
            'Setelah aktif, pilih metode pembayaran yang ingin Anda tampilkan kepada toko serta atur biaya admin bila ada.',
        ],
        tips: 'Jangan lupa menyalin Payment Notification URL (webhook) dari halaman Profil Supplier ke dashboard Midtrans Anda.',
    },
    {
        title: 'Laporan',
        href: '/supplier/reports',
        group: 'Keuangan',
        icon: BarChart3,
        summary: 'Analisis penjualan grosir, performa produk terlaris, toko pelanggan terbesar, serta ringkasan piutang tempo.',
        steps: [
            'Pilih rentang periode laporan yang ingin dianalisis.',
            'Tinjau grafik tren penjualan, distribusi pembayaran, dan daftar toko dengan pembelian tertinggi.',
        ],
    },
    {
        title: 'Langganan AI',
        href: '/supplier/subscription',
        group: 'Sistem',
        icon: Crown,
        summary: 'Kelola paket AI Camera barang masuk gudang (Supplier Gratis, Supplier Pro AI, Supplier Unlimited AI) dan bayar via Midtrans Core API.',
        steps: [
            'Bandingkan kuota scan barang masuk bulanan di setiap paket supplier.',
            'Pilih paket dan metode pembayaran (QRIS / VA) langsung sebelum membuat tagihan.',
            'Selesaikan pembayaran di halaman pembayaran tanpa keluar dari Inventrack.',
        ],
    },
    {
        title: 'Profil Supplier',
        href: '/supplier/settings/profile',
        group: 'Sistem',
        icon: Settings,
        summary: 'Pengaturan profil usaha grosir, alamat & koordinat gudang (untuk ongkir OSRM), rekening bank, tarif ongkir per km, dan kunci Midtrans.',
        steps: [
            'Isi nama usaha, nama PIC, nomor WhatsApp, jenis supplier, dan informasi rekening bank.',
            'Tentukan titik lokasi gudang di peta dan atur tarif ongkir per kilometer.',
            'Opsional: masukkan Server Key & Client Key Midtrans milik Anda, lalu salin Payment Notification URL webhook ke dashboard Midtrans.',
        ],
    },
];

const adminGuides: MenuGuide[] = [
    {
        title: 'Dashboard',
        href: '/admin',
        group: 'Utama',
        icon: LayoutDashboard,
        summary: 'Pusat monitoring eksekutif platform Inventrack: MRR, total tenant, supplier, transaksi langganan, dan tren penggunaan AI.',
        steps: [
            'Gunakan filter linimasa (Hari Ini hingga rentang kustom atau Semua Waktu) di bagian atas dashboard.',
            'Pantau pertumbuhan tenant toko, supplier grosir, pendapatan platform, dan statistik scan AI.',
        ],
    },
    {
        title: 'Tenant Toko',
        href: '/admin/tenants',
        group: 'Utama',
        icon: Store,
        summary: 'Kelola seluruh toko yang terdaftar, pantau status paket aktif, produk, transaksi, dan aktif/nonaktifkan akun toko.',
        steps: [
            'Cari toko berdasarkan nama, pemilik, email, atau filter status langganan.',
            'Klik toko untuk membuka halaman detail lengkap: riwayat langganan, invoice, pengguna, dan log scan AI.',
        ],
    },
    {
        title: 'Supplier Grosir',
        href: '/admin/suppliers',
        group: 'Utama',
        icon: Truck,
        summary: 'Kelola seluruh akun distributor/supplier grosir, status paket AI, katalog produk, dan aktivitas pesanan PO.',
        steps: [
            'Pantau kartu ringkasan total supplier, aktif, dan berlangganan berbayar.',
            'Buka detail supplier untuk melihat langganan, invoice, profil bisnis, dan log AI.',
        ],
    },
    {
        title: 'Pengguna',
        href: '/admin/users',
        group: 'Utama',
        icon: Users,
        summary: 'Daftar terpadu seluruh user (Admin, Tenant, Supplier) beserta peran, status aktif, dan informasi detail pengguna.',
        steps: [
            'Filter pengguna berdasarkan peran (Admin, Tenant, Supplier) atau status akun.',
            'Klik pengguna untuk melihat detail profil, relasi toko/supplier, dan aktivitas terkait.',
        ],
    },
    {
        title: 'Langganan',
        href: '/admin/subscriptions',
        group: 'Langganan & Biaya',
        icon: CreditCard,
        summary: 'Monitor seluruh langganan Tenant dan Supplier, pemberian paket manual, pencabutan akses, dan cetak struk PDF.',
        steps: [
            'Filter berdasarkan periode, status (Aktif, Pending, Berakhir, Dibatalkan), atau tipe akun.',
            'Gunakan fitur Assign Manual jika perlu mengaktifkan paket langsung tanpa transaksi Midtrans.',
            'Klik tombol Struk untuk mengunduh bukti pembayaran PDF, atau detail untuk melihat metadata langganan.',
        ],
    },
    {
        title: 'Invoice Platform',
        href: '/admin/invoices',
        group: 'Langganan & Biaya',
        icon: ReceiptText,
        summary: 'Daftar seluruh tagihan langganan yang diterbitkan platform untuk tenant maupun supplier lengkap dengan status pembayaran Midtrans.',
        steps: [
            'Gunakan filter periode, status bayar, tipe akun, dan pencarian nomor invoice.',
            'Buka modal detail untuk melihat rincian nominal, biaya admin, metode bayar, dan Order ID Midtrans.',
            'Unduh invoice resmi PDF langsung dari tabel.',
        ],
    },
    {
        title: 'Laporan SaaS',
        href: '/admin/reports',
        group: 'Langganan & Biaya',
        icon: BarChart3,
        summary: 'Analitik pendapatan platform, grafik tren harian/bulanan, rincian per paket, metode bayar, serta export CSV.',
        steps: [
            'Atur filter linimasa dan tipe akun (Semua, Tenant, Supplier).',
            'Tinjau tab rincian pendapatan per paket, metode pembayaran, dan daftar transaksi.',
            'Klik Export CSV untuk mengunduh data laporan dengan format UTF-8 yang rapi dibuka di Excel.',
        ],
    },
    {
        title: 'Paket AI',
        href: '/admin/plans',
        group: 'Langganan & Biaya',
        icon: Crown,
        summary: 'Atur harga, durasi hari, kuota scan AI, dan daftar fitur untuk setiap paket Tenant maupun Supplier.',
        steps: [
            'Pilih tab Tenant atau Supplier untuk melihat paket masing-masing peran.',
            'Gunakan toggle tampilan Kartu atau Tabel sesuai kenyamanan.',
            'Tambah atau sunting paket, lalu pastikan status Aktif agar tampil di halaman langganan pengguna.',
        ],
    },
    {
        title: 'Metode Pembayaran',
        href: '/admin/payment-methods',
        group: 'Langganan & Biaya',
        icon: Wallet,
        summary: 'Konfigurasi metode pembayaran Midtrans Core API platform (QRIS, Virtual Account bank) beserta biaya admin tetap/persentase.',
        steps: [
            'Aktifkan metode pembayaran yang ingin ditampilkan ke tenant & supplier saat checkout langganan.',
            'Atur biaya admin (nominal tetap atau persentase) dan lihat simulasi langsung pada nominal Rp 100.000.',
            'Klik Simpan Perubahan ketika ada perubahan konfigurasi.',
        ],
    },
    {
        title: 'Pengumuman',
        href: '/admin/announcements',
        group: 'Sistem & Monitoring',
        icon: Megaphone,
        summary: 'Kirim notifikasi broadcast ke semua pengguna, khusus Tenant Toko, atau khusus Supplier Grosir dengan template cepat.',
        steps: [
            'Pilih target penerima (Semua, Tenant Toko, atau Supplier Grosir).',
            'Gunakan template cepat (Maintenance, Fitur Baru, Info Tagihan) atau tulis pesan kustom.',
            'Pratinjau tampilan notifikasi, konfirmasi kirim, lalu pantau tingkat baca (read-rate) dari riwayat broadcast.',
        ],
    },
    {
        title: 'Log Scan AI',
        href: '/admin/ai-logs',
        group: 'Sistem & Monitoring',
        icon: ScanLine,
        summary: 'Audit penggunaan fitur AI Camera Stock Recognition di seluruh platform, termasuk status sukses/gagal, waktu proses, dan sisa kuota.',
        steps: [
            'Filter log berdasarkan tipe akun (Tenant / Supplier) atau status pemrosesan AI.',
            'Buka tab Kuota Tenant dan Kuota Supplier untuk memantau pemakaian kuota bulanan tiap akun.',
            'Klik detail log untuk meninjau daftar item yang terdeteksi dan durasi proses dalam milidetik.',
        ],
    },
    {
        title: 'Log Aktivitas',
        href: '/admin/audit-logs',
        group: 'Sistem & Monitoring',
        icon: History,
        summary: 'Riwayat aktivitas penting platform: perubahan langganan, penerbitan invoice, penonaktifan akun, dan registrasi baru.',
        steps: [
            'Pilih kategori log atau rentang periode untuk melacak peristiwa spesifik.',
            'Beralih antara tampilan Linimasa (timeline) atau Tabel.',
        ],
    },
    {
        title: 'Status Sistem',
        href: '/admin/system',
        group: 'Sistem & Monitoring',
        icon: Server,
        summary: 'Pemeriksaan kesehatan infrastruktur secara real-time: database, konfigurasi Midtrans, AI Vision, storage, cache, dan antrean queue.',
        steps: [
            'Pastikan indikator Database, Cache/Session, dan Storage berstatus Sehat.',
            'Periksa status mode Midtrans (Sandbox / Production) dan provider AI Vision yang aktif.',
            'Monitor jumlah failed jobs jika ada antrean latar belakang yang bermasalah.',
        ],
    },
];

const guidesByRole: Record<GuideRole, MenuGuide[]> = {
    tenant: tenantGuides,
    supplier: supplierGuides,
    admin: adminGuides,
};

const roleMeta: Record<
    GuideRole,
    { label: string; badge: string; icon: LucideIcon; description: string }
> = {
    tenant: {
        label: 'Tenant / Toko',
        badge: '14 Menu',
        icon: Store,
        description:
            'Panduan operasional kasir POS, stok & AI scan, multi-satuan, pesanan PO ke supplier, opname, pengeluaran, hingga langganan.',
    },
    supplier: {
        label: 'Supplier Grosir',
        badge: '11 Menu',
        icon: Truck,
        description:
            'Panduan kelola pesanan PO masuk, katalog multi-satuan kemasan, stok gudang, tagihan tempo, ongkir jarak, dan Midtrans mandiri.',
    },
    admin: {
        label: 'Admin Platform',
        badge: '13 Menu',
        icon: ShieldCheck,
        description:
            'Panduan pengelolaan tenant, supplier, pengguna, langganan SaaS, invoice platform, paket AI, metode bayar, broadcast, dan kesehatan sistem.',
    },
};

export default function PublicGuidePage({ canonicalUrl }: { canonicalUrl?: string }) {
    const { auth } = usePage<{ auth: { user: User | null } }>().props;
    const [activeTab, setActiveTab] = useState<GuideRole>('tenant');
    const [searchQuery, setSearchQuery] = useState('');
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const copyText = async (value: string, key: string, label: string) => {
        try {
            await navigator.clipboard.writeText(value);
            setCopiedKey(key);
            toast.success(`${label} berhasil disalin`);
            window.setTimeout(() => setCopiedKey(null), 1600);
        } catch {
            toast.error('Gagal menyalin teks');
        }
    };

    const filteredGuides = useMemo(() => {
        const list = guidesByRole[activeTab];
        const q = searchQuery.trim().toLowerCase();
        if (!q) return list;

        return list.filter(
            (item) =>
                item.title.toLowerCase().includes(q) ||
                item.group.toLowerCase().includes(q) ||
                item.href.toLowerCase().includes(q) ||
                item.summary.toLowerCase().includes(q) ||
                item.steps.some((step) => step.toLowerCase().includes(q)),
        );
    }, [activeTab, searchQuery]);

    const groupedGuides = useMemo(() => {
        const groups = new Map<string, MenuGuide[]>();
        for (const item of filteredGuides) {
            const existing = groups.get(item.group) ?? [];
            existing.push(item);
            groups.set(item.group, existing);
        }
        return Array.from(groups.entries());
    }, [filteredGuides]);

    return (
        <>
            <Head title="Panduan Penggunaan & Akun Demo — Inventrack">
                <meta
                    name="description"
                    content="Panduan penggunaan lengkap per menu untuk Admin Platform, Tenant Toko, dan Supplier Grosir di Inventrack, beserta daftar akun demo untuk mencoba aplikasi."
                />
                {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
            </Head>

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
                                    Panduan Penggunaan
                                </span>
                            </div>
                        </Link>

                        <nav className="hidden items-center gap-1 md:flex">
                            <Button asChild variant="ghost" size="sm">
                                <a href="#akun-demo">Akun Demo</a>
                            </Button>
                            <Button asChild variant="ghost" size="sm">
                                <a href="#panduan-menu">Panduan Menu</a>
                            </Button>
                            <Button asChild variant="ghost" size="sm">
                                <Link href="/invoice/verify">Verifikasi Invoice</Link>
                            </Button>
                        </nav>

                        <div className="flex items-center gap-1.5 sm:gap-2">
                            <ThemeToggle />
                            {auth.user ? (
                                <Button asChild size="sm" className="h-9 rounded-lg px-3 sm:px-4">
                                    <Link href={dashboard()}>
                                        Dashboard
                                        <ArrowRight className="ml-1.5 size-3.5" />
                                    </Link>
                                </Button>
                            ) : (
                                <>
                                    <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                                        <Link href={login()}>Masuk</Link>
                                    </Button>
                                    <Button asChild size="sm" className="h-9 rounded-lg px-3 sm:px-4">
                                        <Link href={register()}>Daftar Gratis</Link>
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:space-y-12 sm:px-6 sm:py-12">
                    {/* Hero Section */}
                    <section className="space-y-5">
                        <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 text-muted-foreground">
                            <Link href="/">
                                <ArrowLeft className="mr-1.5 size-3.5" />
                                Kembali ke Beranda
                            </Link>
                        </Button>

                        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                            <div className="max-w-2xl space-y-3">
                                <Badge
                                    variant="secondary"
                                    className="gap-1.5 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                                >
                                    <BookOpen className="size-3.5" />
                                    Dokumentasi Publik
                                </Badge>
                                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                                    Panduan Penggunaan Inventrack
                                </h1>
                                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                                    Pelajari fungsi setiap menu secara lengkap untuk{' '}
                                    <span className="font-medium text-foreground">Tenant / Toko</span>,{' '}
                                    <span className="font-medium text-foreground">Supplier Grosir</span>, dan{' '}
                                    <span className="font-medium text-foreground">Admin Platform</span>.
                                    Tersedia juga daftar akun demo siap pakai untuk percobaan.
                                </p>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <Button asChild size="sm" className="h-10 rounded-xl px-4">
                                    <a href="#panduan-menu">
                                        Lihat Panduan Menu
                                        <ArrowRight className="ml-1.5 size-4" />
                                    </a>
                                </Button>
                                <Button asChild variant="outline" size="sm" className="h-10 rounded-xl px-4">
                                    <a href="#akun-demo">
                                        <KeyRound className="mr-1.5 size-4" />
                                        Akun Demo
                                    </a>
                                </Button>
                            </div>
                        </div>

                        {/* Role Quick Summary Cards */}
                        <div className="grid gap-3 sm:grid-cols-3">
                            {(['tenant', 'supplier', 'admin'] as GuideRole[]).map((role) => {
                                const meta = roleMeta[role];
                                const Icon = meta.icon;
                                const isSelected = activeTab === role;
                                return (
                                    <Card
                                        key={role}
                                        className={cn(
                                            'cursor-pointer transition-colors hover:border-primary/50',
                                            isSelected && 'border-primary bg-primary/5',
                                        )}
                                        onClick={() => {
                                            setActiveTab(role);
                                            document
                                                .getElementById('panduan-menu')
                                                ?.scrollIntoView({ behavior: 'smooth' });
                                        }}
                                    >
                                        <CardHeader className="pb-2">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                    <Icon className="size-4.5" />
                                                </div>
                                                <Badge variant="outline" className="text-[11px]">
                                                    {meta.badge}
                                                </Badge>
                                            </div>
                                            <CardTitle className="pt-2 text-base">{meta.label}</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <p className="text-xs leading-relaxed text-muted-foreground">
                                                {meta.description}
                                            </p>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    </section>

                    <Separator />

                    {/* Demo Accounts Section */}
                    <section id="akun-demo" className="scroll-mt-20 space-y-4">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                            <div className="space-y-1">
                                <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
                                    <KeyRound className="size-5 text-primary" />
                                    Contoh Akun Demo Siap Pakai
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    Semua akun demo menggunakan password default{' '}
                                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold text-foreground">
                                        password
                                    </code>
                                    . Klik ikon salin untuk menyalin email atau password dengan cepat.
                                </p>
                            </div>
                            <Button asChild variant="outline" size="sm" className="h-9 rounded-xl">
                                <Link href={login()}>
                                    Buka Halaman Login
                                    <ArrowRight className="ml-1.5 size-3.5" />
                                </Link>
                            </Button>
                        </div>

                        {/* Mobile Cards */}
                        <div className="grid gap-3 md:hidden">
                            {demoUsers.map((user) => (
                                <Card key={user.email} className="overflow-hidden">
                                    <CardHeader className="space-y-1 pb-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <Badge
                                                variant={user.role === 'admin' ? 'default' : 'secondary'}
                                                className="text-[11px]"
                                            >
                                                {user.roleLabel}
                                            </Badge>
                                            <Badge variant="outline" className="text-[11px]">
                                                {user.plan}
                                            </Badge>
                                        </div>
                                        <CardTitle className="text-sm">{user.name}</CardTitle>
                                        <CardDescription className="text-xs leading-relaxed">
                                            {user.note}
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-2 pt-0">
                                        <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2">
                                            <span className="truncate font-mono text-xs">{user.email}</span>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 shrink-0"
                                                onClick={() => copyText(user.email, `m-email-${user.email}`, 'Email')}
                                                aria-label={`Salin email ${user.email}`}
                                            >
                                                {copiedKey === `m-email-${user.email}` ? (
                                                    <Check className="size-3.5 text-primary" />
                                                ) : (
                                                    <Copy className="size-3.5" />
                                                )}
                                            </Button>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2">
                                            <span className="font-mono text-xs text-muted-foreground">
                                                Pass: <strong className="text-foreground">{user.password}</strong>
                                            </span>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 shrink-0"
                                                onClick={() => copyText(user.password, `m-pass-${user.email}`, 'Password')}
                                                aria-label="Salin password"
                                            >
                                                {copiedKey === `m-pass-${user.email}` ? (
                                                    <Check className="size-3.5 text-primary" />
                                                ) : (
                                                    <Copy className="size-3.5" />
                                                )}
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        {/* Desktop Table */}
                        <Card className="hidden overflow-hidden md:block">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[130px]">Peran</TableHead>
                                        <TableHead>Nama &amp; Keterangan</TableHead>
                                        <TableHead>Email Login</TableHead>
                                        <TableHead className="w-[130px]">Password</TableHead>
                                        <TableHead className="w-[150px]">Paket / Jenis</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {demoUsers.map((user) => (
                                        <TableRow key={user.email}>
                                            <TableCell>
                                                <Badge
                                                    variant={user.role === 'admin' ? 'default' : 'secondary'}
                                                    className="whitespace-nowrap text-[11px]"
                                                >
                                                    {user.roleLabel}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <p className="text-sm font-medium">{user.name}</p>
                                                <p className="text-xs text-muted-foreground">{user.note}</p>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1.5">
                                                    <code className="rounded bg-muted px-2 py-1 font-mono text-xs">
                                                        {user.email}
                                                    </code>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-7"
                                                        onClick={() => copyText(user.email, `email-${user.email}`, 'Email')}
                                                        aria-label={`Salin email ${user.email}`}
                                                    >
                                                        {copiedKey === `email-${user.email}` ? (
                                                            <Check className="size-3.5 text-primary" />
                                                        ) : (
                                                            <Copy className="size-3.5" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1.5">
                                                    <code className="rounded bg-muted px-2 py-1 font-mono text-xs">
                                                        {user.password}
                                                    </code>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-7"
                                                        onClick={() => copyText(user.password, `pass-${user.email}`, 'Password')}
                                                        aria-label="Salin password"
                                                    >
                                                        {copiedKey === `pass-${user.email}` ? (
                                                            <Check className="size-3.5 text-primary" />
                                                        ) : (
                                                            <Copy className="size-3.5" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="whitespace-nowrap text-[11px]">
                                                    {user.plan}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Card>

                        <p className="text-xs text-muted-foreground">
                            Catatan: Selain akun supplier 1–5 di atas, data seed juga menyediakan{' '}
                            <code className="rounded bg-muted px-1 py-0.5 font-mono">supplier6@pos.test</code>{' '}
                            hingga{' '}
                            <code className="rounded bg-muted px-1 py-0.5 font-mono">supplier10@pos.test</code>{' '}
                            dengan password yang sama (<code className="rounded bg-muted px-1 py-0.5 font-mono">password</code>).
                        </p>
                    </section>

                    <Separator />

                    {/* Menu-by-Menu Guide Section */}
                    <section id="panduan-menu" className="scroll-mt-20 space-y-5">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                            <div className="space-y-1">
                                <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                                    Panduan Lengkap Per Menu
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                    Pilih peran di bawah untuk membaca langkah penggunaan setiap menu sesuai urutan sidebar.
                                </p>
                            </div>

                            <div className="relative w-full sm:w-72">
                                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Cari menu, fitur, atau rute..."
                                    className="h-10 rounded-xl pr-9 pl-9"
                                />
                                {searchQuery && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="absolute top-1/2 right-1 size-8 -translate-y-1/2"
                                        onClick={() => setSearchQuery('')}
                                        aria-label="Hapus pencarian"
                                    >
                                        <X className="size-3.5" />
                                    </Button>
                                )}
                            </div>
                        </div>

                        <Tabs
                            value={activeTab}
                            onValueChange={(value) => setActiveTab(value as GuideRole)}
                            className="space-y-5"
                        >
                            <TabsList className="grid h-auto w-full grid-cols-3 rounded-xl p-1 sm:inline-flex sm:w-auto">
                                {(['tenant', 'supplier', 'admin'] as GuideRole[]).map((role) => {
                                    const meta = roleMeta[role];
                                    const Icon = meta.icon;
                                    return (
                                        <TabsTrigger
                                            key={role}
                                            value={role}
                                            className="min-h-10 gap-1.5 rounded-lg px-3 text-xs sm:px-4 sm:text-sm"
                                        >
                                            <Icon className="size-4 shrink-0" />
                                            <span className="truncate">{meta.label}</span>
                                        </TabsTrigger>
                                    );
                                })}
                            </TabsList>

                            {(['tenant', 'supplier', 'admin'] as GuideRole[]).map((role) => (
                                <TabsContent key={role} value={role} className="space-y-6">
                                    {groupedGuides.length === 0 ? (
                                        <Card>
                                            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                                                <Search className="mb-3 size-8 text-muted-foreground/60" />
                                                <p className="text-sm font-medium">
                                                    Menu tidak ditemukan untuk &ldquo;{searchQuery}&rdquo;
                                                </p>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Coba gunakan kata kunci lain atau hapus pencarian.
                                                </p>
                                            </CardContent>
                                        </Card>
                                    ) : (
                                        groupedGuides.map(([groupLabel, items]) => (
                                            <div key={groupLabel} className="space-y-3">
                                                <div className="flex items-center gap-2">
                                                    <Badge variant="outline" className="text-[11px] font-semibold uppercase tracking-wide">
                                                        {groupLabel}
                                                    </Badge>
                                                    <Separator className="flex-1" />
                                                </div>

                                                <Accordion
                                                    type="multiple"
                                                    defaultValue={items.map((item) => item.href)}
                                                    className="space-y-3"
                                                >
                                                    {items.map((item) => {
                                                        const Icon = item.icon;
                                                        return (
                                                            <AccordionItem
                                                                key={item.href}
                                                                value={item.href}
                                                                className="overflow-hidden rounded-xl border bg-card px-4 sm:px-5"
                                                            >
                                                                <AccordionTrigger className="py-4 hover:no-underline">
                                                                    <div className="flex flex-1 flex-wrap items-center gap-3 pr-2 text-left">
                                                                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                                            <Icon className="size-4.5" />
                                                                        </div>
                                                                        <div className="min-w-0 flex-1">
                                                                            <div className="flex flex-wrap items-center gap-2">
                                                                                <span className="text-sm font-semibold sm:text-base">
                                                                                    {item.title}
                                                                                </span>
                                                                                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] font-normal text-muted-foreground">
                                                                                    {item.href}
                                                                                </code>
                                                                            </div>
                                                                            <p className="mt-0.5 line-clamp-2 text-xs font-normal text-muted-foreground sm:text-sm">
                                                                                {item.summary}
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                </AccordionTrigger>
                                                                <AccordionContent className="space-y-4 pb-5 pt-1">
                                                                    <Separator />
                                                                    <div className="space-y-2.5">
                                                                        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                                                            Langkah Penggunaan
                                                                        </p>
                                                                        <ol className="space-y-2">
                                                                            {item.steps.map((step, idx) => (
                                                                                <li
                                                                                    key={idx}
                                                                                    className="flex items-start gap-2.5 text-sm leading-relaxed"
                                                                                >
                                                                                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                                                                                        {idx + 1}
                                                                                    </span>
                                                                                    <span className="text-foreground/90">
                                                                                        {step}
                                                                                    </span>
                                                                                </li>
                                                                            ))}
                                                                        </ol>
                                                                    </div>

                                                                    {item.tips && (
                                                                        <div className="flex items-start gap-2.5 rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-xs leading-relaxed sm:text-sm">
                                                                            <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
                                                                            <div>
                                                                                <span className="font-semibold text-primary">
                                                                                    Tips:{' '}
                                                                                </span>
                                                                                <span className="text-foreground/90">
                                                                                    {item.tips}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                </AccordionContent>
                                                            </AccordionItem>
                                                        );
                                                    })}
                                                </Accordion>
                                            </div>
                                        ))
                                    )}
                                </TabsContent>
                            ))}
                        </Tabs>
                    </section>
                </main>

                {/* Simple Footer */}
                <footer className="mt-12 border-t bg-muted/20">
                    <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6">
                        <div className="flex items-center gap-2">
                            <img
                                src="/favicon.svg"
                                alt="Inventrack"
                                className="size-5 rounded-md object-cover"
                            />
                            <span>Inventrack — Toko &amp; Supplier Platform</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <Link href="/" className="hover:text-foreground">
                                Beranda
                            </Link>
                            <Link href="/invoice/verify" className="hover:text-foreground">
                                Verifikasi Invoice
                            </Link>
                            <Link href={login()} className="hover:text-foreground">
                                Masuk
                            </Link>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
