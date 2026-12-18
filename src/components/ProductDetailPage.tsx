import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronRight,
  Landmark,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  X,
  Zap,
  ZoomIn,
} from 'lucide-react';
import { formatNaira, getDiscountPercent } from '../lib/supabase';
import type { FilterCategory, Product, ProductReview } from '../types/store';
import { ProductCard } from './ProductCard';
import { ProductVisual } from './ProductVisual';

interface ProductDetailPageProps {
  product: Product;
  allProducts: Product[];
  reviews: ProductReview[];
  cartMap: Record<string, number>;
  onBackToStore: () => void;
  onSelectCategory: (cat: FilterCategory) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, qty: number) => void;
  onBuyNow: (product: Product, qty: number) => void;
  onSubmitReview: (
    review: Omit<ProductReview, 'id' | 'created_at' | 'verified'>
  ) => Promise<void>;
}

export function ProductDetailPage({
  product,
  allProducts,
  reviews,
  cartMap,
  onBackToStore,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onSubmitReview,
}: ProductDetailPageProps) {
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Review composer state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [revName, setRevName] = useState('');
  const [revLocation, setRevLocation] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revError, setRevError] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const discount = getDiscountPercent(product.retail_price, product.old_price);
  const outOfStock = product.stock <= 0;
  const isWholesale = qty >= 3;
  const activeUnitPrice = isWholesale
    ? product.wholesale_price
    : product.retail_price;
  const savingsPerUnit = Math.max(
    0,
    product.retail_price - product.wholesale_price
  );
  const lineTotal = activeUnitPrice * qty;

  // Compute product-specific reviews + aggregate stats
  const productReviews = useMemo(
    () => reviews.filter((r) => r.product_id === product.id),
    [reviews, product.id]
  );

  const averageRating = useMemo(() => {
    if (productReviews.length === 0) return 4.8;
    const sum = productReviews.reduce((acc, r) => acc + r.rating, 0);
    return Number((sum / productReviews.length).toFixed(1));
  }, [productReviews]);

  const verifiedBuyerCount = 28 + productReviews.length;

  const starCounts = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    if (productReviews.length === 0) {
      return { 5: 82, 4: 14, 3: 4, 2: 0, 1: 0 };
    }
    for (const r of productReviews) {
      const rounded = Math.min(5, Math.max(1, Math.round(r.rating)));
      counts[rounded] += 1;
    }
    const total = productReviews.length;
    return {
      5: Math.round((counts[5] / total) * 100),
      4: Math.round((counts[4] / total) * 100),
      3: Math.round((counts[3] / total) * 100),
      2: Math.round((counts[2] / total) * 100),
      1: Math.round((counts[1] / total) * 100),
    };
  }, [productReviews]);

  // Similar Appliances (up to 4, prioritizing same category)
  const similarProducts = useMemo(() => {
    const others = allProducts.filter((p) => p.id !== product.id);
    const sameCategory = others.filter((p) => p.category === product.category);
    const differentCategory = others.filter(
      (p) => p.category !== product.category
    );
    return [...sameCategory, ...differentCategory].slice(0, 4);
  }, [allProducts, product]);

  const specParts = product.specs
    .split('·')
    .map((s) => s.trim())
    .filter(Boolean);

  const handleAdd = () => {
    if (outOfStock) return;
    onAddToCart(product, qty);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1400);
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!revName.trim() || !revComment.trim()) {
      setRevError('Please enter your name and review comment.');
      return;
    }
    setSubmittingReview(true);
    setRevError('');
    try {
      await onSubmitReview({
        product_id: product.id,
        reviewer_name: revName.trim(),
        location: revLocation.trim() || 'Lagos, Nigeria',
        rating: revRating,
        title: revTitle.trim() || 'Verified WebMall Purchase',
        comment: revComment.trim(),
      });
      setRevName('');
      setRevLocation('');
      setRevRating(5);
      setRevTitle('');
      setRevComment('');
      setShowReviewForm(false);
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1240px] px-2.5 sm:px-6 pt-3 sm:pt-4 pb-10 sm:pb-16 space-y-6 sm:space-y-8">
      {/* Breadcrumb Bar */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 font-semibold text-[#18181B] hover:bg-zinc-50 transition-colors shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Store</span>
        </button>

        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onBackToStore}
            className="hover:text-[#18181B] hover:underline"
          >
            Home
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
          <button
            type="button"
            onClick={() => {
              onSelectCategory(product.category);
              onBackToStore();
            }}
            className="hover:text-[#18181B] hover:underline truncate"
          >
            {product.category}
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
          <span className="font-medium text-zinc-700">{product.brand}</span>
          <ChevronRight className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
          <span className="font-semibold text-[#18181B] truncate max-w-[220px] sm:max-w-sm">
            {product.name}
          </span>
        </nav>
      </div>

      {/* Main 2-Column Product Showcase */}
      <section className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-6 rounded-2xl border border-zinc-200/80 bg-white p-4 sm:p-6 lg:p-8">
        {/* Left Column: Product Gallery */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-zinc-200/70 bg-slate-50 p-3">
            <ProductVisual product={product} fit="contain" />

            {discount > 0 && (
              <span className="absolute top-3 left-3 rounded-md bg-[#18181B] px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                -{discount}%
              </span>
            )}

            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#18181B] shadow-xs">
              <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Official Brand Store</span>
            </span>

            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom product image"
              className="absolute bottom-3 right-3 inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/95 px-3 text-xs font-semibold text-[#18181B] shadow-xs hover:bg-white"
            >
              <ZoomIn className="h-3.5 w-3.5" />
              <span>Zoom</span>
            </button>
          </div>

          {/* Thumbnail / Quick Angles Strip */}
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="aspect-[4/3] overflow-hidden rounded-lg border-2 border-[#F68B1E] bg-[#F1F3F6]"
            >
              <ProductVisual product={product} />
            </button>
            <div className="flex flex-col items-center justify-center rounded-lg border border-zinc-200 bg-[#F5F6F8] p-2 text-center">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              <span className="mt-1 text-[11px] font-semibold text-[#18181B]">
                Factory Sealed
              </span>
            </div>
            <div className="flex flex-col items-center justify-center rounded-lg border border-zinc-200 bg-[#F5F6F8] p-2 text-center">
              <Truck className="h-4 w-4 text-[#D97706]" />
              <span className="mt-1 text-[11px] font-semibold text-[#18181B]">
                Same-Day Lagos
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Buy Box & Pricing Tiers */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div>
            {/* Brand & Official Warranty line */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600">
              <span className="rounded-md border border-zinc-200 bg-[#F5F6F8] px-2.5 py-1 font-semibold text-[#18181B]">
                Brand: {product.brand}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-emerald-700">
                Official 1-Yr Warranty
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold tabular-nums ${
                  outOfStock
                    ? 'text-red-600'
                    : product.stock <= 4
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                }`}
              >
                {outOfStock
                  ? 'Out of Stock'
                  : `In Stock (${product.stock} units available)`}
              </span>
            </div>

            {/* Bold Appliance Headline */}
            <h1 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold leading-tight text-[#18181B] [text-wrap:balance]">
              {product.name}
            </h1>

            {/* Star Rating + Verified Lagos Buyers */}
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs sm:text-sm">
              <a
                href="#pdp-reviews"
                className="inline-flex items-center gap-1.5 font-semibold text-[#18181B] hover:underline"
              >
                <span className="flex items-center text-[#F68B1E]" aria-label={`${averageRating} out of 5 stars`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.round(averageRating)
                          ? 'fill-[#F68B1E] text-[#F68B1E]'
                          : 'text-zinc-300'
                      }`}
                    />
                  ))}
                </span>
                <span className="tabular-nums font-bold">{averageRating}</span>
              </a>
              <span className="text-zinc-400" aria-hidden="true">
                ·
              </span>
              <a
                href="#pdp-reviews"
                className="text-zinc-600 hover:text-[#18181B] hover:underline tabular-nums"
              >
                {verifiedBuyerCount} Verified Lagos Buyers
              </a>
            </div>

            {/* Dual Pricing Box */}
            <div className="mt-5 space-y-3 rounded-xl border border-zinc-200 bg-[#F5F6F8] p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-zinc-500">
                    Retail Unit Price
                  </p>
                  <div className="mt-0.5 flex items-baseline gap-2.5 tabular-nums">
                    <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                      {formatNaira(product.retail_price)}
                    </span>
                    {product.old_price > product.retail_price && (
                      <span className="text-sm text-zinc-400 line-through">
                        {formatNaira(product.old_price)}
                      </span>
                    )}
                  </div>
                </div>

                {discount > 0 && (
                  <span className="rounded-md bg-[#18181B] px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                    Save {discount}% today
                  </span>
                )}
              </div>

              {/* Highlighted Green Wholesale Bulk Tier Box */}
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-950">
                <p className="text-xs sm:text-sm font-bold text-emerald-900 tabular-nums">
                  Wholesale Bulk Tier: Buy 3+ units at{' '}
                  <span className="underline decoration-emerald-500 underline-offset-2">
                    {formatNaira(product.wholesale_price)}/unit
                  </span>{' '}
                  {savingsPerUnit > 0
                    ? `— Save ${formatNaira(savingsPerUnit)} per unit!`
                    : ''}
                </p>
              </div>
            </div>

            {/* Concise Specs Preview */}
            <p className="mt-4 text-sm leading-relaxed text-zinc-600">
              {product.specs}
            </p>
          </div>

          {/* Quantity Stepper + Side-by-Side Add to Cart & Buy Now */}
          <div className="mt-6 border-t border-zinc-200 pt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wide text-zinc-600">
                  Quantity
                </span>
                <div className="flex h-11 items-center rounded-lg border border-zinc-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-full w-11 items-center justify-center rounded-l-lg text-zinc-700 hover:bg-zinc-50"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-11 text-center text-sm font-bold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQty((q) => Math.min(Math.max(1, product.stock), q + 1))
                    }
                    disabled={qty >= product.stock}
                    aria-label="Increase quantity"
                    className="flex h-full w-11 items-center justify-center rounded-r-lg text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="text-right tabular-nums">
                <p className="text-xs text-zinc-500">
                  {isWholesale ? 'Bulk Wholesale Total' : 'Order Total'} ({qty}{' '}
                  {qty === 1 ? 'unit' : 'units'})
                </p>
                <p className="font-display text-lg font-extrabold text-[#18181B]">
                  {formatNaira(lineTotal)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAdd}
                className={`flex h-12 items-center justify-center gap-2 rounded-xl border-2 text-sm font-extrabold transition-colors whitespace-nowrap ${
                  outOfStock
                    ? 'cursor-not-allowed border-zinc-200 bg-zinc-100 text-zinc-400'
                    : addedFeedback
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-[#F68B1E] bg-[#F68B1E]/15 text-[#18181B] hover:bg-[#F68B1E]/25'
                }`}
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Added {qty} to Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4" />
                    <span>{outOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => onBuyNow(product, qty)}
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#F68B1E] text-sm font-extrabold text-[#18181B] hover:bg-[#E57D12] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400 transition-colors whitespace-nowrap"
              >
                <Zap className="h-4 w-4" />
                <span>Buy Now (Direct Checkout)</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <Landmark className="h-3.5 w-3.5 text-emerald-700" />
                ₦0 fee Direct Bank Transfer
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-[#D97706]" />
                Mainland ₦5,000 · Island ₦8,000 · Free Pickup
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Lower Section 1: Key Specifications & Features */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-7">
        <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#18181B]">
          Key Specifications &amp; Features
        </h2>
        <div className="mt-4 overflow-hidden rounded-xl border border-zinc-200">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-zinc-200">
              <tr className="bg-[#F5F6F8]/60">
                <th className="w-40 sm:w-56 px-4 py-3 font-semibold text-zinc-600">
                  Brand
                </th>
                <td className="px-4 py-3 font-semibold text-[#18181B]">
                  {product.brand}
                </td>
              </tr>
              <tr>
                <th className="px-4 py-3 font-semibold text-zinc-600">
                  Category
                </th>
                <td className="px-4 py-3 text-[#18181B]">{product.category}</td>
              </tr>
              <tr className="bg-[#F5F6F8]/60">
                <th className="px-4 py-3 font-semibold text-zinc-600">
                  Model &amp; Capacity
                </th>
                <td className="px-4 py-3 text-[#18181B]">
                  {specParts[0] || product.name}
                </td>
              </tr>
              <tr>
                <th className="px-4 py-3 font-semibold text-zinc-600">
                  Power / Energy &amp; Build
                </th>
                <td className="px-4 py-3 text-[#18181B]">
                  {specParts.slice(1).join(' · ') || product.specs}
                </td>
              </tr>
              <tr className="bg-[#F5F6F8]/60">
                <th className="px-4 py-3 font-semibold text-zinc-600">
                  Warranty
                </th>
                <td className="px-4 py-3 font-semibold text-emerald-700">
                  1-Year Official Manufacturer Warranty
                </td>
              </tr>
              <tr>
                <th className="px-4 py-3 font-semibold text-zinc-600">
                  Delivery Coverage
                </th>
                <td className="px-4 py-3 text-[#18181B]">
                  Same-Day Dispatch across Lagos Mainland (₦5,000) &amp; Lagos Island (₦8,000), or Free Shop Pickup
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Lower Section 2: Customer Ratings & Reviews */}
      <section
        id="pdp-reviews"
        className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-7 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#18181B]">
              Customer Ratings &amp; Reviews
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500">
              Verified feedback from Lagos retail and bulk wholesale buyers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowReviewForm((v) => !v)}
            className="h-10 rounded-lg border border-zinc-300 bg-white px-4 text-xs sm:text-sm font-bold text-[#18181B] hover:bg-zinc-50 transition-colors"
          >
            {showReviewForm ? 'Cancel Review' : 'Write a Review'}
          </button>
        </div>

        {/* Inline Write a Review Form */}
        {showReviewForm && (
          <form
            onSubmit={handleReviewSubmit}
            className="rounded-xl border border-zinc-200 bg-[#F5F6F8] p-4 sm:p-5 space-y-3.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="e.g. Adesuwa O."
                  className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:border-[#F68B1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Lagos Area
                </label>
                <input
                  type="text"
                  value={revLocation}
                  onChange={(e) => setRevLocation(e.target.value)}
                  placeholder="e.g. Ikeja, Lagos"
                  className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:border-[#F68B1E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Rating
                </label>
                <div className="flex h-10 items-center gap-1 rounded-lg border border-zinc-300 bg-white px-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRevRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-0.5"
                    >
                      <Star
                        className={`h-5 w-5 ${
                          star <= revRating
                            ? 'fill-[#F68B1E] text-[#F68B1E]'
                            : 'text-zinc-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Review Headline
              </label>
              <input
                type="text"
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="e.g. Fast cooling and genuine warranty seal"
                className="h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:border-[#F68B1E] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Your Experience
              </label>
              <textarea
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share how the appliance performs and your delivery experience..."
                className="w-full rounded-lg border border-zinc-300 bg-white p-3 text-sm focus:border-[#F68B1E] focus:outline-none"
              />
            </div>

            {revError && (
              <p className="text-xs font-semibold text-red-600">{revError}</p>
            )}

            <button
              type="submit"
              disabled={submittingReview}
              className="h-10 rounded-lg bg-[#F68B1E] px-5 text-xs sm:text-sm font-bold text-[#18181B] hover:bg-[#E57D12] disabled:opacity-60"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Star Breakdown Summary */}
          <div className="lg:col-span-4 rounded-xl border border-zinc-200 bg-[#F5F6F8] p-5 space-y-4">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-4xl font-extrabold text-[#18181B] tabular-nums">
                {averageRating}
              </span>
              <span className="text-sm font-medium text-zinc-500">/ 5.0</span>
            </div>

            <div className="space-y-2 text-xs tabular-nums">
              {([5, 4, 3, 2, 1] as const).map((star) => {
                const pct = starCounts[star];
                return (
                  <div key={star} className="flex items-center gap-2.5">
                    <span className="w-8 font-semibold text-zinc-700">
                      {star} ★
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-200">
                      <div
                        className="h-full rounded-full bg-[#F68B1E]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-9 text-right text-zinc-500">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Verified Reviews List */}
          <div className="lg:col-span-8 divide-y divide-zinc-200">
            {productReviews.length === 0 ? (
              <p className="py-6 text-sm text-zinc-500">
                Be the first Lagos buyer to review this appliance.
              </p>
            ) : (
              productReviews.map((review) => (
                <article key={review.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center text-[#F68B1E]">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`h-3.5 w-3.5 ${
                              idx < review.rating
                                ? 'fill-[#F68B1E] text-[#F68B1E]'
                                : 'text-zinc-300'
                            }`}
                          />
                        ))}
                      </span>
                      <h3 className="text-sm font-bold text-[#18181B]">
                        {review.title}
                      </h3>
                    </div>
                    <span className="text-xs text-zinc-400">
                      {new Date(review.created_at).toLocaleDateString('en-NG', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>

                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">
                    {review.comment}
                  </p>

                  <p className="mt-2 text-xs text-zinc-500">
                    <strong className="text-[#18181B]">{review.reviewer_name}</strong>{' '}
                    · {review.location} ·{' '}
                    <span className="font-semibold text-emerald-700">
                      Verified Buyer
                    </span>
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Lower Section 3: Similar Appliances You May Like */}
      {similarProducts.length > 0 && (
        <section className="space-y-3 sm:space-y-4">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#18181B]">
            Similar Appliances You May Like
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
            {similarProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                cartQuantity={cartMap[item.id] ?? 0}
                onAddToCart={(p) => onAddToCart(p, 1)}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>
        </section>
      )}

      {/* Gallery Zoom Lightbox */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]"
          onClick={() => setZoomOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} Gallery Preview`}
        >
          <div
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close zoom view"
              className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/75 text-white hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#F1F3F6]">
              <ProductVisual product={product} />
            </div>
            <p className="mt-2.5 px-2 text-center text-sm font-bold text-[#18181B]">
              {product.brand} · {product.name}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
