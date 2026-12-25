<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiScanLog;
use App\Models\Invoice;
use App\Models\PaymentMethod;
use App\Models\StoreNotification;
use App\Models\Subscription;
use App\Models\SupplierProfile;
use App\Models\Tenant;
use App\Models\User;
use App\Support\DatePeriodResolver;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class SystemController extends Controller
{
    public function auditLogs(Request $request): Response
    {
        $resolved = DatePeriodResolver::resolve($request, 'all');
        $from = $resolved['from'];
        $to = $resolved['to'];

        $recentSubs = Subscription::withoutGlobalScopes()
            ->with(['tenant:id,name', 'supplierProfile:id,name', 'plan:id,name', 'approver:id,name'])
            ->when($from && $to, fn ($q) => $q->whereBetween('updated_at', [$from, $to]))
            ->latest('updated_at')
            ->limit(40)
            ->get()
            ->map(function (Subscription $s): array {
                $isSupplier = $s->supplier_profile_id !== null && $s->tenant_id === null;
                $accountName = $s->tenant?->name ?? $s->supplierProfile?->name ?? 'Akun';
                $accountHref = $isSupplier
                    ? "/admin/suppliers/{$s->supplier_profile_id}"
                    : ($s->tenant_id ? "/admin/tenants/{$s->tenant_id}" : null);

                return [
                    'id' => 'sub-'.$s->id,
                    'category' => 'subscription',
                    'category_label' => 'Langganan',
                    'actor' => $s->approver?->name ?? 'Sistem / Midtrans',
                    'title' => "{$accountName} · ".($s->plan?->name ?? 'Paket AI'),
                    'description' => "Status langganan: {$s->status}".($s->amount_paid > 0 ? ' · Rp '.number_format($s->amount_paid, 0, ',', '.') : ''),
                    'status' => $s->status,
                    'href' => $accountHref,
                    'timestamp' => ($s->updated_at ?? $s->created_at)?->toIso8601String(),
                ];
            });

        $recentInvoices = Invoice::withoutGlobalScopes()
            ->with(['tenant:id,name', 'supplierProfile:id,name', 'plan:id,name'])
            ->when($from && $to, fn ($q) => $q->whereBetween('updated_at', [$from, $to]))
            ->latest('updated_at')
            ->limit(40)
            ->get()
            ->map(function (Invoice $inv): array {
                $isSupplier = $inv->supplier_profile_id !== null && $inv->tenant_id === null;
                $accountName = $inv->tenant?->name ?? $inv->supplierProfile?->name ?? 'Akun';

                return [
                    'id' => 'inv-'.$inv->id,
                    'category' => 'invoice',
                    'category_label' => 'Invoice',
                    'actor' => $inv->status === Invoice::STATUS_PAID ? 'Midtrans / Sistem' : 'Sistem Tagihan',
                    'title' => "{$inv->invoice_number} · {$accountName}",
                    'description' => ($inv->plan?->name ?? 'Paket AI').' · Rp '.number_format((int) $inv->amount, 0, ',', '.')." ({$inv->status})",
                    'status' => $inv->status,
                    'href' => '/admin/invoices',
                    'timestamp' => ($inv->paid_at ?? $inv->updated_at ?? $inv->created_at)?->toIso8601String(),
                ];
            });

        $inactiveUsers = User::query()
            ->where('is_active', false)
            ->when($from && $to, fn ($q) => $q->whereBetween('updated_at', [$from, $to]))
            ->latest('updated_at')
            ->limit(20)
            ->get()
            ->map(fn (User $u): array => [
                'id' => 'usr-'.$u->id,
                'category' => 'account',
                'category_label' => 'Akun Nonaktif',
                'actor' => 'Admin',
                'title' => "{$u->name} ({$u->email})",
                'description' => "Role {$u->role} dinonaktifkan dari platform",
                'status' => 'inactive',
                'href' => "/admin/users/{$u->id}",
                'timestamp' => $u->updated_at?->toIso8601String(),
            ]);

        $newTenants = Tenant::query()
            ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]))
            ->latest('created_at')
            ->limit(20)
            ->get()
            ->map(fn (Tenant $t): array => [
                'id' => 'ten-'.$t->id,
                'category' => 'registration',
                'category_label' => 'Registrasi',
                'actor' => 'Pendaftaran Baru',
                'title' => "Tenant: {$t->name}",
                'description' => 'Pemilik: '.($t->owner_name ?? '-'),
                'status' => $t->is_active ? 'active' : 'suspended',
                'href' => "/admin/tenants/{$t->id}",
                'timestamp' => $t->created_at?->toIso8601String(),
            ]);

        $newSuppliers = SupplierProfile::query()
            ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]))
            ->latest('created_at')
            ->limit(20)
            ->get()
            ->map(fn (SupplierProfile $sp): array => [
                'id' => 'sup-'.$sp->id,
                'category' => 'registration',
                'category_label' => 'Registrasi',
                'actor' => 'Pendaftaran Baru',
                'title' => "Supplier: {$sp->name}",
                'description' => 'PIC: '.($sp->pic_name ?? '-'),
                'status' => $sp->is_active ? 'active' : 'suspended',
                'href' => "/admin/suppliers/{$sp->id}",
                'timestamp' => $sp->created_at?->toIso8601String(),
            ]);

        $logs = $recentSubs
            ->concat($recentInvoices)
            ->concat($inactiveUsers)
            ->concat($newTenants)
            ->concat($newSuppliers)
            ->sortByDesc('timestamp')
            ->values();

        return Inertia::render('admin/audit-logs/index', [
            'logs' => $logs,
            'filters' => [
                'period' => $resolved['period'],
                'from' => $resolved['from_date'],
                'to' => $resolved['to_date'],
            ],
            'summary' => [
                'total' => $logs->count(),
                'subscription' => $recentSubs->count(),
                'invoice' => $recentInvoices->count(),
                'account' => $inactiveUsers->count(),
                'registration' => $newTenants->count() + $newSuppliers->count(),
            ],
        ]);
    }

    public function status(): Response
    {
        $serverKey = (string) config('midtrans.server_key');
        $clientKey = (string) config('midtrans.client_key');
        $coreUrl = (string) config('midtrans.core_api_url');
        $isProduction = str_contains($coreUrl, 'api.midtrans.com') && ! str_contains($coreUrl, 'sandbox');

        $dbOk = false;
        $dbLatencyMs = 0;
        $dbDriver = (string) config('database.default');
        $dbSizeMb = null;
        try {
            $start = microtime(true);
            DB::select('SELECT 1');
            $dbLatencyMs = (int) round((microtime(true) - $start) * 1000);
            $dbOk = true;
            if ($dbDriver === 'sqlite') {
                $dbPath = (string) config('database.connections.sqlite.database');
                if ($dbPath !== '' && is_file($dbPath)) {
                    $dbSizeMb = round(filesize($dbPath) / 1048576, 2);
                }
            }
        } catch (\Throwable) {
            $dbOk = false;
        }

        $storagePublicWritable = is_dir(storage_path('app/public')) && is_writable(storage_path('app/public'));
        $logsWritable = is_dir(storage_path('logs')) && is_writable(storage_path('logs'));
        $freeBytes = @disk_free_space(base_path());
        $totalBytes = @disk_total_space(base_path());
        $diskFreeGb = $freeBytes !== false ? round($freeBytes / 1073741824, 1) : null;
        $diskUsedPct = ($freeBytes !== false && $totalBytes !== false && $totalBytes > 0)
            ? (int) round((($totalBytes - $freeBytes) / $totalBytes) * 100)
            : null;

        $failedJobsCount = 0;
        try {
            if (Schema::hasTable('failed_jobs')) {
                $failedJobsCount = DB::table('failed_jobs')->count();
            }
        } catch (\Throwable) {
            $failedJobsCount = 0;
        }

        $aiScansToday = AiScanLog::withoutGlobalScopes()->whereDate('created_at', today())->count();
        $aiFailedToday = AiScanLog::withoutGlobalScopes()
            ->whereDate('created_at', today())
            ->where('status', AiScanLog::STATUS_FAILED)
            ->count();

        $checks = [
            [
                'key' => 'database',
                'name' => 'Database Utama',
                'status' => $dbOk ? 'ok' : 'error',
                'summary' => $dbOk ? "Terhubung ({$dbLatencyMs} ms)" : 'Gagal terhubung',
                'detail' => strtoupper($dbDriver).($dbSizeMb !== null ? " · {$dbSizeMb} MB" : ''),
            ],
            [
                'key' => 'midtrans',
                'name' => 'Midtrans Core API',
                'status' => $serverKey !== '' && $clientKey !== '' ? 'ok' : ($serverKey !== '' ? 'warn' : 'error'),
                'summary' => $serverKey !== '' ? ($isProduction ? 'Production aktif' : 'Sandbox aktif') : 'Belum dikonfigurasi',
                'detail' => 'Merchant: '.(config('midtrans.merchant_id') ?: '-'),
            ],
            [
                'key' => 'ai',
                'name' => 'AI Vision Service',
                'status' => $aiFailedToday > 5 ? 'warn' : 'ok',
                'summary' => strtoupper((string) config('ai.vision_provider', 'llamafile')),
                'detail' => "{$aiScansToday} scan hari ini · {$aiFailedToday} gagal",
            ],
            [
                'key' => 'storage',
                'name' => 'Penyimpanan & Log',
                'status' => ($storagePublicWritable && $logsWritable) ? 'ok' : 'warn',
                'summary' => ($storagePublicWritable && $logsWritable) ? 'Writable & siap' : 'Periksa izin folder',
                'detail' => $diskFreeGb !== null ? "Sisa {$diskFreeGb} GB".($diskUsedPct !== null ? " ({$diskUsedPct}% terpakai)" : '') : 'Ukuran disk tidak terbaca',
            ],
            [
                'key' => 'cache',
                'name' => 'Cache & Session',
                'status' => 'ok',
                'summary' => 'Cache: '.strtoupper((string) config('cache.default')),
                'detail' => 'Session: '.strtoupper((string) config('session.driver')),
            ],
            [
                'key' => 'queue',
                'name' => 'Antrean (Queue)',
                'status' => $failedJobsCount > 0 ? 'warn' : 'ok',
                'summary' => 'Driver: '.strtoupper((string) config('queue.default')),
                'detail' => "{$failedJobsCount} failed job",
            ],
        ];

        $hasIssue = collect($checks)->contains(fn (array $c): bool => $c['status'] !== 'ok');

        return Inertia::render('admin/system/index', [
            'system' => [
                'app_name' => config('app.name'),
                'app_env' => config('app.env'),
                'app_debug' => (bool) config('app.debug'),
                'timezone' => config('app.timezone'),
                'php_version' => PHP_VERSION,
                'laravel_version' => app()->version(),
                'midtrans_configured' => $serverKey !== '',
                'midtrans_client_configured' => $clientKey !== '',
                'midtrans_mode' => $isProduction ? 'Production' : 'Sandbox',
                'midtrans_merchant_id' => config('midtrans.merchant_id') ?: '-',
                'ai_provider' => (string) config('ai.vision_provider', 'llamafile'),
                'mail_mailer' => (string) config('mail.default'),
                'cache_driver' => (string) config('cache.default'),
                'queue_driver' => (string) config('queue.default'),
                'session_driver' => (string) config('session.driver'),
                'scheduler_command' => 'subscriptions:generate-invoices (08:00 WIB harian)',
                'disk_used_pct' => $diskUsedPct,
                'disk_free_gb' => $diskFreeGb,
                'checked_at' => Carbon::now()->toIso8601String(),
                'all_healthy' => ! $hasIssue,
            ],
            'checks' => $checks,
            'counts' => [
                'tenants' => Tenant::query()->count(),
                'suppliers' => SupplierProfile::query()->count(),
                'users' => User::query()->count(),
                'invoices' => Invoice::withoutGlobalScopes()->count(),
                'payment_methods_active' => PaymentMethod::query()->platform()->active()->count(),
                'ai_scans' => AiScanLog::withoutGlobalScopes()->count(),
                'active_subscriptions' => Subscription::withoutGlobalScopes()
                    ->where('status', Subscription::STATUS_ACTIVE)
                    ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', now()))
                    ->count(),
                'pending_invoices' => Invoice::withoutGlobalScopes()->where('status', Invoice::STATUS_PENDING)->count(),
                'notifications' => StoreNotification::withoutGlobalScopes()->count(),
            ],
        ]);
    }
}
