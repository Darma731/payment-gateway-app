<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    use HasFactory;

    protected $fillable = [
        'order_id',
        'provider',
        'payment_channel',
        'snap_token',
        'snap_redirect_url',
        'transaction_id',
        'transaction_status',
        'fraud_status',
        'gross_amount',
        'va_number',
        'bank',
        'qr_string',
        'raw_request',
        'raw_response',
        'webhook_payload',
        'expires_at',
        'settled_at',
    ];

    protected function casts(): array
    {
        return [
            'gross_amount' => 'integer',
            'raw_request' => 'array',
            'raw_response' => 'array',
            'webhook_payload' => 'array',
            'expires_at' => 'datetime',
            'settled_at' => 'datetime',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
