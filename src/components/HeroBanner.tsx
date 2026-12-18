import { ArrowRight } from 'lucide-react';
import { HERO_IMAGE_PATH } from '../data/seedProducts';

interface HeroBannerProps {
  onBrowseClick: () => void;
}

export function HeroBanner({ onBrowseClick }: HeroBannerProps) {
  return (
    <section className="mx-auto max-w-[1240px] px-2.5 sm:px-6 pt-2.5 sm:pt-5">
      <div className="relative h-32 sm:h-48 lg:h-60 overflow-hidden rounded-xl border border-zinc-200/80 bg-[#18181B]">
        {/* Background Showcase Photography */}
        <img
          src={HERO_IMAGE_PATH}
          alt="WebMall showroom featuring silver chest freezer, split air conditioner, and standing fan"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Measured Contrast Scrim */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#18181B]/95 via-[#18181B]/80 to-[#18181B]/25 sm:to-transparent" />

        {/* Foreground Content */}
        <div className="relative z-10 flex h-full flex-col justify-center px-4 sm:px-8 lg:px-10 max-w-xl">
          <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#F68B1E]">
            Lagos Retail &amp; 3+ Bulk Wholesale
          </p>
          <h1 className="mt-1 font-display text-base sm:text-2xl lg:text-3xl font-extrabold leading-tight tracking-tight text-white [text-wrap:balance]">
            Quality Freezers, ACs &amp; Fans at Retail &amp; Bulk Prices
          </h1>
          <div className="mt-2.5 sm:mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={onBrowseClick}
              className="inline-flex h-8 sm:h-10 items-center gap-1.5 rounded-lg bg-[#F68B1E] px-3.5 sm:px-5 text-xs sm:text-sm font-bold text-[#18181B] hover:bg-[#E57D12] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Browse Appliances</span>
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <span className="hidden sm:inline text-xs font-medium text-zinc-200">
              Same-day Lagos dispatch
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
