import { useState } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react'
import type { GatewayConfig, Order, PaymentChannel } from '../types/payment'
import {
  formatChannelName,
  formatDateTime,
  formatIDR,
  ORDER_STATUS_META,
  PAYMENT_CHANNELS,
} from '../utils/format'
import { loadMidtransSnap } from '../utils/snap'

interface PaymentModalProps {
  order: Order | null
  gateway?: GatewayConfig
  isSimulating: boolean
  isSyncing: boolean
  onClose: () => void
  onSimulate: (
    orderNumber: string,
    action: 'settlement' | 'pending' | 'expire' | 'cancel' | 'deny',
    paymentChannel?: string,
  ) => Promise<void>
  onSync: (orderNumber: string) => Promise<void>
  onGoToHistory: () => void
}

export function PaymentModal(props: PaymentModalProps) {
  if (!props.order) return null
  return <PaymentModalInner key={props.order.order_number} {...props} order={props.order} />
}

function PaymentModalInner({
  order,
  gateway,
  isSimulating,
  isSyncing,
  onClose,
  onSimulate,
  onSync,
  onGoToHistory,
}: Omit<PaymentModalProps, 'order'> & { order: Order }) {
  const [copied, setCopied] = useState(false)
  const [snapBusy, setSnapBusy] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const [selectedChannel, setSelectedChannel] = useState<PaymentChannel>(
    (order.latest_payment?.payment_channel as PaymentChannel) || 'qris',
  )

  const payment = order.latest_payment
  const statusMeta = ORDER_STATUS_META[order.status]
  const isMidtransReal =
    payment?.provider === 'midtrans' &&
    Boolean(payment.snap_token) &&
    Boolean(gateway?.client_key)

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard may be blocked in non-HTTPS contexts; ignore silently
    }
  }

  const handleOpenMidtransSnap = async () => {
    if (!payment?.snap_token || !gateway?.client_key) return

    setModalError(null)
    setSnapBusy(true)
    try {
      await loadMidtransSnap(gateway.client_key, gateway.is_production)
      if (!window.snap) {
        throw new Error('Midtrans Snap tidak tersedia di browser.')
      }

      window.snap.pay(payment.snap_token, {
        onSuccess: () => {
          void onSync(order.order_number)
        },
        onPending: () => {
          void onSync(order.order_number)
        },
        onError: () => {
          setModalError('Pembayaran gagal diproses oleh Midtrans.')
          void onSync(order.order_number)
        },
        onClose: () => {
          void onSync(order.order_number)
        },
      })
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : 'Gagal membuka popup Midtrans.',
      )
    } finally {
      setSnapBusy(false)
    }
  }

  const virtualAccountNumber = (() => {
    if (payment?.va_number) return payment.va_number
    const suffix = String(order.id * 7919 % 100000000).padStart(8, '0')
    switch (selectedChannel) {
      case 'bca_va':
        return `80777${suffix}`
      case 'bni_va':
        return `88080${suffix}`
      case 'bri_va':
        return `26215${suffix}`
      case 'mandiri_va':
        return `70012${suffix}`
      default:
        return null
    }
  })()

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h3
                id="payment-modal-title"
                className="text-base font-bold text-slate-900"
              >
                Invoice {order.order_number}
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusMeta.className}`}
              >
                {statusMeta.label}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Dibuat pada {formatDateTime(order.created_at)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Amount & Customer Summary */}
          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2">
            <div>
              <span className="text-xs font-medium text-slate-500">
                Total Tagihan
              </span>
              <p className="mt-1 text-2xl font-extrabold text-indigo-700">
                {formatIDR(order.total_amount)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Termasuk biaya layanan {formatIDR(order.admin_fee)}
              </p>
            </div>
            <div className="text-xs text-slate-600 sm:text-right">
              <p className="font-semibold text-slate-900">
                {order.customer_name}
              </p>
              <p className="mt-0.5">{order.customer_email}</p>
              <p className="mt-0.5">{order.customer_phone}</p>
            </div>
          </div>

          {/* Items list */}
          <div className="rounded-xl border border-slate-100 bg-white">
            <div className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-600">
              Rincian Pesanan
            </div>
            <div className="divide-y divide-slate-100 px-4">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      {item.product_name}
                    </p>
                    <p className="text-slate-500">
                      {item.quantity} × {formatIDR(item.unit_price)}
                    </p>
                  </div>
                  <span className="font-semibold text-slate-900">
                    {formatIDR(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {modalError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{modalError}</span>
            </div>
          )}

          {/* Paid Receipt State */}
          {order.status === 'paid' ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-center">
              <CheckCircle2 className="mx-auto mb-2.5 h-11 w-11 text-emerald-600" />
              <h4 className="text-base font-bold text-emerald-900">
                Pembayaran Berhasil Diterima!
              </h4>
              <p className="mt-1 text-xs text-emerald-800">
                Metode: {formatChannelName(payment?.payment_channel)} • Lunas pada{' '}
                {formatDateTime(order.paid_at)}
              </p>
              {payment?.transaction_id && (
                <p className="mt-1 font-mono text-[11px] text-emerald-700">
                  ID Transaksi: {payment.transaction_id}
                </p>
              )}

              <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onGoToHistory()
                  }}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Lihat di Riwayat Transaksi
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  Tutup
                </button>
              </div>
            </div>
          ) : order.status !== 'pending' ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center">
              <XCircle className="mx-auto mb-2 h-10 w-10 text-slate-400" />
              <h4 className="text-sm font-bold text-slate-800">
                Transaksi Berstatus {statusMeta.label}
              </h4>
              <p className="mt-1 text-xs text-slate-500">
                Stok produk telah dikembalikan secara otomatis. Silakan buat pesanan baru jika ingin melanjutkan.
              </p>
            </div>
          ) : isMidtransReal ? (
            /* Real Midtrans Snap Payment */
            <div className="space-y-4 rounded-2xl border border-sky-200 bg-sky-50/50 p-5">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Pembayaran Midtrans Snap ({gateway?.mode === 'production' ? 'Production' : 'Sandbox'})
                  </h4>
                  <p className="mt-1 text-xs text-slate-600">
                    Klik tombol di bawah untuk membuka popup pembayaran resmi Midtrans (QRIS, Virtual Account, GoPay, Kartu Kredit).
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={snapBusy}
                  onClick={handleOpenMidtransSnap}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
                >
                  {snapBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  <span>Buka Midtrans Snap</span>
                </button>

                {payment?.snap_redirect_url && (
                  <a
                    href={payment.snap_redirect_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <span>Halaman Snap</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}

                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => void onSync(order.order_number)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                  />
                  <span>Cek Status</span>
                </button>
              </div>
            </div>
          ) : (
            /* Built-in Payment Gateway Simulator */
            <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/40 p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    <Clock className="h-3 w-3" />
                    Simulator Payment Gateway Lokal
                  </span>
                  <h4 className="mt-2 text-sm font-bold text-slate-900">
                    Selesaikan Pembayaran ({formatChannelName(selectedChannel)})
                  </h4>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Mode simulasi aktif karena `MIDTRANS_SERVER_KEY` belum diisi di `backend/.env`.
                  </p>
                </div>

                <select
                  value={selectedChannel}
                  onChange={(e) =>
                    setSelectedChannel(e.target.value as PaymentChannel)
                  }
                  className="rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
                >
                  {PAYMENT_CHANNELS.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Channel Detail Card */}
              {selectedChannel === 'qris' ? (
                <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4 text-center sm:flex-row sm:text-left">
                  <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/50 text-indigo-700">
                    <QrCode className="h-16 w-16" />
                  </div>
                  <div className="mt-3 sm:mt-0 sm:ml-4">
                    <p className="text-xs font-bold text-slate-900">
                      QRIS Simulasi PayFlow
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Token Snap:{' '}
                      <span className="font-mono text-slate-700">
                        {payment?.snap_token ?? 'SIM-SNAP'}
                      </span>
                    </p>
                    <p className="mt-1.5 text-xs text-slate-500">
                      Klik tombol <strong>Bayar Sekarang (Settlement)</strong> di bawah untuk mensimulasikan pembayaran berhasil dan memperbarui database secara real-time.
                    </p>
                  </div>
                </div>
              ) : virtualAccountNumber ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
                  <div>
                    <span className="text-[11px] font-medium text-slate-500">
                      Nomor Virtual Account ({formatChannelName(selectedChannel)})
                    </span>
                    <p className="mt-0.5 font-mono text-lg font-bold tracking-wider text-slate-900">
                      {virtualAccountNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopy(virtualAccountNumber)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Salin VA</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
                  Channel pembayaran: <strong>{formatChannelName(selectedChannel)}</strong> •
                  Token: <span className="font-mono">{payment?.snap_token}</span>
                </div>
              )}

              {/* Simulation Action Buttons */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={isSimulating}
                  onClick={() =>
                    void onSimulate(
                      order.order_number,
                      'settlement',
                      selectedChannel,
                    )
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60 sm:col-span-2"
                >
                  {isSimulating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>Bayar Sekarang (Simulasi Settlement)</span>
                </button>

                <button
                  type="button"
                  disabled={isSimulating}
                  onClick={() =>
                    void onSimulate(order.order_number, 'expire', selectedChannel)
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <Clock className="h-3.5 w-3.5 text-amber-600" />
                  <span>Simulasi Kadaluarsa</span>
                </button>

                <button
                  type="button"
                  disabled={isSimulating}
                  onClick={() =>
                    void onSimulate(order.order_number, 'cancel', selectedChannel)
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Batalkan Pesanan</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
