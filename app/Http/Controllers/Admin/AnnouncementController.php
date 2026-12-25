<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\StoreNotification;
use App\Models\SupplierProfile;
use App\Models\Tenant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementController extends Controller
{
    public function index(): Response
    {
        $recent = StoreNotification::withoutGlobalScopes()
            ->where('type', 'system')
            ->selectRaw('
                title,
                message,
                COUNT(*) as recipients,
                SUM(CASE WHEN tenant_id IS NOT NULL THEN 1 ELSE 0 END) as tenant_recipients,
                SUM(CASE WHEN supplier_profile_id IS NOT NULL THEN 1 ELSE 0 END) as supplier_recipients,
                SUM(CASE WHEN is_read = 1 THEN 1 ELSE 0 END) as read_count,
                MIN(created_at) as sent_at
            ')
            ->groupBy('title', 'message')
            ->orderByDesc('sent_at')
            ->limit(30)
            ->get()
            ->map(function ($row): array {
                $recipients = (int) $row->recipients;
                $readCount = (int) $row->read_count;

                return [
                    'title' => (string) $row->title,
                    'message' => (string) $row->message,
                    'recipients' => $recipients,
                    'tenant_recipients' => (int) $row->tenant_recipients,
                    'supplier_recipients' => (int) $row->supplier_recipients,
                    'read_count' => $readCount,
                    'read_rate' => $recipients > 0 ? round(($readCount / $recipients) * 100) : 0,
                    'sent_at' => (string) $row->sent_at,
                ];
            });

        $totalRecipients = (int) $recent->sum('recipients');
        $totalRead = (int) $recent->sum('read_count');

        return Inertia::render('admin/announcements/index', [
            'announcements' => $recent,
            'activeTenantCount' => Tenant::query()->where('is_active', true)->count(),
            'activeSupplierCount' => SupplierProfile::query()->where('is_active', true)->count(),
            'summary' => [
                'total_broadcasts' => $recent->count(),
                'total_recipients' => $totalRecipients,
                'total_read' => $totalRead,
                'read_rate' => $totalRecipients > 0 ? round(($totalRead / $totalRecipients) * 100) : 0,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'target' => ['required', Rule::in(['all', 'tenant', 'supplier'])],
            'title' => ['required', 'string', 'max:120'],
            'message' => ['required', 'string', 'max:1000'],
        ]);

        $target = $validated['target'];
        $tenantIds = in_array($target, ['all', 'tenant'], true)
            ? Tenant::query()->where('is_active', true)->pluck('id')
            : collect();
        $supplierIds = in_array($target, ['all', 'supplier'], true)
            ? SupplierProfile::query()->where('is_active', true)->pluck('id')
            : collect();

        $totalCount = $tenantIds->count() + $supplierIds->count();

        DB::transaction(function () use ($tenantIds, $supplierIds, $validated): void {
            $now = now();
            $title = trim($validated['title']);
            $message = trim($validated['message']);
            $rows = [];

            foreach ($tenantIds as $tenantId) {
                $rows[] = [
                    'tenant_id' => $tenantId,
                    'supplier_profile_id' => null,
                    'type' => 'system',
                    'title' => $title,
                    'message' => $message,
                    'is_read' => false,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            foreach ($supplierIds as $supplierId) {
                $rows[] = [
                    'tenant_id' => null,
                    'supplier_profile_id' => $supplierId,
                    'type' => 'system',
                    'title' => $title,
                    'message' => $message,
                    'is_read' => false,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }

            foreach (array_chunk($rows, 200) as $chunk) {
                StoreNotification::withoutGlobalScopes()->insert($chunk);
            }
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Pengumuman dikirim ke {$totalCount} penerima aktif ({$tenantIds->count()} tenant, {$supplierIds->count()} supplier).",
        ]);

        return back();
    }
}
