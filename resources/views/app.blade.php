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

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">
        <meta name="theme-color" content="#ea580c">

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'AI-POS SaaS') }} — Kasir POS Toko & Supplier Grosir AI</title>
            <meta name="description" content="Platform kasir POS mobile-first dan ekosistem supplier grosir B2B dengan AI Camera Recognition. Kelola multi-satuan, pesanan PO, ongkir berbasis jarak, verifikasi invoice QR, dan laporan laba rugi.">
            <meta name="robots" content="{{ request()->is('/', 'login', 'register', 'invoice/verify') ? 'index, follow' : 'noindex, nofollow' }}">
            <link rel="canonical" href="{{ url()->current() }}">
            <meta property="og:site_name" content="{{ config('app.name', 'AI-POS SaaS') }}">
            <meta property="og:locale" content="id_ID">
            <meta property="og:type" content="website">
            <meta property="og:url" content="{{ url()->current() }}">
            <meta property="og:title" content="{{ config('app.name', 'AI-POS SaaS') }} — Kasir POS Toko & Supplier Grosir AI">
            <meta property="og:description" content="Hubungkan kasir POS toko retail dan distributor grosir dalam satu platform. Scan stok kamera AI, multi-satuan, ongkir jarak otomatis, invoice QR, dan pembayaran Midtrans.">
            <meta name="twitter:card" content="summary_large_image">
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased">
        <x-inertia::app />
    </body>
</html>
