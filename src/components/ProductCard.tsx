import { useState } from 'react';
import { Check, ShoppingCart } from 'lucide-react';
import { formatNaira, getDiscountPercent } from '../lib/supabase';
import type { Product } from '../types/store';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
  cartQuantity: number;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
}

export function ProductCard({
  product,
  cartQuantity,
  onAddToCart,
  onSelectProduct,
}: ProductCardProps) {
  const [justAdded, setJustAdded] = useState(false);
  const discount = getDiscountPercent(product.retail_price, product.old_price);
  const outOfStock = product.stock <= 0;
  const maxReached = cartQuantity >= product.stock && product.stock > 0;

  const handleAdd = () => {
    if (outOfStock || maxReached) return;
    onAddToCart(product);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1100);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200/75 bg-white p-2.5 sm:p-3.5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Compact Square Studio Image Container */}
      <button
        type="button"
        onClick={() => onSelectProduct(product)}
        className="relative aspect-square w-full overflow-hidden rounded-lg bg-slate-50 p-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F68B1E]"
        aria-label={`View details for ${product.name}`}
      >
        <ProductVisual product={product} fit="contain" className="rounded-md" />

        {discount > 0 && (
          <span className="absolute top-1.5 right-1.5 rounded bg-[#F68B1E] px-1.5 py-0.5 text-[10px] font-bold text-[#18181B] tabular-nums shadow-xs">
            -{discount}%
          </span>
        )}
      </button>

      {/* Compact High-Craft Card Body */}
      <div className="mt-2 flex flex-1 flex-col">
        {/* Brand Tag & Stock */}
        <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px]">
          <span className="font-semibold uppercase tracking-wide text-slate-400 truncate">
            {product.brand}
          </span>
          <span
            className={`font-semibold tabular-nums whitespace-nowrap shrink-0 ${
              outOfStock
                ? 'text-red-600'
                : product.stock <= 4
                  ? 'text-amber-700'
                  : 'text-emerald-700'
            }`}
          >
            {outOfStock ? 'Out' : `${product.stock} left`}
          </span>
        </div>

        {/* 2-Line Clamped Appliance Title */}
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          className="mt-1 text-left focus-visible:outline-none focus-visible:underline"
        >
          <h3 className="font-display text-xs sm:text-sm font-medium leading-snug text-zinc-900 line-clamp-2 min-h-[2.1rem] sm:min-h-[2.5rem] group-hover:text-[#D97706] transition-colors">
            {product.name}
          </h3>
        </button>

        {/* Pricing + Bulk Pill + Add to Cart */}
        <div className="mt-auto pt-2">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <span className="font-display text-sm sm:text-base font-extrabold text-zinc-950 tabular-nums">
              {formatNaira(product.retail_price)}
            </span>
            {product.old_price > product.retail_price && (
              <span className="text-[11px] text-slate-400 line-through tabular-nums">
                {formatNaira(product.old_price)}
              </span>
            )}
          </div>

          <div className="mt-1.5 inline-flex w-full items-center justify-between rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-emerald-700 tabular-nums">
            <span className="truncate">3+ Bulk:</span>
            <span className="font-bold shrink-0 ml-1">
              {formatNaira(product.wholesale_price)}
            </span>
          </div>

          <button
            type="button"
            disabled={outOfStock || maxReached}
            onClick={handleAdd}
            className={`mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 sm:py-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
              outOfStock || maxReached
                ? 'cursor-not-allowed bg-zinc-100 text-zinc-400'
                : justAdded
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#F68B1E] text-[#18181B] hover:bg-[#E57D12]'
            }`}
          >
            {outOfStock ? (
              <span>Out of Stock</span>
            ) : maxReached ? (
              <span>Max in Cart ({cartQuantity})</span>
            ) : justAdded ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>Added!</span>
              </>
            ) : (
              <>
                <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
                <span>{cartQuantity > 0 ? `Add (${cartQuantity})` : 'Add to Cart'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
