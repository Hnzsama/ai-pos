<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\PaymentMethod;
use App\Models\Subscription;
use App\Support\DatePeriodResolver;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class InvoiceController extends Controller
{
    public function index(Request $request): Response
    {
        $resolved = DatePeriodResolver::resolve($request, 'all');
        $from = $resolved['from'];
        $to = $resolved['to'];

        $status = $request->string('status')->trim()->value();
        $accountType = $request->string('account_type')->trim()->value();
        $methodCode = $request->string('method')->trim()->value();
        $search = $request->string('search')->trim()->value();

        $paymentMethods = PaymentMethod::query()
            ->platform()
            ->orderBy('name')
            ->get(['code', 'name']);

        $methodNames = $paymentMethods->pluck('name', 'code')->all();

        $allInvoices = Invoice::withoutGlobalScopes()
            ->get(['status', 'amount', 'admin_fee', 'tenant_id', 'supplier_profile_id', 'created_at']);

        $paidInvoices = $allInvoices->where('status', Invoice::STATUS_PAID);
        $pendingInvoices = $allInvoices->where('status', Invoice::STATUS_PENDING);
        $issueCount = $allInvoices
            ->whereIn('status', [Invoice::STATUS_EXPIRED, Invoice::STATUS_CANCELLED, Invoice::STATUS_FAILED])
            ->count();

        $periodPaidTotal = (int) Invoice::withoutGlobalScopes()
            ->where('status', Invoice::STATUS_PAID)
            ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]))
            ->sum('amount');

        $invoices = Invoice::withoutGlobalScopes()
            ->with(['tenant:id,name', 'supplierProfile:id,name', 'plan:id,name,duration_days,ai_quota'])
            ->when($from && $to, fn ($q) => $q->whereBetween('created_at', [$from, $to]))
            ->when($status === 'issues', fn ($q) => $q->whereIn('status', [
                Invoice::STATUS_EXPIRED,
                Invoice::STATUS_CANCELLED,
                Invoice::STATUS_FAILED,
            ]))
            ->when(in_array($status, [
                Invoice::STATUS_PENDING,
                Invoice::STATUS_PAID,
                Invoice::STATUS_EXPIRED,
                Invoice::STATUS_CANCELLED,
                Invoice::STATUS_FAILED,
            ], true), fn ($q) => $q->where('status', $status))
            ->when($accountType === 'tenant', fn ($q) => $q->whereNotNull('tenant_id'))
            ->when($accountType === 'supplier', fn ($q) => $q->whereNotNull('supplier_profile_id'))
            ->when($methodCode !== '' && $methodCode !== 'all', fn ($q) => $q->where('payment_method_code', $methodCode))
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sub) use ($search): void {
                    $sub->where('invoice_number', 'like', "%{$search}%")
                        ->orWhereHas('tenant', fn ($t) => $t->where('name', 'like', "%{$search}%"))
                        ->orWhereHas('supplierProfile', fn ($s) => $s->where('name', 'like', "%{$search}%"))
                        ->orWhereHas('plan', fn ($p) => $p->where('name', 'like', "%{$search}%"));
                });
            })
            ->latest('id')
            ->paginate(15)
            ->withQueryString()
            ->through(function (Invoice $inv) use ($methodNames): array {
                $isSupplier = $inv->supplier_profile_id !== null && $inv->tenant_id === null;
                $accountHref = $isSupplier
                    ? "/admin/suppliers/{$inv->supplier_profile_id}"
                    : ($inv->tenant_id ? "/admin/tenants/{$inv->tenant_id}" : null);

                return [
                    'id' => $inv->id,
                    'subscription_id' => $inv->subscription_id,
                    'invoice_number' => $inv->invoice_number,
                    'account_name' => $inv->tenant?->name ?? $inv->supplierProfile?->name ?? '-',
                    'account_type' => $isSupplier ? 'supplier' : 'tenant',
                    'account_href' => $accountHref,
                    'plan_name' => $inv->plan?->name ?? 'Paket AI',
                    'method_code' => $inv->payment_method_code,
                    'method_name' => $inv->payment_method_code
                        ? ($methodNames[$inv->payment_method_code] ?? strtoupper(str_replace('_', ' ', $inv->payment_method_code)))
                        : strtoupper((string) ($inv->payment_gateway ?: 'manual')),
                    'subtotal_amount' => (int) ($inv->subtotal_amount > 0 ? $inv->subtotal_amount : $inv->amount),
                    'admin_fee' => (int) $inv->admin_fee,
                    'amount' => (int) $inv->amount,
                    'status' => $inv->status,
                    'midtrans_status' => $inv->midtrans_status,
                    'paid_at' => $inv->paid_at?->toIso8601String(),
                    'created_at' => $inv->created_at?->toIso8601String(),
                ];
            });

        return Inertia::render('admin/invoices/index', [
            'invoices' => $invoices,
            'paymentMethods' => $paymentMethods,
            'filters' => [
                'period' => $resolved['period'],
                'from' => $resolved['from_date'],
                'to' => $resolved['to_date'],
                'status' => $status,
                'account_type' => $accountType,
                'method' => $methodCode,
                'search' => $search,
            ],
            'summary' => [
                'total' => $allInvoices->count(),
                'paid_total' => (int) $paidInvoices->sum('amount'),
                'paid_count' => $paidInvoices->count(),
                'pending_count' => $pendingInvoices->count(),
                'pending_total' => (int) $pendingInvoices->sum('amount'),
                'issue_count' => $issueCount,
                'admin_fee_total' => (int) $paidInvoices->sum('admin_fee'),
                'tenant_paid_total' => (int) $paidInvoices->whereNotNull('tenant_id')->sum('amount'),
                'supplier_paid_total' => (int) $paidInvoices->whereNull('tenant_id')->whereNotNull('supplier_profile_id')->sum('amount'),
                'period_paid_total' => $periodPaidTotal,
            ],
        ]);
    }

    public function receiptPdf(Invoice $invoice): SymfonyResponse
    {
        $invoice->load(['tenant', 'supplierProfile', 'plan']);
        $subscription = Subscription::withoutGlobalScopes()->find($invoice->subscription_id);
        $method = $invoice->payment_method_code
            ? PaymentMethod::query()->platform()->where('code', $invoice->payment_method_code)->first()
            : null;

        $subtotal = (int) ($invoice->subtotal_amount > 0 ? $invoice->subtotal_amount : $invoice->amount);
        $adminFee = (int) $invoice->admin_fee;
        $total = (int) $invoice->amount;
        $aiQuota = (int) ($invoice->plan?->ai_quota ?? 0);

        $paidAt = ($invoice->paid_at ?? $invoice->created_at ?? now())->timezone('Asia/Jakarta');

        $accountName = $invoice->tenant?->name ?? $invoice->supplierProfile?->name ?? 'Akun';
        $accountPic = $invoice->tenant?->owner_name ?? $invoice->supplierProfile?->pic_name ?? '-';
        $accountEmail = $invoice->tenant?->email ?? $invoice->supplierProfile?->email ?? '-';
        $accountPhone = $invoice->tenant?->phone ?? $invoice->supplierProfile?->whatsapp ?? '-';

        $pdf = Pdf::loadView('pdf.subscription-receipt', [
            'invoice' => $invoice,
            'supplierName' => $accountName,
            'supplierPic' => $accountPic,
            'supplierEmail' => $accountEmail,
            'supplierPhone' => $accountPhone,
            'methodName' => $method?->name ?? strtoupper(str_replace('_', ' ', (string) ($invoice->payment_method_code ?: $invoice->payment_gateway ?: 'manual'))),
            'planName' => $invoice->plan?->name ?? 'Paket AI',
            'durationDays' => (int) ($invoice->plan?->duration_days ?? 30),
            'aiQuotaLabel' => $aiQuota === -1 ? 'Unlimited' : number_format($aiQuota, 0, ',', '.').' scan',
            'subtotal' => $subtotal,
            'adminFee' => $adminFee,
            'total' => $total,
            'paidDateShort' => $paidAt->format('d M Y'),
            'paidAtFormatted' => $paidAt->format('d M Y, H:i').' WIB',
            'endsAtFormatted' => $subscription?->ends_at ? $subscription->ends_at->timezone('Asia/Jakarta')->format('d M Y') : '-',
            'printedAt' => now()->timezone('Asia/Jakarta')->format('d M Y, H:i').' WIB',
        ])->setPaper([0, 0, 595, 430], 'portrait');

        return $pdf->stream("Invoice-{$invoice->invoice_number}.pdf");
    }
}
