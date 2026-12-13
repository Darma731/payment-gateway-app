export type GatewayMode = 'sandbox' | 'production' | 'simulation'

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'expired'
  | 'cancelled'
  | 'refunded'

export type PaymentChannel =
  | 'qris'
  | 'bca_va'
  | 'bni_va'
  | 'bri_va'
  | 'mandiri_va'
  | 'gopay'
  | 'credit_card'

export interface GatewayConfig {
  provider: 'midtrans'
  mode: GatewayMode
  is_configured: boolean
  is_production: boolean
  allow_simulation: boolean
  client_key: string | null
  admin_fee: number
}

export interface HealthResponse {
  status: string
  app_name: string
  gateway: GatewayConfig
}

export interface Product {
  id: number
  name: string
  slug: string
  description: string | null
  price: number
  stock: number
  category: string
  badge: string | null
  image_url: string | null
  is_active: boolean
}

export interface CartItem {
  product: Product
  quantity: number
}

export interface OrderItem {
  id: number
  order_id: number
  product_id: number | null
  product_name: string
  unit_price: number
  quantity: number
  subtotal: number
}

export interface Payment {
  id: number
  order_id: number
  provider: 'midtrans' | 'simulator'
  payment_channel: string | null
  snap_token: string | null
  snap_redirect_url: string | null
  transaction_id: string | null
  transaction_status: string
  fraud_status: string | null
  gross_amount: number
  va_number: string | null
  bank: string | null
  qr_string: string | null
  expires_at: string | null
  settled_at: string | null
  created_at: string
  updated_at: string
}

export interface Order {
  id: number
  order_number: string
  customer_name: string
  customer_email: string
  customer_phone: string
  notes: string | null
  subtotal: number
  admin_fee: number
  total_amount: number
  status: OrderStatus
  paid_at: string | null
  created_at: string
  updated_at: string
  items: OrderItem[]
  latest_payment: Payment | null
}

export interface OrderSummaryStats {
  total_orders: number
  paid_orders: number
  pending_orders: number
  total_revenue: number
}

export interface CreateOrderPayload {
  customer_name: string
  customer_email: string
  customer_phone: string
  notes?: string
  preferred_channel?: PaymentChannel
  items: Array<{
    product_id: number
    quantity: number
  }>
}
