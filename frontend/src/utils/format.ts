import type { OrderStatus, PaymentChannel } from '../types/payment'

const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatIDR(amount: number): string {
  return idrFormatter.format(amount)
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-'
  return dateFormatter.format(new Date(iso))
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  paid: {
    label: 'Lunas',
    className: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
  },
  pending: {
    label: 'Menunggu Bayar',
    className: 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20',
  },
  failed: {
    label: 'Gagal',
    className: 'bg-rose-50 text-rose-700 ring-1 ring-rose-600/20',
  },
  expired: {
    label: 'Kadaluarsa',
    className: 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20',
  },
  cancelled: {
    label: 'Dibatalkan',
    className: 'bg-slate-100 text-slate-600 ring-1 ring-slate-500/20',
  },
  refunded: {
    label: 'Refund',
    className: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/20',
  },
}

export const PAYMENT_CHANNELS: Array<{
  id: PaymentChannel
  label: string
  subtitle: string
}> = [
  { id: 'qris', label: 'QRIS (Instan)', subtitle: 'Scan QR dari semua e-wallet & m-banking' },
  { id: 'bca_va', label: 'BCA Virtual Account', subtitle: 'Verifikasi otomatis via ATM / myBCA' },
  { id: 'bni_va', label: 'BNI Virtual Account', subtitle: 'Transfer VA via BNI Mobile Banking' },
  { id: 'bri_va', label: 'BRI Virtual Account', subtitle: 'Transfer BRIVA via BRImo' },
  { id: 'mandiri_va', label: 'Mandiri Bill / VA', subtitle: 'Bayar via Livin by Mandiri' },
  { id: 'gopay', label: 'GoPay / E-Wallet', subtitle: 'Pembayaran instan dari saldo GoPay' },
  { id: 'credit_card', label: 'Kartu Kredit / Debit', subtitle: 'Visa, Mastercard, JCB (3DS Secure)' },
]

export function formatChannelName(channel: string | null | undefined): string {
  if (!channel) return 'Midtrans Snap'
  const found = PAYMENT_CHANNELS.find((item) => item.id === channel)
  if (found) return found.label
  return channel.replace(/_/g, ' ').toUpperCase()
}
