<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $products = [
            [
                'name' => 'Paket Cloud Hosting Pro',
                'slug' => 'paket-cloud-hosting-pro',
                'description' => 'Server NVMe 4 vCPU, RAM 8 GB, bandwidth unlimited, SSL gratis, dan backup harian otomatis selama 1 tahun.',
                'price' => 250000,
                'stock' => 50,
                'category' => 'Layanan Cloud',
                'badge' => 'Terlaris',
                'image_url' => 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80',
                'is_active' => true,
            ],
            [
                'name' => 'UI Kit Dashboard Fintech',
                'slug' => 'ui-kit-dashboard-fintech',
                'description' => '120+ komponen React & Tailwind CSS siap pakai untuk aplikasi kasir, billing, dan payment gateway.',
                'price' => 149000,
                'stock' => 100,
                'category' => 'Produk Digital',
                'badge' => 'Populer',
                'image_url' => 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80',
                'is_active' => true,
            ],
            [
                'name' => 'Lisensi API Payment Starter',
                'slug' => 'lisensi-api-payment-starter',
                'description' => 'Boilerplate integrasi multi-channel QRIS, Virtual Account, dan E-Wallet dengan webhook verifier.',
                'price' => 350000,
                'stock' => 35,
                'category' => 'Produk Digital',
                'badge' => 'Baru',
                'image_url' => 'https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?auto=format&fit=crop&w=800&q=80',
                'is_active' => true,
            ],
            [
                'name' => 'Konsultasi Arsitektur Sistem',
                'slug' => 'konsultasi-arsitektur-sistem',
                'description' => 'Sesi privat 90 menit review keamanan transaksi, rekonsiliasi saldo, dan skalabilitas backend.',
                'price' => 500000,
                'stock' => 15,
                'category' => 'Jasa & Konsultasi',
                'badge' => null,
                'image_url' => 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=800&q=80',
                'is_active' => true,
            ],
            [
                'name' => 'Domain .COM + DNS Premium',
                'slug' => 'domain-com-dns-premium',
                'description' => 'Registrasi domain .COM selama 1 tahun lengkap dengan perlindungan WHOIS dan Anycast DNS.',
                'price' => 185000,
                'stock' => 80,
                'category' => 'Layanan Cloud',
                'badge' => null,
                'image_url' => 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
                'is_active' => true,
            ],
            [
                'name' => 'Sertifikat SSL Wildcard 1 Tahun',
                'slug' => 'sertifikat-ssl-wildcard',
                'description' => 'Enkripsi 256-bit untuk domain utama dan seluruh subdomain Anda, kompatibel dengan semua browser modern.',
                'price' => 420000,
                'stock' => 25,
                'category' => 'Keamanan',
                'badge' => 'Rekomendasi',
                'image_url' => 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80',
                'is_active' => true,
            ],
        ];

        foreach ($products as $product) {
            Product::updateOrCreate(
                ['slug' => $product['slug']],
                $product
            );
        }
    }
}
