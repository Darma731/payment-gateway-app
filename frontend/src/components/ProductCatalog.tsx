import { Minus, Package, Plus, Search, ShoppingCart } from 'lucide-react'
import type { CartItem, Product } from '../types/payment'
import { formatIDR } from '../utils/format'

interface ProductCatalogProps {
  products: Product[]
  categories: string[]
  selectedCategory: string
  onCategoryChange: (category: string) => void
  searchQuery: string
  onSearchChange: (query: string) => void
  isLoading: boolean
  cart: CartItem[]
  onAddToCart: (product: Product) => void
  onUpdateQuantity: (productId: number, delta: number) => void
}

export function ProductCatalog({
  products,
  categories,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  isLoading,
  cart,
  onAddToCart,
  onUpdateQuantity,
}: ProductCatalogProps) {
  const allCategories = ['Semua', ...categories]

  const getCartQuantity = (productId: number) =>
    cart.find((item) => item.product.id === productId)?.quantity ?? 0

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Pilih Produk & Layanan
            </h2>
            <p className="text-sm text-slate-500">
              Tambahkan produk ke keranjang untuk langsung menguji alur checkout & pembayaran.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari produk atau layanan..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {allCategories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => onCategoryChange(category)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCategory === category
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="mb-4 h-36 rounded-xl bg-slate-200" />
              <div className="mb-2 h-5 w-2/3 rounded bg-slate-200" />
              <div className="mb-4 h-4 w-full rounded bg-slate-100" />
              <div className="h-9 w-full rounded-xl bg-slate-200" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Package className="mb-3 h-10 w-10 text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">
            Produk tidak ditemukan
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Coba ubah kata kunci pencarian atau pilih kategori lain.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {products.map((product) => {
            const qtyInCart = getCartQuantity(product.id)
            const outOfStock = product.stock <= 0

            return (
              <article
                key={product.id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
              >
                <div>
                  <div className="relative h-40 w-full overflow-hidden bg-slate-100">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
                        <Package className="h-10 w-10 opacity-80" />
                      </div>
                    )}

                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className="rounded-lg bg-slate-900/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                        {product.category}
                      </span>
                      {product.badge && (
                        <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs">
                          {product.badge}
                        </span>
                      )}
                    </div>

                    <span
                      className={`absolute right-3 bottom-3 rounded-lg px-2.5 py-1 text-[11px] font-semibold backdrop-blur-xs ${
                        outOfStock
                          ? 'bg-rose-600/90 text-white'
                          : 'bg-white/90 text-slate-700'
                      }`}
                    >
                      {outOfStock ? 'Stok Habis' : `Stok: ${product.stock}`}
                    </span>
                  </div>

                  <div className="p-4">
                    <h3 className="text-base font-bold text-slate-900">
                      {product.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {product.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3.5">
                  <div>
                    <span className="block text-[11px] font-medium text-slate-400">
                      Harga
                    </span>
                    <span className="text-base font-extrabold text-slate-900">
                      {formatIDR(product.price)}
                    </span>
                  </div>

                  {qtyInCart > 0 ? (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 p-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(product.id, -1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-indigo-700 shadow-2xs transition hover:bg-indigo-100"
                        aria-label={`Kurangi jumlah ${product.name}`}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-6 text-center text-sm font-bold text-indigo-900">
                        {qtyInCart}
                      </span>
                      <button
                        type="button"
                        disabled={qtyInCart >= product.stock}
                        onClick={() => onUpdateQuantity(product.id, 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-indigo-700 shadow-2xs transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label={`Tambah jumlah ${product.name}`}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => onAddToCart(product)}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      <span>Tambah</span>
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
