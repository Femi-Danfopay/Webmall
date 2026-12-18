import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { formatNaira } from '../lib/supabase';
import type { OrderStatus, StoreOrder } from '../types/store';

interface TrackOrderModalProps {
  isOpen: boolean;
  orders: StoreOrder[];
  onClose: () => void;
}

const TIMELINE_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'Awaiting Transfer Confirmation', label: 'Order Placed' },
  { status: 'Pending', label: 'Confirmed & Packed' },
  { status: 'Dispatched', label: 'Out for Lagos Delivery' },
  { status: 'Delivered', label: 'Delivered' },
];

function getStepIndex(status: OrderStatus): number {
  const idx = TIMELINE_STEPS.findIndex((s) => s.status === status);
  return idx === -1 ? 0 : idx;
}

export function TrackOrderModal({
  isOpen,
  orders,
  onClose,
}: TrackOrderModalProps) {
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState(false);

  if (!isOpen) return null;

  const trimmed = query.trim().toLowerCase();
  const digitsOnly = query.replace(/\D/g, '');

  const matchedOrders = trimmed
    ? orders.filter((ord) => {
        const codeMatch = ord.order_code.toLowerCase().includes(trimmed);
        const ordDigits = ord.customer_phone.replace(/\D/g, '');
        const phoneMatch =
          digitsOnly.length >= 6 && ordDigits.includes(digitsOnly);
        return codeMatch || phoneMatch;
      })
    : [];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearched(true);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Track Your WebMall Order"
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#18181B]">
              Track Your Order
            </h2>
            <p className="text-xs text-zinc-500">
              Enter your WBM order reference or phone number to check live delivery status.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close track order modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearched(true);
                }}
                placeholder="e.g. WBM-8421 or 0803 412 8890"
                className="h-11 w-full rounded-lg border border-zinc-300 bg-[#F5F6F8] pl-9 pr-3 text-sm text-[#18181B] focus:border-[#F68B1E] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-11 shrink-0 rounded-lg bg-[#F68B1E] px-5 text-sm font-bold text-[#18181B] hover:bg-[#E57D12]"
            >
              Track
            </button>
          </form>

          {/* Quick Sample Lookup Chips */}
          {orders.length > 0 && !query.trim() && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <span>Recent refs:</span>
              {orders.slice(0, 2).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    setQuery(o.order_code);
                    setSearched(true);
                  }}
                  className="rounded-md border border-zinc-200 bg-[#F5F6F8] px-2.5 py-1 font-mono font-semibold text-[#18181B] hover:border-[#F68B1E]"
                >
                  {o.order_code}
                </button>
              ))}
            </div>
          )}

          {searched && query.trim() && matchedOrders.length === 0 && (
            <div className="rounded-xl border border-zinc-200 bg-[#F5F6F8] p-6 text-center">
              <p className="text-sm font-bold text-[#18181B]">No matching order found</p>
              <p className="mt-1 text-xs text-zinc-500">
                Double-check your <span className="font-mono">WBM-...</span> code or the phone number used at checkout.
              </p>
            </div>
          )}

          {matchedOrders.map((order) => {
            const activeIdx = getStepIndex(order.status);
            return (
              <div
                key={order.id}
                className="rounded-xl border border-zinc-200 bg-white p-4 space-y-4"
              >
                <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-3">
                  <div>
                    <p className="font-mono text-sm font-extrabold text-[#18181B]">
                      {order.order_code}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {order.customer_name} · {order.payment_method}
                    </p>
                  </div>
                  <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-800">
                    {order.status}
                  </span>
                </div>

                {/* 4-Stage Delivery Timeline */}
                <div className="space-y-2.5">
                  {TIMELINE_STEPS.map((stage, idx) => {
                    const done = idx <= activeIdx;
                    const Icon =
                      idx === 0
                        ? Clock
                        : idx === 1
                          ? PackageCheck
                          : idx === 2
                            ? Truck
                            : CheckCircle2;
                    return (
                      <div key={stage.status} className="flex items-center gap-3">
                        <div
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                            done
                              ? 'bg-emerald-600 text-white'
                              : 'bg-zinc-100 text-zinc-400'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </div>
                        <span
                          className={`text-xs font-semibold ${
                            done ? 'text-[#18181B]' : 'text-zinc-400'
                          }`}
                        >
                          {stage.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-lg bg-[#F5F6F8] p-3 text-xs space-y-1.5">
                  <div className="flex items-start gap-1.5 text-zinc-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F68B1E]" />
                    <span>
                      <strong>{order.delivery_zone}:</strong> {order.delivery_address}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-zinc-200 pt-2 font-bold text-[#18181B] tabular-nums">
                    <span>
                      {order.items.reduce((acc, i) => acc + i.quantity, 0)} item(s)
                    </span>
                    <span>Total: {formatNaira(order.total_amount)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
