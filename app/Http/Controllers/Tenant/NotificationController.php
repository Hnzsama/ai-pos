<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StoreNotification;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(): Response
    {
        $notifications = StoreNotification::query()
            ->with('product.supplier')
            ->latest('id')
            ->limit(50)
            ->get()
            ->map(fn (StoreNotification $n): array => [
                'id' => $n->id,
                'type' => $n->type,
                'title' => $n->title,
                'message' => $n->message,
                'is_read' => $n->is_read,
                'product_id' => $n->product_id,
                'product_name' => $n->product?->name,
                'supplier_name' => $n->product?->supplier?->name,
                'supplier_whatsapp' => $n->product?->supplier?->formattedWhatsapp(),
                'created_at' => $n->created_at?->toIso8601String(),
            ]);

        $lowStockProducts = Product::query()
            ->with(['category', 'supplier'])
            ->where('type', Product::TYPE_PRODUCT)
            ->where('is_active', true)
            ->whereColumn('stock', '<=', 'min_stock')
            ->orderBy('stock')
            ->get()
            ->map(fn (Product $p): array => [
                'id' => $p->id,
                'name' => $p->name,
                'category_name' => $p->category?->name,
                'unit' => $p->unit,
                'stock' => (float) $p->stock,
                'min_stock' => (float) $p->min_stock,
                'supplier_name' => $p->supplier?->name,
                'supplier_whatsapp' => $p->supplier?->formattedWhatsapp(),
            ]);

        return Inertia::render('tenant/notifications/index', [
            'notifications' => $notifications,
            'lowStockProducts' => $lowStockProducts,
        ]);
    }

    public function markAsRead(StoreNotification $notification): RedirectResponse
    {
        $notification->update([
            'is_read' => true,
            'read_at' => now(),
        ]);

        return back();
    }

    public function markAllAsRead(): RedirectResponse
    {
        StoreNotification::query()
            ->where('is_read', false)
            ->update([
                'is_read' => true,
                'read_at' => now(),
            ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Semua notifikasi ditandai sudah dibaca.',
        ]);

        return back();
    }
}
