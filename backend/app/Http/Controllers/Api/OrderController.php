<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Services\MidtransService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class OrderController extends Controller
{
    public function __construct(private readonly MidtransService $midtrans)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $query = Order::with(['items', 'latestPayment'])->latest();

        if ($status = $request->string('status')->trim()->toString()) {
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('order_number', 'like', "%{$search}%")
                    ->orWhere('customer_name', 'like', "%{$search}%")
                    ->orWhere('customer_email', 'like', "%{$search}%");
            });
        }

        $orders = $query->limit(50)->get();

        $stats = [
            'total_orders' => Order::count(),
            'paid_orders' => Order::where('status', 'paid')->count(),
            'pending_orders' => Order::where('status', 'pending')->count(),
            'total_revenue' => (int) Order::where('status', 'paid')->sum('total_amount'),
        ];

        return response()->json([
            'data' => $orders,
            'stats' => $stats,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_name' => ['required', 'string', 'max:120'],
            'customer_email' => ['required', 'email', 'max:150'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'notes' => ['nullable', 'string', 'max:500'],
            'preferred_channel' => ['nullable', 'string', 'max:60'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100'],
        ]);

        try {
            $order = DB::transaction(function () use ($validated, $request) {
                $requestedItems = collect($validated['items'])
                    ->groupBy('product_id')
                    ->map(fn ($group) => $group->sum('quantity'));

                $products = Product::query()
                    ->whereIn('id', $requestedItems->keys())
                    ->lockForUpdate()
                    ->get()
                    ->keyBy('id');

                $subtotal = 0;
                $orderItemsPayload = [];

                foreach ($requestedItems as $productId => $quantity) {
                    $product = $products->get($productId);

                    if (! $product || ! $product->is_active) {
                        throw ValidationException::withMessages([
                            'items' => ['Produk yang dipilih tidak tersedia.'],
                        ]);
                    }

                    if ($product->stock < $quantity) {
                        throw ValidationException::withMessages([
                            'items' => ["Stok {$product->name} tidak mencukupi (tersisa {$product->stock})."],
                        ]);
                    }

                    $lineSubtotal = $product->price * $quantity;
                    $subtotal += $lineSubtotal;

                    $orderItemsPayload[] = [
                        'product_id' => $product->id,
                        'product_name' => $product->name,
                        'unit_price' => $product->price,
                        'quantity' => $quantity,
                        'subtotal' => $lineSubtotal,
                    ];

                    $product->decrement('stock', $quantity);
                }

                $adminFee = (int) config('midtrans.admin_fee', 2500);
                $totalAmount = $subtotal + $adminFee;

                $order = Order::create([
                    'order_number' => 'INV-'.now()->format('Ymd').'-'.Str::upper(Str::random(6)),
                    'user_id' => $request->user()?->id,
                    'customer_name' => $validated['customer_name'],
                    'customer_email' => $validated['customer_email'],
                    'customer_phone' => $validated['customer_phone'],
                    'notes' => $validated['notes'] ?? null,
                    'subtotal' => $subtotal,
                    'admin_fee' => $adminFee,
                    'total_amount' => $totalAmount,
                    'status' => 'pending',
                ]);

                foreach ($orderItemsPayload as $itemPayload) {
                    $order->items()->save(new OrderItem($itemPayload));
                }

                $this->midtrans->createSnapTransaction($order, $validated['preferred_channel'] ?? null);

                return $order->load(['items', 'latestPayment']);
            });

            return response()->json([
                'message' => 'Pesanan berhasil dibuat. Silakan selesaikan pembayaran.',
                'data' => $order,
                'gateway' => [
                    'mode' => $this->midtrans->getMode(),
                    'client_key' => $this->midtrans->isConfigured() ? config('midtrans.client_key') : null,
                ],
            ], 201);
        } catch (ValidationException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);

            return response()->json([
                'message' => 'Gagal memproses transaksi pembayaran: '.$e->getMessage(),
            ], 502);
        }
    }

    public function show(string $orderNumber): JsonResponse
    {
        $order = Order::with(['items', 'latestPayment'])
            ->where('order_number', $orderNumber)
            ->firstOrFail();

        return response()->json([
            'data' => $order,
            'gateway' => [
                'mode' => $this->midtrans->getMode(),
                'client_key' => $this->midtrans->isConfigured() ? config('midtrans.client_key') : null,
            ],
        ]);
    }
}
