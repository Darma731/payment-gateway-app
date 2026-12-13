import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createOrder,
  fetchHealth,
  fetchOrders,
  fetchProducts,
  initiatePayment,
  simulatePayment,
  syncOrderStatus,
} from '../api/paymentApi'
import type { CreateOrderPayload } from '../types/payment'

export function useGatewayHealth() {
  return useQuery({
    queryKey: ['gateway-health'],
    queryFn: fetchHealth,
    staleTime: 30_000,
    retry: 2,
  })
}

export function useProducts(category: string, search: string) {
  return useQuery({
    queryKey: ['products', category, search],
    queryFn: () => fetchProducts({ category, search }),
  })
}

export function useOrders(status: string, search: string) {
  return useQuery({
    queryKey: ['orders', status, search],
    queryFn: () => fetchOrders({ status, search }),
  })
}

export function useCreateOrder() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateOrderPayload) => createOrder(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['products'] })
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })
}

export function useInitiatePayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      orderNumber,
      preferredChannel,
    }: {
      orderNumber: string
      preferredChannel?: string
    }) => initiatePayment(orderNumber, preferredChannel),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })
}

export function useSyncOrderStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (orderNumber: string) => syncOrderStatus(orderNumber),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      void queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}

export function useSimulatePayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      orderNumber,
      action,
      paymentChannel,
    }: {
      orderNumber: string
      action: 'settlement' | 'pending' | 'expire' | 'cancel' | 'deny'
      paymentChannel?: string
    }) => simulatePayment(orderNumber, action, paymentChannel),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      void queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}
