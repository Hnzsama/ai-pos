<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'tenant_id',
    'supplier_profile_id',
    'plan_id',
    'status',
    'amount_paid',
    'starts_at',
    'ends_at',
    'ai_quota_limit',
    'ai_quota_used',
    'payment_proof_path',
    'payment_note',
    'admin_note',
    'approved_by',
    'approved_at',
])]
class Subscription extends Model
{
    use BelongsToTenant, HasFactory;

    public const STATUS_PENDING = 'pending';

    public const STATUS_ACTIVE = 'active';

    public const STATUS_EXPIRED = 'expired';

    public const STATUS_REJECTED = 'rejected';

    public const STATUS_CANCELLED = 'cancelled';

    protected function casts(): array
    {
        return [
            'amount_paid' => 'integer',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'ai_quota_limit' => 'integer',
            'ai_quota_used' => 'integer',
            'approved_at' => 'datetime',
        ];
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

    /**
     * @return BelongsTo<User, $this>
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * @return HasMany<Invoice, $this>
     */
    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    public function isUnlimitedAi(): bool
    {
        return $this->ai_quota_limit === -1;
    }

    public function isCurrentlyActive(): bool
    {
        if ($this->status !== self::STATUS_ACTIVE) {
            return false;
        }

        return $this->ends_at === null || $this->ends_at->isFuture();
    }

    public function remainingAiQuota(): ?int
    {
        if ($this->isUnlimitedAi()) {
            return null;
        }

        return max(0, $this->ai_quota_limit - $this->ai_quota_used);
    }

    public function hasRemainingAiQuota(): bool
    {
        if (! $this->isCurrentlyActive()) {
            return false;
        }

        if ($this->isUnlimitedAi()) {
            return true;
        }

        return $this->ai_quota_limit > 0 && $this->ai_quota_used < $this->ai_quota_limit;
    }
}
