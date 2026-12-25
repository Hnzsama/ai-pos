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
        <x-inertia::head>
            <title>{{ config('app.name', 'Inventrack') }} — Kasir POS Toko & Supplier Grosir AI</title>
            <meta name="description" content="Platform kasir POS mobile-first dan ekosistem supplier grosir B2B dengan AI Camera Recognition. Kelola multi-satuan, pesanan PO, ongkir berbasis jarak, verifikasi invoice QR, dan laporan laba rugi.">
            <meta name="robots" content="{{ request()->is('/', 'login', 'register', 'invoice/verify') ? 'index, follow' : 'noindex, nofollow' }}">
            <link rel="canonical" href="{{ url()->current() }}">
            <meta property="og:site_name" content="{{ config('app.name', 'Inventrack') }}">
            <meta property="og:locale" content="id_ID">
            <meta property="og:type" content="website">
            <meta property="og:url" content="{{ url()->current() }}">
            <meta property="og:title" content="{{ config('app.name', 'Inventrack') }} — Kasir POS Toko & Supplier Grosir AI">
            <meta property="og:description" content="Hubungkan kasir POS toko retail dan distributor grosir dalam satu platform. Scan stok kamera AI, multi-satuan, ongkir jarak otomatis, invoice QR, dan pembayaran Midtrans.">
            <meta property="og:image" content="{{ asset('web-app-manifest-512x512.png') }}">
            <meta property="og:image:width" content="512">
            <meta property="og:image:height" content="512">
            <meta property="og:image:alt" content="Logo {{ config('app.name', 'Inventrack') }}">
            <meta name="twitter:card" content="summary">
            <meta name="twitter:title" content="{{ config('app.name', 'Inventrack') }} — Kasir POS Toko & Supplier Grosir AI">
            <meta name="twitter:description" content="Hubungkan kasir POS toko retail dan distributor grosir dalam satu platform. Scan stok kamera AI, multi-satuan, ongkir jarak otomatis, invoice QR, dan pembayaran Midtrans.">
            <meta name="twitter:image" content="{{ asset('web-app-manifest-512x512.png') }}">
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
