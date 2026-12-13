import {
  CheckCircle2,
  Clock,
  CreditCard,
  Receipt,
  RefreshCw,
  Search,
  Wallet,
} from 'lucide-react'
import type { Order, OrderSummaryStats } from '../types/payment'
import {
  formatChannelName,
  formatDateTime,
  formatIDR,
  ORDER_STATUS_META,
} from '../utils/format'

interface TransactionHistoryProps {
  orders: Order[]
  stats?: OrderSummaryStats
  statusFilter: string
  onStatusFilterChange: (status: string) => void
  searchQuery: string
  onSearchChange: (query: string) => void
  isLoading: boolean
  isSyncing: boolean
  onSelectOrder: (order: Order) => void
  onSyncOrder: (orderNumber: string) => void
}

const STATUS_TABS = [
  { id: 'all', label: 'Semua' },
  { id: 'paid', label: 'Lunas' },
  { id: 'pending', label: 'Menunggu Bayar' },
  { id: 'expired', label: 'Kadaluarsa' },
  { id: 'cancelled', label: 'Dibatalkan' },
]

export function TransactionHistory({
  orders,
  stats,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
  isLoading,
  isSyncing,
  onSelectOrder,
  onSyncOrder,
}: TransactionHistoryProps) {
  return (
    <section className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Total Pendapatan
            </span>
            <Wallet className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {formatIDR(stats?.total_revenue ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Transaksi Lunas
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {stats?.paid_orders ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Menunggu Pembayaran
            </span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {stats?.pending_orders ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Total Pesanan
            </span>
            <Receipt className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {stats?.total_orders ?? 0}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:flex-row md:items-center">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onStatusFilterChange(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari invoice atau nama pembeli..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Memuat riwayat transaksi...
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center">
            <Receipt className="mx-auto mb-3 h-10 w-10 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">
              Belum ada transaksi
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Buat pesanan dari menu Katalog & Checkout untuk melihat riwayat pembayaran di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold text-slate-500">
                  <th className="px-5 py-3.5">Invoice</th>
                  <th className="px-5 py-3.5">Pembeli</th>
                  <th className="px-5 py-3.5">Metode</th>
                  <th className="px-5 py-3.5">Total</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status]
                  return (
                    <tr
                      key={order.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs font-bold text-slate-900">
                          {order.order_number}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatDateTime(order.created_at)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-xs font-semibold text-slate-900">
                          {order.customer_name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {order.customer_email}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-700">
                        {formatChannelName(order.latest_payment?.payment_channel)}
                      </td>
                      <td className="px-5 py-4 text-xs font-bold text-slate-900">
                        {formatIDR(order.total_amount)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta.className}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {order.status === 'pending' && (
                            <button
                              type="button"
                              disabled={isSyncing}
                              onClick={() => onSyncOrder(order.order_number)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                              title="Cek Status Terbaru"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                              <span>Cek</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectOrder(order)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                              order.status === 'pending'
                                ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                            <span>
                              {order.status === 'pending' ? 'Bayar' : 'Detail'}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
