<?php

use App\Http\Controllers\Webhook\MidtransWebhookController;
use App\Models\Plan;
use App\Models\PurchaseOrder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    $tenantPlans = Plan::query()
        ->forTenant()
        ->where('is_active', true)
        ->orderBy('sort_order')
        ->orderBy('price')
        ->get(['id', 'name', 'slug', 'description', 'price', 'duration_days', 'ai_quota', 'features']);

    $supplierPlans = Plan::query()
        ->forSupplier()
        ->where('is_active', true)
        ->orderBy('sort_order')
        ->orderBy('price')
        ->get(['id', 'name', 'slug', 'description', 'price', 'duration_days', 'ai_quota', 'features']);

    return Inertia::render('welcome', [
        'plans' => $tenantPlans,
        'tenantPlans' => $tenantPlans,
        'supplierPlans' => $supplierPlans,
        'canonicalUrl' => url('/'),
    ]);
})->name('home');

Route::get('fitur', function () {
    return Inertia::render('public/features', [
        'canonicalUrl' => url('/fitur'),
    ]);
})->name('features');

Route::get('ulasan', function () {
    return Inertia::render('public/reviews', [
        'canonicalUrl' => url('/ulasan'),
    ]);
})->name('reviews');

Route::get('paket', function () {
    $tenantPlans = Plan::query()
        ->forTenant()
        ->where('is_active', true)
        ->orderBy('sort_order')
        ->orderBy('price')
        ->get(['id', 'name', 'slug', 'description', 'price', 'duration_days', 'ai_quota', 'features']);

    $supplierPlans = Plan::query()
        ->forSupplier()
        ->where('is_active', true)
        ->orderBy('sort_order')
        ->orderBy('price')
        ->get(['id', 'name', 'slug', 'description', 'price', 'duration_days', 'ai_quota', 'features']);

    return Inertia::render('public/pricing', [
        'tenantPlans' => $tenantPlans,
        'supplierPlans' => $supplierPlans,
        'canonicalUrl' => url('/paket'),
    ]);
})->name('pricing');

Route::get('faq', function () {
    return Inertia::render('public/faq', [
        'canonicalUrl' => url('/faq'),
    ]);
})->name('faq');

Route::get('kontak', function () {
    return Inertia::render('public/contact', [
        'canonicalUrl' => url('/kontak'),
    ]);
})->name('contact');

Route::get('privasi', function () {
    return Inertia::render('public/privacy', [
        'canonicalUrl' => url('/privasi'),
    ]);
})->name('privacy');

Route::get('panduan', function () {
    return Inertia::render('public/guide', [
        'canonicalUrl' => url('/panduan'),
    ]);
})->name('guide');

Route::get('sitemap.xml', function () {
    $urls = [
        ['loc' => url('/'), 'priority' => '1.0', 'changefreq' => 'weekly'],
        ['loc' => url('/fitur'), 'priority' => '0.9', 'changefreq' => 'monthly'],
        ['loc' => url('/ulasan'), 'priority' => '0.8', 'changefreq' => 'monthly'],
        ['loc' => url('/paket'), 'priority' => '0.9', 'changefreq' => 'weekly'],
        ['loc' => url('/faq'), 'priority' => '0.8', 'changefreq' => 'monthly'],
        ['loc' => url('/panduan'), 'priority' => '0.9', 'changefreq' => 'weekly'],
        ['loc' => url('/privasi'), 'priority' => '0.5', 'changefreq' => 'yearly'],
        ['loc' => url('/kontak'), 'priority' => '0.8', 'changefreq' => 'monthly'],
        ['loc' => url('/invoice/verify'), 'priority' => '0.7', 'changefreq' => 'monthly'],
        ['loc' => url('/login'), 'priority' => '0.6', 'changefreq' => 'monthly'],
        ['loc' => url('/register'), 'priority' => '0.8', 'changefreq' => 'monthly'],
    ];

    $lastmod = now()->toDateString();
    $xml = '<?xml version="1.0" encoding="UTF-8"?>'."\n";
    $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'."\n";
    foreach ($urls as $item) {
        $xml .= "  <url>\n";
        $xml .= '    <loc>'.e($item['loc'])."</loc>\n";
        $xml .= "    <lastmod>{$lastmod}</lastmod>\n";
        $xml .= "    <changefreq>{$item['changefreq']}</changefreq>\n";
        $xml .= "    <priority>{$item['priority']}</priority>\n";
        $xml .= "  </url>\n";
    }
    $xml .= '</urlset>';

    return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
})->name('sitemap');

Route::middleware(['auth', 'verified'])->get('dashboard', function (Request $request) {
    if ($request->user()?->isAdmin()) {
        return redirect()->route('admin.dashboard');
    }

    if ($request->user()?->isSupplier()) {
        return redirect()->route('supplier.dashboard');
    }

    return redirect()->route('tenant.dashboard');
})->name('dashboard');

Route::get('invoice/verify', function (Request $request) {
    $orderNumber = trim((string) $request->query('order_number', ''));
    $hash = trim((string) $request->query('hash', ''));

    if ($orderNumber !== '' && $hash !== '') {
        return redirect()->route('invoice.verify', [
            'orderNumber' => $orderNumber,
            'hash' => $hash,
        ]);
    }

    return Inertia::render('public/verify-invoice', [
        'orderNumber' => '',
        'hash' => '',
        'valid' => false,
        'showForm' => true,
        'order' => null,
    ]);
})->name('invoice.verify.form');

Route::get('invoice/verify/{orderNumber}/{hash}', function (string $orderNumber, string $hash) {
    $order = PurchaseOrder::query()
        ->with(['tenant', 'supplierProfile', 'items'])
        ->where('order_number', $orderNumber)
        ->first();

    $valid = $order !== null && hash_equals($order->verificationHash(), $hash);

    return Inertia::render('public/verify-invoice', [
        'orderNumber' => $orderNumber,
        'hash' => $hash,
        'valid' => $valid,
        'showForm' => false,
        'order' => $valid ? [
            'order_number' => $order->order_number,
            'status' => $order->status,
            'payment_status' => $order->payment_status,
            'payment_method' => $order->payment_method ?: PurchaseOrder::PAYMENT_METHOD_CASH,
            'created_at' => $order->created_at?->toIso8601String(),
            'due_date' => $order->due_date?->toDateString(),
            'paid_at' => $order->paid_at?->toIso8601String(),
            'subtotal_amount' => (float) ($order->subtotal_amount > 0 ? $order->subtotal_amount : $order->total_amount - $order->shipping_cost),
            'shipping_distance_km' => $order->shipping_distance_km !== null ? (float) $order->shipping_distance_km : null,
            'shipping_cost' => (float) $order->shipping_cost,
            'total_amount' => (float) $order->total_amount,
            'supplier' => [
                'name' => $order->supplierProfile?->name,
                'whatsapp' => $order->supplierProfile?->whatsapp,
                'address' => $order->supplierProfile?->address,
            ],
            'tenant' => [
                'name' => $order->tenant?->name,
                'owner_name' => $order->tenant?->owner_name,
                'address' => $order->tenant?->address,
            ],
            'items' => $order->items->map(fn ($i): array => [
                'id' => $i->id,
                'product_name' => $i->product_name,
                'unit' => $i->unit,
                'qty' => (float) $i->qty,
                'unit_price' => (float) $i->unit_price,
                'subtotal' => (float) $i->subtotal,
            ])->values()->all(),
        ] : null,
    ]);
})->name('invoice.verify');

Route::post('webhooks/midtrans', [MidtransWebhookController::class, 'handle'])->name('webhooks.midtrans');
