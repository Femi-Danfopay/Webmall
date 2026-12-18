import { useState } from 'react';
import { Package } from 'lucide-react';
import type { Product } from '../types/store';

interface ProductVisualProps {
  product: Product;
  className?: string;
  fit?: 'cover' | 'contain';
}

export function ProductVisual({
  product,
  className = '',
  fit = 'cover',
}: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (product.image_url && !imgError) {
    return (
      <img
        src={product.image_url}
        alt={`${product.brand} ${product.name}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`h-full w-full ${
          fit === 'contain' ? 'object-contain' : 'object-cover'
        } transition-transform duration-300 group-hover:scale-[1.03] ${className}`}
      />
    );
  }

  if (product.svg_variant === 'rechargeable_fan') {
    return (
      <div className={`flex h-full w-full items-center justify-center bg-gradient-to-b from-[#EEF0F4] to-[#E2E6EC] p-5 ${className}`}>
        <svg viewBox="0 0 240 180" className="h-full w-full max-w-[210px] drop-shadow-sm" aria-label={product.name}>
          {/* Pedestal shadow */}
          <ellipse cx="120" cy="166" rx="46" ry="7" fill="#CBD5E1" opacity="0.65" />
          {/* Weighted base with LED panel */}
          <rect x="82" y="148" width="76" height="16" rx="8" fill="#1E293B" />
          <rect x="95" y="152" width="50" height="6" rx="3" fill="#334155" />
          <circle cx="105" cy="155" r="2.2" fill="#10B981" />
          <rect x="114" y="153.5" width="22" height="3" rx="1.5" fill="#F68B1E" />
          {/* Telescopic pole */}
          <rect x="115" y="96" width="10" height="54" rx="2" fill="#475569" />
          <rect x="117" y="96" width="3" height="54" fill="#94A3B8" opacity="0.5" />
          {/* Control housing + Built-in LED */}
          <rect x="108" y="114" width="24" height="22" rx="4" fill="#0F172A" />
          <rect x="113" y="119" width="14" height="7" rx="2" fill="#FEF3C7" />
          {/* Fan cage outer ring */}
          <circle cx="120" cy="58" r="46" fill="#FFFFFF" stroke="#334155" strokeWidth="3.5" />
          <circle cx="120" cy="58" r="41" fill="none" stroke="#CBD5E1" strokeWidth="1" />
          {/* Fan blades */}
          <g fill="#334155" opacity="0.88">
            <path d="M120 58 C108 38, 114 20, 126 22 C136 24, 132 45, 120 58 Z" />
            <path d="M120 58 C140 46, 158 52, 156 64 C154 74, 133 70, 120 58 Z" />
            <path d="M120 58 C132 78, 126 96, 114 94 C104 92, 108 71, 120 58 Z" />
            <path d="M120 58 C100 70, 82 64, 84 52 C86 42, 107 46, 120 58 Z" />
          </g>
          {/* Radial grill lines */}
          <circle cx="120" cy="58" r="28" fill="none" stroke="#94A3B8" strokeWidth="0.9" strokeDasharray="3 2" />
          <circle cx="120" cy="58" r="16" fill="none" stroke="#94A3B8" strokeWidth="0.9" />
          {/* Center badge */}
          <circle cx="120" cy="58" r="10" fill="#1E293B" />
          <circle cx="120" cy="58" r="6" fill="#F68B1E" />
        </svg>
      </div>
    );
  }

  if (product.svg_variant === 'single_fridge') {
    return (
      <div className={`flex h-full w-full items-center justify-center bg-gradient-to-b from-[#EEF0F4] to-[#E2E6EC] p-5 ${className}`}>
        <svg viewBox="0 0 240 180" className="h-full w-full max-w-[200px] drop-shadow-sm" aria-label={product.name}>
          {/* Ground shadow */}
          <ellipse cx="120" cy="166" rx="52" ry="6" fill="#CBD5E1" opacity="0.7" />
          {/* Fridge body */}
          <rect x="74" y="18" width="92" height="145" rx="7" fill="#D1D5DB" stroke="#9CA3AF" strokeWidth="1.5" />
          {/* Brushed steel front door */}
          <rect x="78" y="22" width="84" height="137" rx="5" fill="#F3F4F6" />
          <rect x="78" y="22" width="38" height="137" rx="5" fill="#FFFFFF" opacity="0.6" />
          {/* Subtle door top seam */}
          <line x1="78" y1="62" x2="162" y2="62" stroke="#D1D5DB" strokeWidth="1.2" />
          {/* Recessed chrome grip handle */}
          <rect x="148" y="48" width="5" height="36" rx="2.5" fill="#64748B" />
          <rect x="149" y="50" width="2" height="32" rx="1" fill="#E2E8F0" />
          {/* Brand emblem & Digital badge */}
          <rect x="88" y="34" width="28" height="5" rx="2" fill="#475569" />
          <rect x="136" y="32" width="16" height="9" rx="2" fill="#0F172A" />
          <circle cx="144" cy="36.5" r="2" fill="#10B981" />
          {/* Energy rating sticker */}
          <rect x="88" y="130" width="18" height="20" rx="2" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
          <rect x="91" y="133" width="12" height="3" fill="#10B981" />
          <rect x="91" y="138" width="10" height="3" fill="#F68B1E" />
          <rect x="91" y="143" width="8" height="3" fill="#64748B" />
          {/* Feet */}
          <rect x="82" y="162" width="10" height="4" rx="1" fill="#334155" />
          <rect x="148" y="162" width="10" height="4" rx="1" fill="#334155" />
        </svg>
      </div>
    );
  }

  if (product.svg_variant === 'stabilizer') {
    return (
      <div className={`flex h-full w-full items-center justify-center bg-gradient-to-b from-[#EEF0F4] to-[#E2E6EC] p-5 ${className}`}>
        <svg viewBox="0 0 240 180" className="h-full w-full max-w-[215px] drop-shadow-sm" aria-label={product.name}>
          {/* Ground shadow */}
          <ellipse cx="120" cy="154" rx="76" ry="7" fill="#CBD5E1" opacity="0.7" />
          {/* Stabilizer steel chassis */}
          <rect x="46" y="48" width="148" height="100" rx="8" fill="#1E293B" />
          {/* Top carry handle */}
          <path d="M92 48 V38 C92 34, 95 32, 99 32 H141 C145 32, 148 34, 148 38 V48" fill="none" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
          {/* Front brushed face */}
          <rect x="54" y="56" width="132" height="84" rx="5" fill="#F8FAFC" />
          {/* Cooling vents left */}
          <g fill="#CBD5E1">
            <rect x="62" y="68" width="24" height="4" rx="2" />
            <rect x="62" y="76" width="24" height="4" rx="2" />
            <rect x="62" y="84" width="24" height="4" rx="2" />
            <rect x="62" y="92" width="24" height="4" rx="2" />
            <rect x="62" y="100" width="24" height="4" rx="2" />
          </g>
          {/* Digital Input/Output LED Display */}
          <rect x="96" y="68" width="78" height="36" rx="4" fill="#0F172A" />
          <text x="115" y="91" fill="#10B981" fontSize="14" fontFamily="monospace" fontWeight="bold" textAnchor="middle">220V</text>
          <text x="155" y="91" fill="#F68B1E" fontSize="14" fontFamily="monospace" fontWeight="bold" textAnchor="middle">220V</text>
          <text x="115" y="77" fill="#94A3B8" fontSize="6" fontFamily="sans-serif" textAnchor="middle">INPUT</text>
          <text x="155" y="77" fill="#94A3B8" fontSize="6" fontFamily="sans-serif" textAnchor="middle">OUTPUT</text>
          {/* Breaker switch & indicators */}
          <rect x="96" y="114" width="22" height="14" rx="3" fill="#F68B1E" />
          <circle cx="136" cy="121" r="4" fill="#10B981" />
          <circle cx="152" cy="121" r="4" fill="#F59E0B" />
          <rect x="62" y="116" width="26" height="10" rx="2" fill="#334155" />
          {/* Rubber feet */}
          <rect x="58" y="148" width="14" height="5" rx="2" fill="#0F172A" />
          <rect x="168" y="148" width="14" height="5" rx="2" fill="#0F172A" />
        </svg>
      </div>
    );
  }

  return (
    <div className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F1F3F6] to-[#E5E7EB] p-6 text-center ${className}`}>
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-zinc-500 shadow-xs">
        <Package className="h-6 w-6" />
      </div>
      <span className="text-xs font-medium text-zinc-600 line-clamp-2 max-w-[180px]">
        {product.brand} {product.name}
      </span>
    </div>
  );
}
