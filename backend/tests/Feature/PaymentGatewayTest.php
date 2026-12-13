<?php

namespace Tests\Feature;

use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Tests\TestCase;

class PaymentGatewayTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Config::set('midtrans.server_key', '');
        Config::set('midtrans.client_key', '');
        Config::set('midtrans.allow_simulation', true);
        Config::set('midtrans.admin_fee', 2500);
    }

    public function test_health_and_products_endpoints_work(): void
    {
        Product::create([
            'name' => 'Produk Uji',
            'slug' => 'produk-uji',
            'description' => 'Deskripsi uji',
            'price' => 100000,
            'stock' => 10,
            'category' => 'Produk Digital',
            'is_active' => true,
        ]);

        $this->getJson('/api/health')
            ->assertOk()
            ->assertJsonPath('status', 'ok')
            ->assertJsonPath('gateway.mode', 'simulation');

        $this->getJson('/api/products')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Produk Uji');
    }

    public function test_can_create_order_and_simulate_settlement(): void
    {
        $product = Product::create([
            'name' => 'Paket Cloud',
            'slug' => 'paket-cloud',
            'price' => 200000,
            'stock' => 5,
            'category' => 'Layanan Cloud',
            'is_active' => true,
        ]);

        $createResponse = $this->postJson('/api/orders', [
            'customer_name' => 'Budi Santoso',
            'customer_email' => 'budi@example.com',
            'customer_phone' => '081234567890',
            'preferred_channel' => 'qris',
            'items' => [
                ['product_id' => $product->id, 'quantity' => 2],
            ],
        ]);

        $createResponse->assertCreated()
            ->assertJsonPath('data.subtotal', 400000)
            ->assertJsonPath('data.admin_fee', 2500)
            ->assertJsonPath('data.total_amount', 402500)
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.latest_payment.provider', 'simulator');

        $this->assertEquals(3, $product->fresh()->stock);

        $orderNumber = $createResponse->json('data.order_number');

        $this->postJson("/api/orders/{$orderNumber}/simulate", [
            'action' => 'settlement',
            'payment_channel' => 'qris',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'paid')
            ->assertJsonPath('data.latest_payment.transaction_status', 'settlement');
    }

    public function test_expire_simulation_restores_stock(): void
    {
        $product = Product::create([
            'name' => 'Lisensi API',
            'slug' => 'lisensi-api',
            'price' => 150000,
            'stock' => 4,
            'category' => 'Produk Digital',
            'is_active' => true,
        ]);

        $createResponse = $this->postJson('/api/orders', [
            'customer_name' => 'Siti Aminah',
            'customer_email' => 'siti@example.com',
            'customer_phone' => '081298765432',
            'items' => [
                ['product_id' => $product->id, 'quantity' => 2],
            ],
        ])->assertCreated();

        $this->assertEquals(2, $product->fresh()->stock);
        $orderNumber = $createResponse->json('data.order_number');

        $this->postJson("/api/orders/{$orderNumber}/simulate", [
            'action' => 'expire',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'expired');

        $this->assertEquals(4, $product->fresh()->stock);
    }

    public function test_midtrans_webhook_verifies_signature(): void
    {
        $product = Product::create([
            'name' => 'Domain COM',
            'slug' => 'domain-com',
            'price' => 100000,
            'stock' => 5,
            'category' => 'Layanan Cloud',
            'is_active' => true,
        ]);

        $orderResponse = $this->postJson('/api/orders', [
            'customer_name' => 'Andi Wijaya',
            'customer_email' => 'andi@example.com',
            'customer_phone' => '081211112222',
            'items' => [
                ['product_id' => $product->id, 'quantity' => 1],
            ],
        ])->assertCreated();

        $orderNumber = $orderResponse->json('data.order_number');
        $grossAmount = '102500.00';
        $statusCode = '200';
        $serverKey = 'SB-Mid-server-TestKey123';

        Config::set('midtrans.server_key', $serverKey);

        $this->postJson('/api/payments/midtrans/webhook', [
            'order_id' => $orderNumber,
            'status_code' => $statusCode,
            'gross_amount' => $grossAmount,
            'signature_key' => 'invalid-signature',
            'transaction_status' => 'settlement',
        ])->assertStatus(403);

        $validSignature = hash('sha512', $orderNumber.$statusCode.$grossAmount.$serverKey);

        $this->postJson('/api/payments/midtrans/webhook', [
            'order_id' => $orderNumber,
            'status_code' => $statusCode,
            'gross_amount' => $grossAmount,
            'signature_key' => $validSignature,
            'transaction_status' => 'settlement',
            'payment_type' => 'bank_transfer',
            'va_numbers' => [
                ['bank' => 'bca', 'va_number' => '8077712345678'],
            ],
        ])
            ->assertOk()
            ->assertJsonPath('transaction_status', 'settlement');

        $this->getJson("/api/orders/{$orderNumber}")
            ->assertOk()
            ->assertJsonPath('data.status', 'paid')
            ->assertJsonPath('data.latest_payment.bank', 'BCA');
    }
}
