<?php

use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\ProductController;
use App\Services\MidtransService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/health', function (MidtransService $midtrans) {
    return response()->json([
        'status' => 'ok',
        'app_name' => config('app.name'),
        'gateway' => [
            'provider' => 'midtrans',
            'mode' => $midtrans->getMode(),
            'is_configured' => $midtrans->isConfigured(),
            'is_production' => (bool) config('midtrans.is_production', false),
            'allow_simulation' => $midtrans->allowSimulation(),
            'client_key' => $midtrans->isConfigured() ? config('midtrans.client_key') : null,
            'admin_fee' => (int) config('midtrans.admin_fee', 2500),
        ],
    ]);
});

Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/{product}', [ProductController::class, 'show']);

Route::get('/orders', [OrderController::class, 'index']);
Route::post('/orders', [OrderController::class, 'store']);
Route::get('/orders/{orderNumber}', [OrderController::class, 'show']);

Route::post('/orders/{orderNumber}/pay', [PaymentController::class, 'initiate']);
Route::post('/orders/{orderNumber}/sync', [PaymentController::class, 'sync']);
Route::post('/orders/{orderNumber}/simulate', [PaymentController::class, 'simulate']);

Route::post('/payments/midtrans/webhook', [PaymentController::class, 'webhook']);

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');
