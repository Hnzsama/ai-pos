<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" @class(['dark' => ($appearance ?? 'system') == 'dark'])>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        {{-- Inline script to detect system dark mode preference and apply it immediately --}}
        <script>
            (function() {
                const appearance = '{{ $appearance ?? "system" }}';

                if (appearance === 'system') {
                    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

                    if (prefersDark) {
                        document.documentElement.classList.add('dark');
                    }
                }
            })();
        </script>

        {{-- Inline style to set the HTML background color based on our theme in app.css --}}
        <style>
            html {
                background-color: oklch(1 0 0);
            }

            html.dark {
                background-color: oklch(0.145 0 0);
            }
        </style>

        <link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96">
        <link rel="icon" type="image/svg+xml" href="/favicon.svg">
        <link rel="shortcut icon" href="/favicon.ico">
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
        <meta name="apple-mobile-web-app-title" content="{{ config('app.name', 'Inventrack') }}">
        <link rel="manifest" href="/site.webmanifest">
        <meta name="theme-color" content="#ea580c">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        @php
            $appName = config('app.name', 'Inventrack');
            $seoByPath = [
                '/' => [
                    'title' => "{$appName} — Kasir POS Toko & Supplier Grosir AI",
                    'description' => 'Platform kasir POS mobile-first dan ekosistem supplier grosir B2B dengan AI Camera Recognition. Kelola multi-satuan, pesanan PO, ongkir berbasis jarak, verifikasi invoice QR, dan laporan laba rugi.',
                    'robots' => 'index, follow',
                ],
                'fitur' => [
                    'title' => "Fitur Lengkap — {$appName}",
                    'description' => "Jelajahi fitur lengkap {$appName}: AI Camera Stock Recognition, Kasir POS mobile-first, multi-satuan jual, manajemen PO supplier grosir, ongkir otomatis, dan laporan laba rugi akurat.",
                    'robots' => 'index, follow',
                ],
                'ulasan' => [
                    'title' => "Ulasan Pelanggan — {$appName}",
                    'description' => "Rating 4.9/5 dari 320+ ulasan nyata pemilik toko retail, warung, minimarket, dan supplier grosir yang menggunakan {$appName} setiap hari.",
                    'robots' => 'index, follow',
                ],
                'paket' => [
                    'title' => "Paket & Harga — {$appName}",
                    'description' => "Pilih paket langganan {$appName} yang transparan untuk Tenant Toko maupun Supplier Grosir. Mulai gratis, upgrade kapan saja via QRIS & Virtual Account Midtrans.",
                    'robots' => 'index, follow',
                ],
                'faq' => [
                    'title' => "FAQ — Pertanyaan Umum {$appName}",
                    'description' => "Jawaban lengkap atas pertanyaan yang sering diajukan seputar {$appName}: AI Camera, Kasir POS, multi-satuan, PO supplier, pembayaran Midtrans, dan keamanan data.",
                    'robots' => 'index, follow',
                ],
                'panduan' => [
                    'title' => "Panduan Penggunaan & Akun Demo — {$appName}",
                    'description' => "Panduan penggunaan lengkap per menu untuk Admin Platform, Tenant Toko, dan Supplier Grosir di {$appName}, beserta daftar akun demo untuk mencoba aplikasi.",
                    'robots' => 'index, follow',
                ],
                'kontak' => [
                    'title' => "Kontak — {$appName}",
                    'description' => "Hubungi tim {$appName} untuk demo aplikasi, dukungan teknis Tenant Toko & Supplier Grosir, atau pertanyaan paket langganan.",
                    'robots' => 'index, follow',
                ],
                'invoice/verify' => [
                    'title' => "Verifikasi Keaslian Invoice — {$appName}",
                    'description' => "Cek keaslian invoice pesanan PO antara toko dan supplier grosir di {$appName} menggunakan nomor pesanan dan kode verifikasi QR.",
                    'robots' => 'index, follow',
                ],
                'login' => [
                    'title' => "Masuk — {$appName}",
                    'description' => "Masuk ke akun Tenant Toko, Supplier Grosir, atau Admin Platform {$appName}.",
                    'robots' => 'index, follow',
                ],
                'register' => [
                    'title' => "Daftar Gratis — {$appName}",
                    'description' => "Buat akun toko retail atau supplier grosir gratis di {$appName} dan mulai kelola stok serta kasir lebih rapi.",
                    'robots' => 'index, follow',
                ],
            ];
            $currentSeo = $seoByPath[request()->path()] ?? [
                'title' => "{$appName} — Kasir POS Toko & Supplier Grosir AI",
                'description' => 'Platform kasir POS mobile-first dan ekosistem supplier grosir B2B dengan AI Camera Recognition.',
                'robots' => 'noindex, nofollow',
            ];
        @endphp
        <x-inertia::head>
            <title>{{ $currentSeo['title'] }}</title>
            <meta name="description" content="{{ $currentSeo['description'] }}">
            <meta name="robots" content="{{ $currentSeo['robots'] }}">
            <link rel="canonical" href="{{ url()->current() }}">
            <meta property="og:site_name" content="{{ $appName }}">
            <meta property="og:locale" content="id_ID">
            <meta property="og:type" content="website">
            <meta property="og:url" content="{{ url()->current() }}">
            <meta property="og:title" content="{{ $currentSeo['title'] }}">
            <meta property="og:description" content="{{ $currentSeo['description'] }}">
            <meta property="og:image" content="{{ asset('web-app-manifest-512x512.png') }}">
            <meta property="og:image:width" content="512">
            <meta property="og:image:height" content="512">
            <meta property="og:image:alt" content="Logo {{ $appName }}">
            <meta name="twitter:card" content="summary">
            <meta name="twitter:title" content="{{ $currentSeo['title'] }}">
            <meta name="twitter:description" content="{{ $currentSeo['description'] }}">
            <meta name="twitter:image" content="{{ asset('web-app-manifest-512x512.png') }}">
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
