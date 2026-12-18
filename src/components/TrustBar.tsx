import { Landmark, Package, ShieldCheck, Truck } from 'lucide-react';

export function TrustBar() {
  const items = [
    {
      icon: ShieldCheck,
      title: '1-Yr Official Warranty',
      accent: 'text-emerald-700',
    },
    {
      icon: Truck,
      title: 'Same-Day Lagos Delivery',
      accent: 'text-[#D97706]',
    },
    {
      icon: Package,
      title: 'Retail & Bulk Wholesale',
      accent: 'text-[#18181B]',
    },
    {
      icon: Landmark,
      title: 'Direct Bank Transfer',
      accent: 'text-emerald-700',
    },
  ];

  return (
    <section
      aria-label="Store Guarantees"
      className="mx-auto max-w-[1240px] px-2.5 sm:px-6 pt-2.5 sm:pt-3.5"
    >
      <div className="no-scrollbar flex sm:grid sm:grid-cols-4 items-center gap-2 sm:gap-3 overflow-x-auto pb-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex shrink-0 items-center gap-1.5 sm:gap-2 rounded-lg border border-zinc-200/80 bg-white px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 text-[11px] sm:text-xs font-semibold text-[#18181B] whitespace-nowrap"
            >
              <Icon className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 ${item.accent}`} />
              <span>{item.title}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
