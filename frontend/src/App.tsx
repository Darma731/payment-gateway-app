import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AlertTriangle } from 'lucide-react'
import { getErrorMessage } from './api/client'
import { CheckoutPanel } from './components/CheckoutPanel'
import { Navbar, type ActiveTab } from './components/Navbar'
import { PaymentModal } from './components/PaymentModal'
import { ProductCatalog } from './components/ProductCatalog'
import { TransactionHistory } from './components/TransactionHistory'
import {
  useCreateOrder,
  useGatewayHealth,
  useOrders,
  useProducts,
  useSimulatePayment,
  useSyncOrderStatus,
} from './hooks/usePaymentGateway'
import type { CartItem, CreateOrderPayload, Order, Product } from './types/payment'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
})

function PaymentGatewayWorkspace() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('store')
  const [selectedCategory, setSelectedCategory] = useState('Semua')
  const [productSearch, setProductSearch] = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState('all')
  const [orderSearch, setOrderSearch] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [activeOrder, setActiveOrder] = useState<Order | null>(null)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)

  const healthQuery = useGatewayHealth()
  const productsQuery = useProducts(selectedCategory, productSearch)
  const ordersQuery = useOrders(orderStatusFilter, orderSearch)

  const createOrderMutation = useCreateOrder()
  const simulateMutation = useSimulatePayment()
  const syncMutation = useSyncOrderStatus()

  const gateway = healthQuery.data?.gateway
  const adminFee = gateway?.admin_fee ?? 2500
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  const handleAddToCart = (product: Product) => {
    setCheckoutError(null)
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id)
      if (existing) {
        if (existing.quantity >= product.stock) return prev
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        )
      }
      return [...prev, { product, quantity: 1 }]
    })
  }

  const handleUpdateQuantity = (productId: number, delta: number) => {
    setCheckoutError(null)
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item
          const nextQty = item.quantity + delta
          if (nextQty <= 0) return null
          return {
            ...item,
            quantity: Math.min(nextQty, item.product.stock),
          }
        })
        .filter((item): item is CartItem => item !== null),
    )
  }

  const handleRemoveItem = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId))
  }

  const handleSubmitOrder = async (payload: CreateOrderPayload) => {
    setCheckoutError(null)
    try {
      const result = await createOrderMutation.mutateAsync(payload)
      setCart([])
      setActiveOrder(result.data)
    } catch (error) {
      setCheckoutError(getErrorMessage(error))
    }
  }

  const handleSimulate = async (
    orderNumber: string,
    action: 'settlement' | 'pending' | 'expire' | 'cancel' | 'deny',
    paymentChannel?: string,
  ) => {
    const result = await simulateMutation.mutateAsync({
      orderNumber,
      action,
      paymentChannel,
    })
    setActiveOrder(result.data)
  }

  const handleSync = async (orderNumber: string) => {
    const result = await syncMutation.mutateAsync(orderNumber)
    if (activeOrder?.order_number === orderNumber) {
      setActiveOrder(result.data)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        cartCount={cartCount}
        gateway={gateway}
        isHealthError={healthQuery.isError}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {healthQuery.isError && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-bold">Koneksi ke Backend Laravel Terputus</p>
              <p className="mt-0.5 text-xs">
                Pastikan server Laravel berjalan di port 8000 (`php artisan serve`).
              </p>
            </div>
          </div>
        )}

        {activeTab === 'store' ? (
          <div className="grid items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 xl:col-span-8">
              <ProductCatalog
                products={productsQuery.data?.data ?? []}
                categories={productsQuery.data?.categories ?? []}
                selectedCategory={selectedCategory}
                onCategoryChange={setSelectedCategory}
                searchQuery={productSearch}
                onSearchChange={setProductSearch}
                isLoading={productsQuery.isLoading}
                cart={cart}
                onAddToCart={handleAddToCart}
                onUpdateQuantity={handleUpdateQuantity}
              />
            </div>

            <div className="lg:col-span-5 xl:col-span-4">
              <CheckoutPanel
                cart={cart}
                adminFee={adminFee}
                isSubmitting={createOrderMutation.isPending}
                errorMessage={checkoutError}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveItem={handleRemoveItem}
                onClearCart={() => setCart([])}
                onSubmitOrder={handleSubmitOrder}
              />
            </div>
          </div>
        ) : (
          <TransactionHistory
            orders={ordersQuery.data?.data ?? []}
            stats={ordersQuery.data?.stats}
            statusFilter={orderStatusFilter}
            onStatusFilterChange={setOrderStatusFilter}
            searchQuery={orderSearch}
            onSearchChange={setOrderSearch}
            isLoading={ordersQuery.isLoading}
            isSyncing={syncMutation.isPending}
            onSelectOrder={(order) => setActiveOrder(order)}
            onSyncOrder={(orderNumber) => void handleSync(orderNumber)}
          />
        )}
      </main>

      <PaymentModal
        order={activeOrder}
        gateway={gateway}
        isSimulating={simulateMutation.isPending}
        isSyncing={syncMutation.isPending}
        onClose={() => setActiveOrder(null)}
        onSimulate={handleSimulate}
        onSync={handleSync}
        onGoToHistory={() => setActiveTab('history')}
      />
    </div>
  )
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PaymentGatewayWorkspace />
    </QueryClientProvider>
  )
}

export default App
