import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  PackageSearch,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';

interface HeaderProps {
  route: 'store' | 'admin';
  cartCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenCart: () => void;
  onOpenTrackOrder: () => void;
  onNavigateHome: () => void;
  onResetHome: () => void;
}

export function Header({
  route,
  cartCount,
  searchQuery,
  onSearchChange,
  onOpenCart,
  onOpenTrackOrder,
  onNavigateHome,
  onResetHome,
}: HeaderProps) {
  const [draft, setDraft] = useState(searchQuery);

  useEffect(() => {
    setDraft(searchQuery);
  }, [searchQuery]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearchChange(draft);
    onResetHome();
    if (route !== 'store') {
      onNavigateHome();
    }
    window.setTimeout(() => {
      document.getElementById('catalog')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  };

  const handleInput = (val: string) => {
    setDraft(val);
    onSearchChange(val);
  };

  const handleClear = () => {
    setDraft('');
    onSearchChange('');
  };

  return (
    <>
      {/* Top Info Strip (desktop/tablet) */}
      <div className="hidden sm:block bg-[#18181B] text-zinc-100">
        <div className="mx-auto max-w-[1240px] px-4 py-1.5 text-center text-xs font-medium tracking-wide">
          Lagos Same-Day Delivery · Retail &amp; Bulk Wholesale Pricing · 1-Year Official Warranty
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1240px] px-3 py-2 sm:px-6 sm:py-0">
          {/* Row 1 */}
          <div className="flex items-center justify-between gap-2 sm:h-16 sm:gap-5">
            {/* WebMall Logo */}
            <button
              type="button"
              onClick={() => {
                handleClear();
                onResetHome();
                onNavigateHome();
              }}
              className="flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F68B1E]"
              aria-label="WebMall Store Home"
            >
              <span className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-[#F68B1E] text-[#18181B]">
                <svg
                  viewBox="0 0 24 24"
                  className="h-4 w-4 sm:h-5 sm:w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 7h12l-1.2 12H7.2L6 7z" />
                  <path d="M9 7V5a3 3 0 0 1 6 0v2" />
                </svg>
              </span>
              <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#18181B]">
                WebMall
              </span>
            </button>

            {/* Desktop Wide Rounded Search Input */}
            {route === 'store' ? (
              <form
                onSubmit={handleSubmit}
                className="hidden md:flex flex-1 max-w-xl items-center overflow-hidden rounded-full border border-zinc-300 bg-[#F5F6F8] pl-1 focus-within:border-[#F68B1E] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#F68B1E]/25 transition-all"
              >
                <div className="relative flex flex-1 items-center">
                  <Search className="pointer-events-none ml-3 h-4 w-4 shrink-0 text-zinc-400" />
                  <input
                    type="search"
                    value={draft}
                    onChange={(e) => handleInput(e.target.value)}
                    placeholder="Search freezers, 1.5HP AC, OX fans, TVs..."
                    className="h-10 w-full bg-transparent pl-2.5 pr-8 text-sm text-[#18181B] placeholder:text-zinc-500 focus:outline-none"
                  />
                  {draft && (
                    <button
                      type="button"
                      onClick={handleClear}
                      aria-label="Clear search"
                      className="absolute right-2 rounded p-1 text-zinc-400 hover:text-zinc-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="h-10 shrink-0 rounded-full bg-[#F68B1E] px-5 text-sm font-bold text-[#18181B] hover:bg-[#E57D12] transition-colors whitespace-nowrap"
                >
                  Search
                </button>
              </form>
            ) : (
              <div className="hidden md:flex flex-1 items-center justify-center">
                <span className="text-sm font-medium text-zinc-600">
                  WebMall Owner Portal
                </span>
              </div>
            )}

            {/* Pure Shopping Header Actions (Zero Admin Links on Storefront) */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {route === 'store' ? (
                <>
                  <button
                    type="button"
                    onClick={onOpenTrackOrder}
                    className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 text-xs sm:text-sm font-semibold text-[#18181B] hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <PackageSearch className="h-4 w-4 text-[#D97706]" />
                    <span>Track Order</span>
                  </button>

                  <button
                    type="button"
                    onClick={onOpenCart}
                    className="inline-flex h-8 sm:h-10 items-center gap-1.5 sm:gap-2 rounded-lg bg-[#18181B] px-3 sm:px-4 text-xs sm:text-sm font-semibold text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 tabular-nums"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#F68B1E]" />
                    <span>Cart ({cartCount})</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="inline-flex h-8 sm:h-10 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 sm:px-4 text-xs sm:text-sm font-semibold text-[#18181B] hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-4 w-4 text-zinc-600" />
                  <span>Back to Store</span>
                </button>
              )}
            </div>
          </div>

          {/* Row 2 (Mobile Sticky Full-Width Rounded Search Bar) */}
          {route === 'store' && (
            <form
              onSubmit={handleSubmit}
              className="mt-2 flex md:hidden items-center overflow-hidden rounded-full border border-zinc-300 bg-[#F5F6F8] pl-1 focus-within:border-[#F68B1E] focus-within:bg-white"
            >
              <div className="relative flex flex-1 items-center">
                <Search className="pointer-events-none ml-2.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                <input
                  type="search"
                  value={draft}
                  onChange={(e) => handleInput(e.target.value)}
                  placeholder="Search freezers, 1.5HP AC, OX fans..."
                  className="h-9 w-full bg-transparent pl-2 pr-7 text-sm text-[#18181B] placeholder:text-zinc-500 focus:outline-none"
                />
                {draft && (
                  <button
                    type="button"
                    onClick={handleClear}
                    aria-label="Clear search"
                    className="absolute right-1 rounded p-1 text-zinc-400"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="h-9 shrink-0 rounded-full bg-[#F68B1E] px-4 text-xs font-bold text-[#18181B] whitespace-nowrap"
              >
                Search
              </button>
            </form>
          )}
        </div>
      </header>
    </>
  );
}
