import { useState } from 'react';
import { Check, CheckCircle2, Copy, MessageCircle, Printer, X } from 'lucide-react';
import { formatNaira } from '../lib/supabase';
import type { StoreOrder, StoreSettings } from '../types/store';

interface OrderReceiptModalProps {
  order: StoreOrder | null;
  whatsappUrl?: string;
  storeSettings: StoreSettings;
  onClose: () => void;
}

export function OrderReceiptModal({
  order,
  whatsappUrl,
  storeSettings,
  onClose,
}: OrderReceiptModalProps) {
  const [copied, setCopied] = useState(false);

  if (!order) return null;

  const isBankTransfer = order.payment_method === 'Bank Transfer';

  const summaryText = [
    `WebMall Official Receipt: ${order.order_code}`,
    `Status: ${order.status}`,
    `Customer: ${order.customer_name} (${order.customer_phone})`,
    `Zone: ${order.delivery_zone} — ${order.delivery_address}`,
    ...(order.delivery_note ? [`Note: ${order.delivery_note}`] : []),
    `Payment: ${order.payment_method}${
      isBankTransfer
        ? ` (${storeSettings.bank_name} · ${storeSettings.account_number})`
        : ''
    }`,
    ...order.items.map(
      (i) => `- ${i.quantity}x ${i.name}: ${formatNaira(i.line_total)}`
    ),
    `Delivery: ${formatNaira(order.delivery_fee)}`,
    `Total: ${formatNaira(order.total_amount)}`,
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Official Order Receipt"
    >
      <div
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-zinc-200 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                {isBankTransfer
                  ? 'Order Recorded · Awaiting Confirmation'
                  : 'Order Confirmed'}
              </p>
              <h2 className="font-display text-xl font-extrabold text-[#18181B] tabular-nums">
                Receipt <span className="font-mono">{order.order_code}</span>
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Customer & Delivery */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-zinc-200 bg-[#F5F6F8] p-4 text-xs">
            <div>
              <p className="text-zinc-500">Customer</p>
              <p className="mt-0.5 font-semibold text-[#18181B]">{order.customer_name}</p>
              <p className="text-zinc-600 tabular-nums">{order.customer_phone}</p>
            </div>
            <div>
              <p className="text-zinc-500">Lagos Delivery ({order.delivery_zone})</p>
              <p className="mt-0.5 font-semibold text-[#18181B]">{order.delivery_address}</p>
              {order.delivery_note && (
                <p className="mt-0.5 text-zinc-500 italic">Note: {order.delivery_note}</p>
              )}
            </div>
            <div className="sm:col-span-2 border-t border-zinc-200 pt-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-zinc-500">
                Payment:{' '}
                <strong className="text-[#18181B]">{order.payment_method}</strong>
                {isBankTransfer ? ` · ${storeSettings.bank_name}` : ''}
              </span>
              <span className="font-semibold text-amber-700">
                {order.status}
              </span>
            </div>
          </div>

          {/* Transfer Receipt Thumbnail if uploaded */}
          {order.transfer_receipt_url && (
            <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3">
              <img
                src={order.transfer_receipt_url}
                alt="Uploaded transfer receipt"
                className="h-14 w-14 rounded-lg object-cover border border-zinc-200"
              />
              <div className="text-xs">
                <p className="font-bold text-[#18181B]">Transfer Receipt Attached</p>
                <p className="text-zinc-500">
                  Saved with order <span className="font-mono">{order.order_code}</span>
                </p>
              </div>
            </div>
          )}

          {/* Itemized Breakdown */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-zinc-500 mb-2">
              Items Purchased
            </p>
            <div className="divide-y divide-zinc-100 border-y border-zinc-200">
              {order.items.map((item) => (
                <div
                  key={item.product_id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#18181B] truncate">
                      {item.quantity}x {item.name}
                    </p>
                    <p className="text-xs text-zinc-500 tabular-nums">
                      {formatNaira(item.unit_price)} each
                      {item.is_wholesale ? ' · Bulk Rate Applied' : ''}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold text-[#18181B] tabular-nums">
                    {formatNaira(item.line_total)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-1 text-sm tabular-nums">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span>{formatNaira(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>Delivery ({order.delivery_zone})</span>
                <span>{order.delivery_fee === 0 ? 'Free · ₦0' : formatNaira(order.delivery_fee)}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-2 font-display text-lg font-extrabold text-[#18181B]">
                <span>Total</span>
                <span>{formatNaira(order.total_amount)}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2.5">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-sm font-bold text-white hover:bg-[#059669] transition-colors"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>
                  {isBankTransfer
                    ? 'Send Payment Proof to WebMall on WhatsApp'
                    : 'Send Order Summary to WebMall on WhatsApp'}
                </span>
              </a>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopy}
                className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-[#18181B] hover:bg-zinc-50"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Copied Receipt' : 'Copy Summary'}</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-[#18181B] hover:bg-zinc-50"
              >
                <Printer className="h-4 w-4" />
                <span>Print Receipt</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-full items-center justify-center rounded-lg bg-[#F68B1E] text-sm font-bold text-[#18181B] hover:bg-[#E57D12] transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
