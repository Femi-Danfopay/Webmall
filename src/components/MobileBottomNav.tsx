import { Home, LayoutGrid, PackageSearch, ShoppingBag } from 'lucide-react';

interface MobileBottomNavProps {
  activeView: 'home' | 'categories' | 'cart' | 'track';
  cartCount: number;
  onGoHome: () => void;
  onGoCategories: () => void;
  onOpenCart: () => void;
  onOpenTrackOrder: () => void;
}

export function MobileBottomNav({
  activeView,
  cartCount,
  onGoHome,
  onGoCategories,
  onOpenCart,
  onOpenTrackOrder,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile Store Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 backdrop-blur-md md:hidden"
    >
      <div className="grid h-12 grid-cols-4">
        <button
          type="button"
          onClick={onGoHome}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeView === 'home' ? 'text-[#D97706]' : 'text-zinc-600'
          }`}
        >
          <Home className="h-4 w-4" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={onGoCategories}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeView === 'categories' ? 'text-[#D97706]' : 'text-zinc-600'
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>Categories</span>
        </button>

        <button
          type="button"
          onClick={onOpenCart}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-zinc-600"
        >
          <span className="relative">
            <ShoppingBag className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F68B1E] px-1 text-[10px] font-extrabold text-[#18181B] tabular-nums">
                {cartCount}
              </span>
            )}
          </span>
          <span>Cart</span>
        </button>

        <button
          type="button"
          onClick={onOpenTrackOrder}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeView === 'track' ? 'text-[#D97706]' : 'text-zinc-600'
          }`}
        >
          <PackageSearch className="h-4 w-4" />
          <span>Track Order</span>
        </button>
      </div>
    </nav>
  );
}
