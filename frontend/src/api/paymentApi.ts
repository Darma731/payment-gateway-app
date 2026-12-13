import { apiClient } from './client'
import type {
  CreateOrderPayload,
  GatewayMode,
  HealthResponse,
  Order,
  OrderSummaryStats,
  Product,
} from '../types/payment'

export async function fetchHealth(): Promise<HealthResponse> {
  const { data } = await apiClient.get<HealthResponse>('/health')
  return data
}

export async function fetchProducts(params?: {
  category?: string
  search?: string
}): Promise<{ data: Product[]; categories: string[] }> {
  const { data } = await apiClient.get<{ data: Product[]; categories: string[] }>(
    '/products',
    { params },
  )
  return data
}

export async function fetchOrders(params?: {
  status?: string
  search?: string
}): Promise<{ data: Order[]; stats: OrderSummaryStats }> {
  const { data } = await apiClient.get<{
    data: Order[]
    stats: OrderSummaryStats
  }>('/orders', { params })
  return data
}

export async function fetchOrder(orderNumber: string): Promise<{
  data: Order
  gateway: { mode: GatewayMode; client_key: string | null }
}> {
  const { data } = await apiClient.get<{
    data: Order
    gateway: { mode: GatewayMode; client_key: string | null }
  }>(`/orders/${orderNumber}`)
  return data
}

export async function createOrder(payload: CreateOrderPayload): Promise<{
  message: string
  data: Order
  gateway: { mode: GatewayMode; client_key: string | null }
}> {
  const { data } = await apiClient.post<{
    message: string
    data: Order
    gateway: { mode: GatewayMode; client_key: string | null }
  }>('/orders', payload)
  return data
}

export async function initiatePayment(
  orderNumber: string,
  preferredChannel?: string,
): Promise<{
  data: Order
  gateway: { mode: GatewayMode; client_key: string | null }
}> {
  const { data } = await apiClient.post<{
    data: Order
    gateway: { mode: GatewayMode; client_key: string | null }
  }>(`/orders/${orderNumber}/pay`, { preferred_channel: preferredChannel })
  return data
}

export async function syncOrderStatus(orderNumber: string): Promise<{
  message: string
  data: Order
}> {
  const { data } = await apiClient.post<{ message: string; data: Order }>(
    `/orders/${orderNumber}/sync`,
  )
  return data
}

export async function simulatePayment(
  orderNumber: string,
  action: 'settlement' | 'pending' | 'expire' | 'cancel' | 'deny',
  paymentChannel?: string,
): Promise<{ message: string; data: Order }> {
  const { data } = await apiClient.post<{ message: string; data: Order }>(
    `/orders/${orderNumber}/simulate`,
    { action, payment_channel: paymentChannel },
  )
  return data
}
