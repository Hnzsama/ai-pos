<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'tenant_id',
    'supplier_profile_id',
    'subscription_id',
    'plan_id',
    'invoice_number',
    'amount',
    'subtotal_amount',
    'admin_fee',
    'status',
    'payment_gateway',
    'payment_type',
    'payment_method_code',
    'midtrans_order_id',
    'midtrans_transaction_id',
    'midtrans_snap_token',
    'midtrans_redirect_url',
    'va_number',
    'bill_key',
    'biller_code',
    'qr_url',
    'payment_expires_at',
    'midtrans_status',
    'midtrans_payload',
    'due_at',
    'paid_at',
])]
class Invoice extends Model
{
    use BelongsToTenant, HasFactory;

    public const STATUS_PENDING = 'pending';

    public const STATUS_PAID = 'paid';

    public const STATUS_EXPIRED = 'expired';

    public const STATUS_FAILED = 'failed';

    public const STATUS_CANCELLED = 'cancelled';

    protected function casts(): array
    {
        return [
            'amount' => 'integer',
            'subtotal_amount' => 'integer',
            'admin_fee' => 'integer',
            'payment_expires_at' => 'datetime',
            'midtrans_payload' => 'array',
            'due_at' => 'datetime',
            'paid_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Subscription, $this>
     */
    public function subscription(): BelongsTo
    {
        return $this->belongsTo(Subscription::class);
    }

    /**
     * @return BelongsTo<Plan, $this>
     */
    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    /**
     * @return BelongsTo<SupplierProfile, $this>
     */
    public function supplierProfile(): BelongsTo
    {
        return $this->belongsTo(SupplierProfile::class);
    }
}
