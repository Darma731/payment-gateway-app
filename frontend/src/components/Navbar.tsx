import {
  CreditCard,
  History,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react'
import type { GatewayConfig } from '../types/payment'

export type ActiveTab = 'store' | 'history'

interface NavbarProps {
  activeTab: ActiveTab
  onTabChange: (tab: ActiveTab) => void
  cartCount: number
  gateway?: GatewayConfig
  isHealthError: boolean
}

export function Navbar({
  activeTab,
  onTabChange,
  cartCount,
  gateway,
  isHealthError,
}: NavbarProps) {
  const modeBadge = (() => {
    if (isHealthError) {
      return {
        label: 'Backend Offline',
        classes: 'bg-rose-50 text-rose-700 ring-rose-600/20',
        dot: 'bg-rose-500',
      }
    }
    if (!gateway) {
      return {
        label: 'Memeriksa Gateway...',
        classes: 'bg-slate-100 text-slate-600 ring-slate-500/20',
        dot: 'bg-slate-400',
      }
    }
    if (gateway.mode === 'production') {
      return {
        label: 'Midtrans Production',
        classes: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
        dot: 'bg-emerald-500',
      }
    }
    if (gateway.mode === 'sandbox') {
      return {
        label: 'Midtrans Sandbox',
        classes: 'bg-sky-50 text-sky-700 ring-sky-600/20',
        dot: 'bg-sky-500',
      }
    }
    return {
      label: 'Mode Simulasi Aktif',
      classes: 'bg-amber-50 text-amber-800 ring-amber-600/20',
      dot: 'bg-amber-500',
    }
  })()

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                PayFlow
              </h1>
              <span className="hidden rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 sm:inline-block">
                Payment Gateway
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Checkout & Pembayaran Multi-Channel Terintegrasi
            </p>
          </div>
        </div>

        <nav className="flex items-center gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => onTabChange('store')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeTab === 'store'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Store className="h-4 w-4" />
            <span>Katalog & Checkout</span>
            {cartCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-xs font-semibold text-white">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onTabChange('history')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeTab === 'history'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="h-4 w-4" />
            <span>Riwayat Transaksi</span>
          </button>
        </nav>

        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${modeBadge.classes}`}
          >
            <span className={`h-2 w-2 rounded-full ${modeBadge.dot}`} />
            {gateway?.mode === 'simulation' ? (
              <Sparkles className="h-3.5 w-3.5" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5" />
            )}
            <span>{modeBadge.label}</span>
          </span>

          <div className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 md:inline-flex">
            <ShoppingBag className="h-3.5 w-3.5 text-indigo-600" />
            <span>{cartCount} Item</span>
          </div>
        </div>
      </div>
    </header>
  )
}
