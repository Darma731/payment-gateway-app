<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Midtrans\Config;
use Midtrans\Snap;
use Midtrans\Transaction;
use RuntimeException;

class MidtransService
{
    public function isConfigured(): bool
    {
        $serverKey = (string) config('midtrans.server_key', '');
        $clientKey = (string) config('midtrans.client_key', '');

        if ($serverKey === '' || $clientKey === '') {
            return false;
        }

        // Treat template placeholder keys as unconfigured
        if (str_contains($serverKey, 'xxxx') || str_contains($clientKey, 'xxxx')) {
            return false;
        }

        return true;
    }

    public function allowSimulation(): bool
    {
        return (bool) config('midtrans.allow_simulation', true);
    }

    public function getMode(): string
    {
        if ($this->isConfigured()) {
            return config('midtrans.is_production') ? 'production' : 'sandbox';
        }

        return 'simulation';
    }

    public function configureSdk(): void
    {
        Config::$serverKey = (string) config('midtrans.server_key');
        Config::$isProduction = (bool) config('midtrans.is_production', false);
        Config::$isSanitized = (bool) config('midtrans.is_sanitized', true);
        Config::$is3ds = (bool) config('midtrans.is_3ds', true);
    }

    public function createSnapTransaction(Order $order, ?string $preferredChannel = null): Payment
    {
        $order->loadMissing('items');

        $params = $this->buildSnapPayload($order);

        if ($this->isConfigured()) {
            $this->configureSdk();
            $snapResponse = Snap::createTransaction($params);

            return Payment::create([
                'order_id' => $order->id,
                'provider' => 'midtrans',
                'payment_channel' => $preferredChannel,
                'snap_token' => $snapResponse->token ?? null,
                'snap_redirect_url' => $snapResponse->redirect_url ?? null,
                'transaction_status' => 'pending',
                'gross_amount' => $order->total_amount,
                'raw_request' => $params,
                'raw_response' => (array) $snapResponse,
                'expires_at' => now()->addHours(24),
            ]);
        }

        if (! $this->allowSimulation()) {
            throw new RuntimeException('Midtrans server key and client key are not configured.');
        }

        $channel = $preferredChannel ?: 'qris';
        $snapToken = 'SIM-SNAP-'.Str::upper(Str::random(18));
        $transactionId = 'SIM-TRX-'.Str::upper(Str::random(12));
        $vaDetails = $this->generateSimulatedVa($channel, $order);

        return Payment::create([
            'order_id' => $order->id,
            'provider' => 'simulator',
            'payment_channel' => $channel,
            'snap_token' => $snapToken,
            'snap_redirect_url' => null,
            'transaction_id' => $transactionId,
            'transaction_status' => 'pending',
            'gross_amount' => $order->total_amount,
            'va_number' => $vaDetails['va_number'],
            'bank' => $vaDetails['bank'],
            'qr_string' => $vaDetails['qr_string'],
            'raw_request' => $params,
            'raw_response' => [
                'token' => $snapToken,
                'mode' => 'simulation',
                'channel' => $channel,
            ],
            'expires_at' => now()->addHours(24),
        ]);
    }

    public function verifySignature(array $payload): bool
    {
        $serverKey = (string) config('midtrans.server_key', '');
        if ($serverKey === '') {
            return false;
        }

        $orderId = (string) ($payload['order_id'] ?? '');
        $statusCode = (string) ($payload['status_code'] ?? '');
        $grossAmount = (string) ($payload['gross_amount'] ?? '');
        $signatureKey = (string) ($payload['signature_key'] ?? '');

        if ($orderId === '' || $statusCode === '' || $grossAmount === '' || $signatureKey === '') {
            return false;
        }

        $expected = hash('sha512', $orderId.$statusCode.$grossAmount.$serverKey);

        return hash_equals($expected, $signatureKey);
    }

    public function handleNotification(array $payload, bool $isSimulated = false): Payment
    {
        $orderNumber = (string) ($payload['order_id'] ?? '');
        $order = Order::with(['items.product', 'latestPayment'])
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        return DB::transaction(function () use ($order, $payload, $isSimulated) {
            $transactionStatus = (string) ($payload['transaction_status'] ?? 'pending');
            $fraudStatus = $payload['fraud_status'] ?? null;
            $paymentType = $payload['payment_type'] ?? ($order->latestPayment?->payment_channel);

            $mappedOrderStatus = $this->mapOrderStatus($transactionStatus, $fraudStatus);
            $previousOrderStatus = $order->status;

            $payment = $order->latestPayment ?? new Payment([
                'order_id' => $order->id,
                'provider' => $isSimulated ? 'simulator' : 'midtrans',
                'gross_amount' => $order->total_amount,
            ]);

            $vaInfo = $this->extractVaInfo($payload);

            $payment->fill([
                'transaction_id' => $payload['transaction_id'] ?? $payment->transaction_id ?? 'TRX-'.Str::upper(Str::random(10)),
                'payment_channel' => $paymentType ?: $payment->payment_channel,
                'transaction_status' => $transactionStatus,
                'fraud_status' => $fraudStatus,
                'va_number' => $vaInfo['va_number'] ?? $payment->va_number,
                'bank' => $vaInfo['bank'] ?? $payment->bank,
                'webhook_payload' => $payload,
                'settled_at' => $mappedOrderStatus === 'paid' ? ($payment->settled_at ?? now()) : $payment->settled_at,
            ]);
            $payment->save();

            $order->status = $mappedOrderStatus;
            if ($mappedOrderStatus === 'paid' && $order->paid_at === null) {
                $order->paid_at = now();
            }
            $order->save();

            // Restore stock once if payment fails/cancels/expires from a non-terminal state
            $terminalFailed = ['failed', 'cancelled', 'expired'];
            if (in_array($mappedOrderStatus, $terminalFailed, true) && ! in_array($previousOrderStatus, $terminalFailed, true)) {
                foreach ($order->items as $item) {
                    if ($item->product) {
                        $item->product->increment('stock', $item->quantity);
                    }
                }
            }

            return $payment->fresh();
        });
    }

    public function syncStatus(Order $order): Payment
    {
        $order->loadMissing('latestPayment');
        $payment = $order->latestPayment;

        if ($this->isConfigured() && $payment && $payment->provider === 'midtrans') {
            $this->configureSdk();
            $statusResponse = (array) Transaction::status($order->order_number);

            return $this->handleNotification($statusResponse, false);
        }

        if (! $payment) {
            return $this->createSnapTransaction($order);
        }

        return $payment;
    }

    public function mapOrderStatus(string $transactionStatus, ?string $fraudStatus = null): string
    {
        return match ($transactionStatus) {
            'capture' => $fraudStatus === 'challenge' ? 'pending' : 'paid',
            'settlement' => 'paid',
            'pending' => 'pending',
            'deny' => 'failed',
            'cancel' => 'cancelled',
            'expire' => 'expired',
            'refund', 'partial_refund' => 'refunded',
            default => 'pending',
        };
    }

    private function buildSnapPayload(Order $order): array
    {
        $itemDetails = $order->items->map(fn ($item) => [
            'id' => (string) ($item->product_id ?? 'ITEM-'.$item->id),
            'price' => (int) $item->unit_price,
            'quantity' => (int) $item->quantity,
            'name' => Str::limit($item->product_name, 50, ''),
        ])->values()->all();

        if ($order->admin_fee > 0) {
            $itemDetails[] = [
                'id' => 'ADMIN-FEE',
                'price' => (int) $order->admin_fee,
                'quantity' => 1,
                'name' => 'Biaya Layanan Payment Gateway',
            ];
        }

        $nameParts = explode(' ', trim($order->customer_name), 2);

        return [
            'transaction_details' => [
                'order_id' => $order->order_number,
                'gross_amount' => (int) $order->total_amount,
            ],
            'item_details' => $itemDetails,
            'customer_details' => [
                'first_name' => $nameParts[0],
                'last_name' => $nameParts[1] ?? '',
                'email' => $order->customer_email,
                'phone' => $order->customer_phone,
            ],
            'expiry' => [
                'unit' => 'hour',
                'duration' => 24,
            ],
        ];
    }

    private function generateSimulatedVa(string $channel, Order $order): array
    {
        $digits = str_pad((string) ($order->id * 7919 % 100000000), 8, '0', STR_PAD_LEFT);

        return match ($channel) {
            'bca_va' => [
                'bank' => 'BCA',
                'va_number' => '80777'.$digits,
                'qr_string' => null,
            ],
            'bni_va' => [
                'bank' => 'BNI',
                'va_number' => '88080'.$digits,
                'qr_string' => null,
            ],
            'bri_va' => [
                'bank' => 'BRI',
                'va_number' => '26215'.$digits,
                'qr_string' => null,
            ],
            'mandiri_va' => [
                'bank' => 'Mandiri',
                'va_number' => '70012'.$digits,
                'qr_string' => null,
            ],
            default => [
                'bank' => null,
                'va_number' => null,
                'qr_string' => '00020101021226580016ID.CO.MIDTRANS.SIM0215'.$order->order_number.'530336054'.strlen((string) $order->total_amount).$order->total_amount.'6304SIMU',
            ],
        };
    }

    private function extractVaInfo(array $payload): array
    {
        if (! empty($payload['va_numbers']) && is_array($payload['va_numbers'])) {
            $first = (array) ($payload['va_numbers'][0] ?? []);

            return [
                'bank' => isset($first['bank']) ? strtoupper((string) $first['bank']) : null,
                'va_number' => $first['va_number'] ?? null,
            ];
        }

        if (! empty($payload['permata_va_number'])) {
            return [
                'bank' => 'PERMATA',
                'va_number' => (string) $payload['permata_va_number'],
            ];
        }

        if (! empty($payload['bill_key']) && ! empty($payload['biller_code'])) {
            return [
                'bank' => 'MANDIRI',
                'va_number' => $payload['biller_code'].'-'.$payload['bill_key'],
            ];
        }

        return [
            'bank' => $payload['bank'] ?? null,
            'va_number' => $payload['va_number'] ?? null,
        ];
    }
}
