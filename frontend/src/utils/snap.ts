export interface SnapCallbacks {
  onSuccess?: (result: Record<string, unknown>) => void
  onPending?: (result: Record<string, unknown>) => void
  onError?: (result: Record<string, unknown>) => void
  onClose?: () => void
}

declare global {
  interface Window {
    snap?: {
      pay: (snapToken: string, callbacks?: SnapCallbacks) => void
    }
  }
}

let loadedKey: string | null = null

export function loadMidtransSnap(
  clientKey: string,
  isProduction: boolean,
): Promise<void> {
  if (window.snap && loadedKey === clientKey) {
    return Promise.resolve()
  }

  return new Promise((resolve, reject) => {
    const existing = document.getElementById('midtrans-snap-script')
    if (existing) {
      existing.remove()
    }

    const script = document.createElement('script')
    script.id = 'midtrans-snap-script'
    script.src = isProduction
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js'
    script.setAttribute('data-client-key', clientKey)
    script.async = true
    script.onload = () => {
      loadedKey = clientKey
      resolve()
    }
    script.onerror = () => {
      reject(new Error('Gagal memuat skrip Midtrans Snap.js'))
    }

    document.head.appendChild(script)
  })
}
