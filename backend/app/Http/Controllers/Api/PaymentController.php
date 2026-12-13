<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\MidtransService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Throwable;

class PaymentController extends Controller
{
    public function __construct(private readonly MidtransService $midtrans)
    {
    }

    public function initiate(Request $request, string $orderNumber): JsonResponse
    {
        $validated = $request->validate([
            'preferred_channel' => ['nullable', 'string', 'max:60'],
        ]);

        $order = Order::with(['items', 'latestPayment'])
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        if ($order->status === 'paid') {
            return response()->json([
                'message' => 'Pesanan ini sudah dibayar.',
                'data' => $order,
            ]);
        }

        if ($order->status !== 'pending') {
            return response()->json([
                'message' => "Pesanan berstatus {$order->status} tidak dapat dibayar ulang.",
            ], 422);
        }

        $payment = $order->latestPayment;

        if (! $payment || ! $payment->snap_token) {
            $payment = $this->midtrans->createSnapTransaction($order, $validated['preferred_channel'] ?? null);
            $order->load('latestPayment');
        }

        return response()->json([
            'data' => $order,
            'payment' => $payment,
            'gateway' => [
                'mode' => $this->midtrans->getMode(),
                'client_key' => $this->midtrans->isConfigured() ? config('midtrans.client_key') : null,
            ],
        ]);
    }

    public function sync(string $orderNumber): JsonResponse
    {
        $order = Order::with(['items', 'latestPayment'])
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        try {
            $this->midtrans->syncStatus($order);
            $order->refresh()->load(['items', 'latestPayment']);

            return response()->json([
                'message' => 'Status pembayaran berhasil disinkronkan.',
                'data' => $order,
            ]);
        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'message' => 'Gagal memeriksa status ke Midtrans: '.$e->getMessage(),
            ], 502);
        }
    }

    public function simulate(Request $request, string $orderNumber): JsonResponse
    {
        if (! $this->midtrans->allowSimulation() && app()->isProduction()) {
            return response()->json([
                'message' => 'Mode simulasi dinonaktifkan di environment produksi.',
            ], 403);
        }

        $validated = $request->validate([
            'action' => ['required', 'in:settlement,pending,expire,cancel,deny'],
            'payment_channel' => ['nullable', 'string', 'max:60'],
        ]);

        $order = Order::with('latestPayment')
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        if ($order->status === 'paid' && $validated['action'] !== 'settlement') {
            return response()->json([
                'message' => 'Pesanan yang sudah lunas tidak dapat diubah menjadi gagal/batal via simulasi.',
            ], 422);
        }

        $channel = $validated['payment_channel'] ?? ($order->latestPayment?->payment_channel ?: 'qris');

        $payload = [
            'order_id' => $order->order_number,
            'transaction_id' => $order->latestPayment?->transaction_id ?: 'SIM-TRX-'.Str::upper(Str::random(12)),
            'transaction_status' => $validated['action'],
            'payment_type' => $channel,
            'status_code' => $validated['action'] === 'settlement' ? '200' : ($validated['action'] === 'pending' ? '201' : '202'),
            'gross_amount' => (string) $order->total_amount,
            'fraud_status' => 'accept',
            'settlement_time' => $validated['action'] === 'settlement' ? now()->toIso8601String() : null,
            'simulated' => true,
        ];

        $this->midtrans->handleNotification($payload, true);
        $order->refresh()->load(['items', 'latestPayment']);

        return response()->json([
            'message' => match ($validated['action']) {
                'settlement' => 'Pembayaran simulasi berhasil dikonfirmasi (Settlement).',
                'pending' => 'Transaksi menunggu pembayaran (Pending).',
                'expire' => 'Transaksi ditandai kadaluarsa (Expire).',
                'cancel' => 'Transaksi dibatalkan (Cancel).',
                'deny' => 'Transaksi ditolak (Deny).',
            },
            'data' => $order,
        ]);
    }

    public function webhook(Request $request): JsonResponse
    {
        $payload = $request->all();

        if (! $this->midtrans->verifySignature($payload)) {
            return response()->json([
                'message' => 'Invalid Midtrans signature.',
            ], 403);
        }

        $payment = $this->midtrans->handleNotification($payload, false);

        return response()->json([
            'message' => 'Notification processed.',
            'order_number' => $payload['order_id'] ?? null,
            'transaction_status' => $payment->transaction_status,
        ]);
    }
}
