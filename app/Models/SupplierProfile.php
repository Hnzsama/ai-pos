<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * @property int $id
 * @property string $name
 * @property string $slug
 * @property string|null $pic_name
 * @property string|null $whatsapp
 * @property string|null $email
 * @property string|null $supplier_type
 * @property string|null $address
 * @property float|null $latitude
 * @property float|null $longitude
 * @property string|null $bank_name
 * @property string|null $bank_account
 * @property string|null $bank_holder
 * @property string|null $notes
 * @property bool $is_active
 */
#[Fillable([
    'name',
    'slug',
    'pic_name',
    'whatsapp',
    'email',
    'supplier_type',
    'address',
    'latitude',
    'longitude',
    'bank_name',
    'bank_account',
    'bank_holder',
    'midtrans_enabled',
    'midtrans_is_production',
    'midtrans_server_key',
    'midtrans_client_key',
    'notes',
    'is_active',
])]
class SupplierProfile extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $hidden = [
        'midtrans_server_key',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'midtrans_enabled' => 'boolean',
            'midtrans_is_production' => 'boolean',
            'midtrans_server_key' => 'encrypted',
            'is_active' => 'boolean',
        ];
    }

    public function hasMidtransConfigured(): bool
    {
        return $this->midtrans_enabled
            && is_string($this->midtrans_server_key)
            && $this->midtrans_server_key !== '';
    }

    /**
     * @return HasMany<User, $this>
     */
    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    /**
     * @return HasMany<Supplier, $this>
     */
    public function linkedSuppliers(): HasMany
    {
        return $this->hasMany(Supplier::class);
    }

    /**
     * @return HasMany<SupplierStore, $this>
     */
    public function manualStores(): HasMany
    {
        return $this->hasMany(SupplierStore::class);
    }

    /**
     * @return HasMany<SupplierProduct, $this>
     */
    public function products(): HasMany
    {
        return $this->hasMany(SupplierProduct::class);
    }

    /**
     * @return HasMany<PurchaseOrder, $this>
     */
    public function purchaseOrders(): HasMany
    {
        return $this->hasMany(PurchaseOrder::class);
    }

    /**
     * @return HasMany<SupplierShippingRate, $this>
     */
    public function shippingRates(): HasMany
    {
        return $this->hasMany(SupplierShippingRate::class)->orderBy('min_km')->orderBy('sort_order');
    }

    /**
     * @return HasMany<Subscription, $this>
     */
    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    /**
     * @return HasOne<Subscription, $this>
     */
    public function activeSubscription(): HasOne
    {
        return $this->hasOne(Subscription::class)
            ->where('status', Subscription::STATUS_ACTIVE)
            ->where(function ($q): void {
                $q->whereNull('ends_at')->orWhere('ends_at', '>', now());
            })
            ->latestOfMany();
    }

    /**
     * @return HasMany<Invoice, $this>
     */
    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    /**
     * @return HasMany<AiScanLog, $this>
     */
    public function aiScanLogs(): HasMany
    {
        return $this->hasMany(AiScanLog::class);
    }

    public function formattedWhatsapp(): string
    {
        $digits = preg_replace('/\D+/', '', (string) $this->whatsapp) ?? '';

        if (str_starts_with($digits, '0')) {
            return '62'.substr($digits, 1);
        }

        return $digits;
    }

    /**
     * Calculate Haversine distance in kilometers from the given coordinates.
     */
    public function distanceKmFrom(?float $lat, ?float $lng): ?float
    {
        if ($lat === null || $lng === null || $this->latitude === null || $this->longitude === null) {
            return null;
        }

        $earthRadiusKm = 6371.0;
        $dLat = deg2rad((float) $this->latitude - $lat);
        $dLng = deg2rad((float) $this->longitude - $lng);

        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat)) * cos(deg2rad((float) $this->latitude)) * sin($dLng / 2) ** 2;

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return round($earthRadiusKm * $c, 2);
    }
}
