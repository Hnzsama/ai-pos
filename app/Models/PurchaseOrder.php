<?php

namespace App\Models;

use Barryvdh\DomPDF\Facade\Pdf;
use chillerlan\QRCode\Output\QRMarkupSVG;
use chillerlan\QRCode\QRCode;
use chillerlan\QRCode\QROptions;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Symfony\Component\HttpFoundation\Response;

#[Fillable([
    'order_number',
    'tenant_id',
    'supplier_profile_id',
    'status',
    'payment_status',
    'payment_method',
    'midtrans_order_id',
    'midtrans_snap_token',
    'midtrans_redirect_url',
    'due_date',
    'paid_at',
    'subtotal_amount',
    'shipping_distance_km',
    'shipping_cost',
    'shipping_method',
    'total_amount',
    'notes',
    'supplier_notes',
    'confirmed_at',
    'shipped_at',
    'received_at',
    'created_by',
])]
class PurchaseOrder extends Model
{
    use HasFactory;

    public const STATUS_PENDING = 'pending';

    public const STATUS_CONFIRMED = 'confirmed';

    public const STATUS_SHIPPED = 'shipped';

    public const STATUS_RECEIVED = 'received';

    public const STATUS_CANCELLED = 'cancelled';

    public const PAYMENT_UNPAID = 'unpaid';

    public const PAYMENT_PAID = 'paid';

    public const PAYMENT_METHOD_CASH = 'cash';

    public const PAYMENT_METHOD_MIDTRANS = 'midtrans';

    protected function casts(): array
    {
        return [
            'subtotal_amount' => 'float',
            'shipping_distance_km' => 'float',
            'shipping_cost' => 'float',
            'total_amount' => 'float',
            'due_date' => 'date',
            'paid_at' => 'datetime',
            'confirmed_at' => 'datetime',
            'shipped_at' => 'datetime',
            'received_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Tenant, $this>
     */
    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    /**
     * @return BelongsTo<SupplierProfile, $this>
     */
    public function supplierProfile(): BelongsTo
    {
        return $this->belongsTo(SupplierProfile::class);
    }

    /**
     * @return HasMany<PurchaseOrderItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(PurchaseOrderItem::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function verificationHash(): string
    {
        $payload = implode('|', [
            $this->order_number,
            (string) $this->tenant_id,
            (string) $this->supplier_profile_id,
            number_format((float) $this->total_amount, 2, '.', ''),
            (string) ($this->created_at?->timestamp ?? 0),
            (string) config('app.key'),
        ]);

        return md5($payload);
    }

    public function verificationUrl(): string
    {
        return route('invoice.verify', [
            'orderNumber' => $this->order_number,
            'hash' => $this->verificationHash(),
        ]);
    }

    public function streamInvoicePdf(): Response
    {
        $this->loadMissing(['tenant', 'supplierProfile', 'items']);

        $hash = $this->verificationHash();
        $verifyUrl = $this->verificationUrl();

        $qrOptions = new QROptions([
            'outputInterface' => QRMarkupSVG::class,
            'outputBase64' => true,
            'scale' => 4,
            'addQuietzone' => false,
        ]);
        $qrDataUri = (new QRCode($qrOptions))->render($verifyUrl);

        // Calculate snug height in points so the PDF tightly fits the invoice content
        $itemCount = max(1, $this->items->count());
        $notesHeight = ($this->notes || $this->supplier_notes) ? 38 : 0;
        $heightPt = max(360, 325 + ($itemCount * 24) + $notesHeight);

        return Pdf::loadView('pdf.purchase-order-invoice', [
            'order' => $this,
            'verificationHash' => $hash,
            'verificationUrl' => $verifyUrl,
            'qrDataUri' => $qrDataUri,
        ])
            ->setPaper([0, 0, 595.28, $heightPt], 'portrait')
            ->stream("Invoice-{$this->order_number}.pdf");
    }
}
