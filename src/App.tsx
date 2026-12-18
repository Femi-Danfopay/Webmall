import { useEffect, useMemo, useRef, useState } from 'react';
import { PackageSearch, ShieldCheck, Truck, Wallet } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { CartDrawer } from './components/CartDrawer';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OrderReceiptModal } from './components/OrderReceiptModal';
import { ProductCard } from './components/ProductCard';
import { ProductDetailPage } from './components/ProductDetailPage';
import { TrackOrderModal } from './components/TrackOrderModal';
import { TrustBar } from './components/TrustBar';
import { DEFAULT_STORE_SETTINGS } from './data/seedProducts';
import { storeService } from './lib/supabase';
import {
  PRODUCT_CATEGORIES,
  type CartItem,
  type FilterCategory,
  type OrderStatus,
  type Product,
  type ProductReview,
  type StoreOrder,
  type StoreSettings,
} from './types/store';

const CART_STORAGE_KEY = 'webmall_cart_v1';
const PRIVATE_ADMIN_PATH = '/wm-hq-9482';

function getRouteFromLocation(): {
  route: 'store' | 'admin';
  productId: string | null;
} {
  if (typeof window === 'undefined') {
    return { route: 'store', productId: null };
  }
  const isAdmin =
    window.location.search.includes('hq=1') ||
    window.location.pathname.includes('wm-hq') ||
    window.location.hash.includes('wm-hq') ||
    window.location.hash.includes('hq=1');
  const params = new URLSearchParams(window.location.search);
  const productId = isAdmin ? null : params.get('product');
  return {
    route: isAdmin ? 'admin' : 'store',
    productId,
  };
}

export default function App() {
  const initialLoc = getRouteFromLocation();
  const [route, setRoute] = useState<'store' | 'admin'>(initialLoc.route);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    initialLoc.productId
  );

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(
    DEFAULT_STORE_SETTINGS
  );
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [cartOpen, setCartOpen] = useState(false);
  const [cartInitialMode, setCartInitialMode] = useState<'cart' | 'checkout'>('cart');
  const [trackOpen, setTrackOpen] = useState(false);

  const [cartMap, setCartMap] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  const [receiptState, setReceiptState] = useState<{
    order: StoreOrder;
    whatsappUrl?: string;
  } | null>(null);

  useEffect(() => {
    const syncRoute = () => {
      const loc = getRouteFromLocation();
      setRoute(loc.route);
      setSelectedProductId(loc.productId);
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const footerTapTimestampsRef = useRef<number[]>([]);

  const navigate = (to: 'store' | 'admin', productId: string | null = null) => {
    const targetUrl =
      to === 'admin'
        ? PRIVATE_ADMIN_PATH
        : productId
          ? `/?product=${encodeURIComponent(productId)}`
          : '/';
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== targetUrl) {
      window.history.pushState({}, '', targetUrl);
    }
    setRoute(to);
    setSelectedProductId(to === 'admin' ? null : productId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFooterCopyrightTap = () => {
    const now = Date.now();
    const recentTaps = footerTapTimestampsRef.current.filter(
      (ts) => now - ts <= 4000
    );
    recentTaps.push(now);
    if (recentTaps.length >= 3) {
      footerTapTimestampsRef.current = [];
      navigate('admin', null);
      return;
    }
    footerTapTimestampsRef.current = recentTaps;
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [
          loadedProducts,
          loadedOrders,
          loadedSettings,
          loadedReviews,
        ] = await Promise.all([
          storeService.fetchProducts(),
          storeService.fetchOrders(),
          storeService.fetchSettings(),
          storeService.fetchReviews(),
        ]);
        if (active) {
          setProducts(loadedProducts);
          setOrders(loadedOrders);
          setStoreSettings(loadedSettings);
          setReviews(loadedReviews);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartMap));
    } catch {
      // Ignore storage quota error
    }
  }, [cartMap]);

  const activeProduct = useMemo(
    () =>
      selectedProductId
        ? products.find((p) => p.id === selectedProductId) ?? null
        : null,
    [products, selectedProductId]
  );

  const cartItems: CartItem[] = useMemo(() => {
    const list: CartItem[] = [];
    for (const product of products) {
      const qty = cartMap[product.id];
      if (qty && qty > 0 && product.stock > 0) {
        list.push({ product, quantity: Math.min(qty, product.stock) });
      }
    }
    return list;
  }, [products, cartMap]);

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleAddToCart = (product: Product, addQty = 1) => {
    setCartMap((prev) => {
      const current = prev[product.id] ?? 0;
      const next = Math.min(product.stock, current + addQty);
      if (next <= 0) return prev;
      return { ...prev, [product.id]: next };
    });
  };

  const handleBuyNow = (product: Product, qty: number) => {
    handleAddToCart(product, qty);
    setCartInitialMode('checkout');
    setCartOpen(true);
  };

  const handleUpdateCartQty = (productId: string, nextQty: number) => {
    setCartMap((prev) => {
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      const product = products.find((p) => p.id === productId);
      const maxStock = product ? product.stock : nextQty;
      return { ...prev, [productId]: Math.min(nextQty, maxStock) };
    });
  };

  const handleRemoveCartItem = (productId: string) => {
    setCartMap((prev) => {
      const copy = { ...prev };
      delete copy[productId];
      return copy;
    });
  };

  const handleOrderConfirmed = async (order: StoreOrder, whatsappUrl: string) => {
    const result = await storeService.createOrder(order);
    setOrders(result.orders);
    setProducts(result.products);
    setCartMap({});
    setCartOpen(false);
    setCartInitialMode('cart');
    setReceiptState({ order, whatsappUrl });
  };

  const handleSubmitReview = async (
    input: Omit<ProductReview, 'id' | 'created_at' | 'verified'>
  ) => {
    const updated = await storeService.addReview(input);
    setReviews(updated);
  };

  const handleSaveSettings = async (
    next: Omit<StoreSettings, 'id' | 'updated_at'>
  ) => {
    const saved = await storeService.saveSettings(next);
    setStoreSettings(saved);
  };

  const handleAdminAddProduct = async (
    input: Omit<Product, 'id' | 'created_at'>
  ) => {
    const created = await storeService.addProduct(input);
    setProducts((prev) => [created, ...prev]);
  };

  const handleAdminUpdateProduct = async (
    id: string,
    patch: Partial<
      Pick<Product, 'stock' | 'retail_price' | 'old_price' | 'wholesale_price'>
    >
  ) => {
    const updated = await storeService.updateProduct(id, patch);
    setProducts(updated);
  };

  const handleAdminDeleteProduct = async (id: string) => {
    const updated = await storeService.deleteProduct(id);
    setProducts(updated);
    handleRemoveCartItem(id);
    if (selectedProductId === id) {
      navigate('store', null);
    }
  };

  const handleAdminUpdateOrderStatus = async (
    orderId: string,
    status: OrderStatus
  ) => {
    const updated = await storeService.updateOrderStatus(orderId, status);
    setOrders(updated);
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat =
        selectedCategory === 'All' || p.category === selectedCategory;
      if (!matchesCat) return false;
      if (!query) return true;
      return (
        p.name.toLowerCase().includes(query) ||
        p.brand.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.specs.toLowerCase().includes(query)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const categories: FilterCategory[] = ['All', ...PRODUCT_CATEGORIES];

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    if (q.trim() && (route !== 'store' || selectedProductId !== null)) {
      navigate('store', null);
    }
  };

  const handleGoCategories = () => {
    if (route !== 'store' || selectedProductId !== null) {
      navigate('store', null);
    }
    window.setTimeout(() => {
      document.getElementById('catalog')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 80);
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-[#F5F6F8] pb-20 text-[#18181B] md:pb-0">
      <Header
        route={route}
        cartCount={totalCartCount}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onOpenCart={() => {
          setCartInitialMode('cart');
          setCartOpen(true);
        }}
        onOpenTrackOrder={() => setTrackOpen(true)}
        onNavigateHome={() => navigate('store', null)}
        onResetHome={() => {
          setSelectedCategory('All');
          setSelectedProductId(null);
        }}
      />

      <main className="flex-1">
        {route === 'admin' ? (
          <AdminPanel
            products={products}
            orders={orders}
            storeSettings={storeSettings}
            onSaveSettings={handleSaveSettings}
            onAddProduct={handleAdminAddProduct}
            onUpdateProduct={handleAdminUpdateProduct}
            onDeleteProduct={handleAdminDeleteProduct}
            onUpdateOrderStatus={handleAdminUpdateOrderStatus}
          />
        ) : activeProduct ? (
          <ProductDetailPage
            key={activeProduct.id}
            product={activeProduct}
            allProducts={products}
            reviews={reviews}
            cartMap={cartMap}
            onBackToStore={() => navigate('store', null)}
            onSelectCategory={(cat) => setSelectedCategory(cat)}
            onSelectProduct={(p) => navigate('store', p.id)}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onSubmitReview={handleSubmitReview}
          />
        ) : (
          <>
            <HeroBanner
              onBrowseClick={() => {
                document
                  .getElementById('catalog')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            />

            <TrustBar />

            <section
              id="catalog"
              className="mx-auto max-w-[1240px] px-2.5 sm:px-6 pt-3.5 sm:pt-5 pb-10 sm:pb-12"
            >
              <div
                className="no-scrollbar flex items-center gap-2 overflow-x-auto py-1.5"
                role="tablist"
                aria-label="Appliance Categories"
              >
                {categories.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(cat)}
                      className={`h-8 sm:h-9 shrink-0 rounded-full px-3.5 sm:px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#18181B] text-white'
                          : 'border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:text-[#18181B]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 sm:mt-4 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-base sm:text-2xl font-extrabold text-[#18181B]">
                  {selectedCategory === 'All'
                    ? 'Featured Appliances'
                    : selectedCategory}
                </h2>
                <p className="text-[11px] sm:text-sm text-zinc-500 tabular-nums">
                  {filteredProducts.length}{' '}
                  {filteredProducts.length === 1 ? 'item' : 'items'}
                  {searchQuery.trim() ? ` for "${searchQuery.trim()}"` : ''}
                </p>
              </div>

              {loading ? (
                <div className="mt-3 sm:mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-[265px] sm:h-[340px] animate-pulse rounded-xl border border-zinc-200 bg-white p-2.5 sm:p-4"
                    >
                      <div className="aspect-square rounded-lg bg-zinc-100" />
                      <div className="mt-3 h-3 w-2/3 rounded bg-zinc-100" />
                      <div className="mt-2 h-4 w-full rounded bg-zinc-100" />
                      <div className="mt-4 h-8 w-full rounded-lg bg-zinc-100" />
                    </div>
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-zinc-200 bg-white px-6 py-12 text-center">
                  <PackageSearch className="mx-auto h-9 w-9 text-zinc-300" />
                  <h3 className="mt-3 font-display text-base font-bold text-[#18181B]">
                    No matching appliances found
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-zinc-500">
                    Try searching for Haier, Hisense, OX fan, Smart TV, or clear your filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                    }}
                    className="mt-4 h-10 rounded-lg bg-[#F68B1E] px-5 text-xs font-bold text-[#18181B] hover:bg-[#E57D12]"
                  >
                    Show All Appliances
                  </button>
                </div>
              ) : (
                <div className="mt-3 sm:mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      cartQuantity={cartMap[product.id] ?? 0}
                      onAddToCart={(p) => handleAddToCart(p, 1)}
                      onSelectProduct={(p) => navigate('store', p.id)}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="border-t border-zinc-200/80 bg-white">
              <div className="mx-auto grid max-w-[1240px] grid-cols-1 sm:grid-cols-3 gap-6 px-4 sm:px-6 py-8">
                <div className="flex items-start gap-3">
                  <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#F68B1E]" />
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#18181B]">
                      Lagos Same-Day Delivery
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Mainland ₦5,000, Island ₦8,000, or free pickup at our Alaba &amp; Ikeja hubs.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#18181B]">
                      Direct Bank Transfer · ₦0 Fee
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Instant transfer directly to WebMall with zero payment gateway fees plus auto 3+ wholesale rates.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#18181B]" />
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#18181B]">
                      1-Year Official Warranty
                    </h3>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      Brand-sealed Haier Thermocool, Hisense, LG, OX, Binatone, Maxi &amp; Century stock.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-[#18181B] text-zinc-400">
        <div className="mx-auto flex max-w-[1240px] flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 py-5 text-xs">
          <p
            onClick={handleFooterCopyrightTap}
            className="touch-manipulation select-none"
          >
            &copy; {new Date().getFullYear()} WebMall Appliances &amp; Electronics · Lagos, Nigeria
          </p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('store', null)}
              className="hover:text-white transition-colors"
            >
              Storefront
            </button>
            <button
              type="button"
              onClick={() => setTrackOpen(true)}
              className="hover:text-white transition-colors"
            >
              Track Order
            </button>
          </div>
        </div>
      </footer>

      {route === 'store' && (
        <MobileBottomNav
          activeView={
            trackOpen
              ? 'track'
              : selectedCategory !== 'All' && !activeProduct
                ? 'categories'
                : 'home'
          }
          cartCount={totalCartCount}
          onGoHome={() => {
            setSelectedCategory('All');
            setSearchQuery('');
            navigate('store', null);
          }}
          onGoCategories={handleGoCategories}
          onOpenCart={() => {
            setCartInitialMode('cart');
            setCartOpen(true);
          }}
          onOpenTrackOrder={() => setTrackOpen(true)}
        />
      )}

      <CartDrawer
        isOpen={cartOpen}
        initialMode={cartInitialMode}
        items={cartItems}
        storeSettings={storeSettings}
        onClose={() => {
          setCartOpen(false);
          setCartInitialMode('cart');
        }}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onOrderConfirmed={handleOrderConfirmed}
      />

      <TrackOrderModal
        isOpen={trackOpen}
        orders={orders}
        onClose={() => setTrackOpen(false)}
      />

      <OrderReceiptModal
        order={receiptState?.order ?? null}
        whatsappUrl={receiptState?.whatsappUrl}
        storeSettings={storeSettings}
        onClose={() => setReceiptState(null)}
      />
    </div>
  );
}
