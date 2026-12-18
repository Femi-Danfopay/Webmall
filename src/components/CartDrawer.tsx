import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Landmark,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  compressImageFile,
  formatNaira,
  normalizeWhatsAppNumber,
} from '../lib/supabase';
import {
  LAGOS_DELIVERY_ZONES,
  type CartItem,
  type LagosZoneId,
  type OrderItemSnapshot,
  type PaymentMethod,
  type StoreOrder,
  type StoreSettings,
} from '../types/store';
import { ProductVisual } from './ProductVisual';

interface CartDrawerProps {
  isOpen: boolean;
  initialMode?: 'cart' | 'checkout';
  items: CartItem[];
  storeSettings: StoreSettings;
  onClose: () => void;
  onUpdateQty: (productId: string, nextQty: number) => void;
  onRemoveItem: (productId: string) => void;
  onOrderConfirmed: (order: StoreOrder, whatsappUrl: string) => Promise<void>;
}

type DrawerMode = 'cart' | 'checkout';
type CheckoutStep = 1 | 2 | 3;

export function CartDrawer({
  isOpen,
  initialMode = 'cart',
  items,
  storeSettings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onOrderConfirmed,
}: CartDrawerProps) {
  const [mode, setMode] = useState<DrawerMode>(initialMode);
  const [step, setStep] = useState<CheckoutStep>(1);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setStep(1);
      setStepError('');
    }
  }, [isOpen, initialMode]);

  // Step 1: Customer & Full Delivery Address
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [zoneId, setZoneId] = useState<LagosZoneId>('mainland');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [stepError, setStepError] = useState('');

  // Step 3: Payment Method & Bank Transfer Proof
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [copiedField, setCopiedField] = useState<'account' | 'amount' | null>(null);
  const [transferReceiptUrl, setTransferReceiptUrl] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const receiptInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const selectedZone =
    LAGOS_DELIVERY_ZONES.find((z) => z.id === zoneId) ?? LAGOS_DELIVERY_ZONES[0];

  const snapshots: OrderItemSnapshot[] = items.map(({ product, quantity }) => {
    const isWholesale = quantity >= 3;
    const unitPrice = isWholesale ? product.wholesale_price : product.retail_price;
    return {
      product_id: product.id,
      name: product.name,
      brand: product.brand,
      quantity,
      unit_price: unitPrice,
      is_wholesale: isWholesale,
      line_total: unitPrice * quantity,
    };
  });

  const subtotal = snapshots.reduce((sum, item) => sum + item.line_total, 0);
  const retailBaseline = items.reduce(
    (sum, { product, quantity }) => sum + product.retail_price * quantity,
    0
  );
  const bulkSavings = Math.max(0, retailBaseline - subtotal);
  const deliveryFee = items.length > 0 ? selectedZone.fee : 0;
  const grandTotal = subtotal + deliveryFee;
  const totalCount = items.reduce((acc, i) => acc + i.quantity, 0);

  const handleClose = () => {
    setMode('cart');
    setStep(1);
    setStepError('');
    onClose();
  };

  const validateStep1 = (): boolean => {
    if (!customerName.trim()) {
      setStepError('Please enter your full name.');
      return false;
    }
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setStepError('Please enter a valid Nigerian phone / WhatsApp number.');
      return false;
    }
    if (zoneId !== 'pickup' && deliveryAddress.trim().length < 8) {
      setStepError(
        'Please enter your detailed street & landmark address for Lagos dispatch.'
      );
      return false;
    }
    setStepError('');
    return true;
  };

  const handleCopyValue = async (text: string, field: 'account' | 'amount') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleReceiptSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingReceipt(true);
    setStepError('');
    try {
      const compressed = await compressImageFile(file);
      setTransferReceiptUrl(compressed);
    } catch {
      setStepError('Could not process receipt image. Try another screenshot.');
    } finally {
      setUploadingReceipt(false);
      e.target.value = '';
    }
  };

  const handleConfirmOrder = async () => {
    if (submitting || items.length === 0) return;
    setSubmitting(true);

    const orderCode = `WBM-${Math.floor(1000 + Math.random() * 9000)}`;
    const resolvedAddress =
      zoneId === 'pickup'
        ? deliveryAddress.trim()
          ? `Shop Pickup (${deliveryAddress.trim()})`
          : 'Shop Pickup (Alaba / Ikeja Hub)'
        : deliveryAddress.trim();

    const isBankTransfer = paymentMethod === 'Bank Transfer';

    const order: StoreOrder = {
      id: `ord-${Date.now().toString(36)}`,
      order_code: orderCode,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      delivery_zone: selectedZone.label,
      delivery_address: resolvedAddress,
      delivery_note: deliveryNote.trim() || undefined,
      delivery_fee: deliveryFee,
      subtotal,
      total_amount: grandTotal,
      payment_method: paymentMethod,
      transfer_receipt_url: isBankTransfer && transferReceiptUrl ? transferReceiptUrl : undefined,
      status: isBankTransfer ? 'Awaiting Transfer Confirmation' : 'Pending',
      items: snapshots,
      created_at: new Date().toISOString(),
    };

    const waNumber = normalizeWhatsAppNumber(storeSettings.whatsapp_number);
    const headerLine = isBankTransfer
      ? `*WEBMALL TRANSFER PAYMENT PROOF (${orderCode})*`
      : `*NEW WEBMALL ORDER (${orderCode})*`;

    const lines = [
      headerLine,
      `Customer: ${order.customer_name}`,
      `Phone: ${order.customer_phone}`,
      `Zone: ${order.delivery_zone} (${deliveryFee === 0 ? 'Free' : formatNaira(deliveryFee)})`,
      `Address: ${order.delivery_address}`,
      ...(order.delivery_note ? [`Note: ${order.delivery_note}`] : []),
      '',
      '*Order Items:*',
      ...snapshots.map(
        (item) =>
          `- ${item.quantity}x ${item.name} @ ${formatNaira(item.unit_price)}${
            item.is_wholesale ? ' (Bulk Rate)' : ''
          } = ${formatNaira(item.line_total)}`
      ),
      '',
      `Subtotal: ${formatNaira(subtotal)}`,
      `Delivery Fee: ${formatNaira(deliveryFee)}`,
      `*Grand Total: ${formatNaira(grandTotal)}*`,
      ...(isBankTransfer
        ? [
            '',
            `Paid via Bank Transfer to: ${storeSettings.bank_name} (${storeSettings.account_number})`,
            transferReceiptUrl
              ? 'Transfer receipt screenshot uploaded at checkout (attaching here too).'
              : 'Please confirm transfer receipt.',
          ]
        : ['', 'Payment Method: WhatsApp Order']),
    ];

    const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(
      lines.join('\n')
    )}`;

    try {
      await onOrderConfirmed(order, whatsappUrl);
      // Reset checkout state cleanly
      setMode('cart');
      setStep(1);
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryAddress('');
      setDeliveryNote('');
      setTransferReceiptUrl('');
      setStepError('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'cart' ? 'Shopping Cart' : 'WebMall 3-Step Checkout'}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="border-b border-zinc-200 px-5 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {mode === 'checkout' ? (
                <button
                  type="button"
                  onClick={() => {
                    if (step > 1) {
                      setStep((s) => (s - 1) as CheckoutStep);
                    } else {
                      setMode('cart');
                    }
                    setStepError('');
                  }}
                  aria-label="Go back"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : (
                <ShoppingBag className="h-5 w-5 text-[#F68B1E]" />
              )}
              <div>
                <h2 className="font-display text-lg font-bold text-[#18181B]">
                  {mode === 'cart'
                    ? `Your Cart (${totalCount})`
                    : 'Jumia-Speed Checkout'}
                </h2>
                {mode === 'checkout' && (
                  <p className="text-[11px] font-medium text-zinc-500">
                    ₦0 Gateway Fees · Direct Bank Transfer &amp; WhatsApp
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close drawer"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* 3-Step Progress Bar in Checkout Mode */}
          {mode === 'checkout' && items.length > 0 && (
            <div className="mt-3.5 grid grid-cols-3 gap-2">
              {[
                { num: 1 as const, label: '1. Address' },
                { num: 2 as const, label: '2. Summary' },
                { num: 3 as const, label: '3. Payment' },
              ].map((item) => {
                const isCurrent = step === item.num;
                const isCompleted = step > item.num;
                return (
                  <button
                    key={item.num}
                    type="button"
                    disabled={item.num > step}
                    onClick={() => {
                      if (item.num < step) {
                        setStep(item.num);
                        setStepError('');
                      }
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-semibold transition-colors ${
                      isCurrent
                        ? 'bg-[#18181B] text-white'
                        : isCompleted
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-[#F5F6F8] text-zinc-400 cursor-not-allowed'
                    }`}
                  >
                    {isCompleted && <Check className="h-3.5 w-3.5 shrink-0" />}
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F6F8] text-zinc-400">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="mt-4 font-display text-base font-bold text-[#18181B]">
                Your cart is empty
              </p>
              <p className="mt-1 max-w-[260px] text-xs text-zinc-500">
                Add freezers, ACs, fans, or generators. Ordering 3+ units unlocks automatic bulk wholesale pricing.
              </p>
            </div>
          ) : mode === 'cart' ? (
            /* ================= CART LIST VIEW ================= */
            <div className="divide-y divide-zinc-100">
              {items.map(({ product, quantity }) => {
                const isWholesale = quantity >= 3;
                const activeUnit = isWholesale
                  ? product.wholesale_price
                  : product.retail_price;
                const neededForBulk = 3 - quantity;

                return (
                  <div key={product.id} className="py-3.5 first:pt-0">
                    <div className="flex gap-3">
                      <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-zinc-200/60 bg-[#F1F3F6]">
                        <ProductVisual product={product} />
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#18181B] line-clamp-2">
                            {product.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(product.id)}
                            aria-label={`Remove ${product.name}`}
                            className="shrink-0 rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-1 flex items-baseline gap-2 tabular-nums">
                          <span className="text-sm font-bold text-[#18181B]">
                            {formatNaira(activeUnit)}
                          </span>
                          {isWholesale && (
                            <span className="text-xs text-zinc-400 line-through">
                              {formatNaira(product.retail_price)}
                            </span>
                          )}
                          <span className="text-xs text-zinc-500">/ unit</span>
                        </div>

                        {isWholesale ? (
                          <div className="mt-1.5 inline-flex w-fit items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                            <Tag className="h-3 w-3" />
                            <span>Bulk Wholesale Rate Applied</span>
                          </div>
                        ) : (
                          <p className="mt-1 text-[11px] font-medium text-zinc-500 tabular-nums">
                            Add {neededForBulk} more for {formatNaira(product.wholesale_price)}/ea bulk rate
                          </p>
                        )}

                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="flex h-9 items-center rounded-lg border border-zinc-300 bg-white">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(product.id, quantity - 1)}
                              className="flex h-full w-9 items-center justify-center rounded-l-lg text-zinc-700 hover:bg-zinc-50"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-bold tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(product.id, quantity + 1)}
                              disabled={quantity >= product.stock}
                              className="flex h-full w-9 items-center justify-center rounded-r-lg text-zinc-700 hover:bg-zinc-50 disabled:opacity-40"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <span className="text-sm font-bold text-[#18181B] tabular-nums">
                            {formatNaira(activeUnit * quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : step === 1 ? (
            /* ================= STEP 1: CUSTOMER & FULL DELIVERY ADDRESS ================= */
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#18181B]">
                  1. Customer &amp; Lagos Delivery Address
                </h3>
                <p className="text-xs text-zinc-500">
                  Enter your contact details and exact landmark for same-day Lagos dispatch.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-semibold text-zinc-700 mb-1">
                    Full Name
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Tunde Adeyemi"
                    className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-[#18181B] placeholder:text-zinc-400 focus:border-[#F68B1E] focus:outline-none focus:ring-2 focus:ring-[#F68B1E]/25"
                  />
                </div>

                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-semibold text-zinc-700 mb-1">
                    Phone / WhatsApp (+234...)
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. 0803 456 7890"
                    className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-[#18181B] placeholder:text-zinc-400 focus:border-[#F68B1E] focus:outline-none focus:ring-2 focus:ring-[#F68B1E]/25"
                  />
                </div>
              </div>

              {/* Lagos Delivery Zone Selector */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-2">
                  Lagos Delivery Zone
                </label>
                <div className="space-y-2">
                  {LAGOS_DELIVERY_ZONES.map((zone) => {
                    const active = zone.id === zoneId;
                    return (
                      <button
                        key={zone.id}
                        type="button"
                        onClick={() => setZoneId(zone.id)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-colors ${
                          active
                            ? 'border-[#F68B1E] bg-[#F68B1E]/10'
                            : 'border-zinc-200 bg-white hover:bg-zinc-50'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-bold text-[#18181B]">
                            {zone.label}
                          </p>
                          <p className="text-xs text-zinc-500">{zone.subtitle}</p>
                        </div>
                        <span className="text-sm font-extrabold text-[#18181B] tabular-nums shrink-0 ml-3">
                          {zone.fee === 0 ? 'Free · ₦0' : formatNaira(zone.fee)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="chk-address" className="block text-xs font-semibold text-zinc-700 mb-1">
                  {zoneId === 'pickup'
                    ? 'Preferred Pickup Hub (Optional)'
                    : 'Detailed Street / Landmark Delivery Address'}
                </label>
                <textarea
                  id="chk-address"
                  rows={2}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder={
                    zoneId === 'pickup'
                      ? 'e.g. Alaba International Showroom or Ikeja Computer Village Hub'
                      : 'House 14, Adetola Street, off Obanikoro Bus Stop, Lagos'
                  }
                  className="w-full rounded-lg border border-zinc-300 bg-white p-3 text-sm text-[#18181B] placeholder:text-zinc-400 focus:border-[#F68B1E] focus:outline-none focus:ring-2 focus:ring-[#F68B1E]/25"
                />
              </div>

              <div>
                <label htmlFor="chk-note" className="block text-xs font-semibold text-zinc-700 mb-1">
                  Delivery Note (Optional)
                </label>
                <input
                  id="chk-note"
                  type="text"
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  placeholder="e.g. Call me at the estate gate, black SUV outside"
                  className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm text-[#18181B] placeholder:text-zinc-400 focus:border-[#F68B1E] focus:outline-none focus:ring-2 focus:ring-[#F68B1E]/25"
                />
              </div>

              {stepError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {stepError}
                </p>
              )}
            </div>
          ) : step === 2 ? (
            /* ================= STEP 2: ORDER & WHOLESALE PRICE SUMMARY ================= */
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#18181B]">
                  2. Order &amp; Wholesale Summary
                </h3>
                <p className="text-xs text-zinc-500">
                  Verify your delivery details and automatic 3+ unit bulk savings before payment.
                </p>
              </div>

              {/* Delivery Snapshot Card */}
              <div className="rounded-xl border border-zinc-200 bg-[#F5F6F8] p-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#18181B]">
                    <MapPin className="h-3.5 w-3.5 text-[#F68B1E]" />
                    <span>{selectedZone.label}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="font-semibold text-[#D97706] hover:underline"
                  >
                    Edit Address
                  </button>
                </div>
                <p className="font-semibold text-[#18181B]">
                  {customerName} · <span className="tabular-nums">{customerPhone}</span>
                </p>
                <p className="text-zinc-600">
                  {zoneId === 'pickup'
                    ? deliveryAddress.trim() || 'Shop Pickup (Alaba / Ikeja Hub)'
                    : deliveryAddress}
                </p>
                {deliveryNote.trim() && (
                  <p className="text-zinc-500 italic">Note: {deliveryNote}</p>
                )}
              </div>

              {/* Itemized List */}
              <div className="rounded-xl border border-zinc-200 bg-white divide-y divide-zinc-100">
                {snapshots.map((item) => (
                  <div
                    key={item.product_id}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#18181B] truncate">
                        {item.quantity}x {item.name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500 tabular-nums">
                        <span>{formatNaira(item.unit_price)} each</span>
                        {item.is_wholesale && (
                          <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            Bulk 3+ Rate Applied
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 font-bold text-[#18181B] tabular-nums">
                      {formatNaira(item.line_total)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Totals Breakdown */}
              <div className="rounded-xl border border-zinc-200 bg-white p-4 space-y-2 text-sm tabular-nums">
                <div className="flex justify-between text-zinc-600">
                  <span>Items Subtotal</span>
                  <span className="font-semibold text-[#18181B]">{formatNaira(subtotal)}</span>
                </div>
                {bulkSavings > 0 && (
                  <div className="flex justify-between text-xs font-bold text-emerald-700">
                    <span>Automatic Bulk Wholesale Discount</span>
                    <span>-{formatNaira(bulkSavings)}</span>
                  </div>
                )}
                <div className="flex justify-between text-zinc-600">
                  <span>Delivery ({selectedZone.label})</span>
                  <span className="font-semibold text-[#18181B]">
                    {deliveryFee === 0 ? 'Free · ₦0' : formatNaira(deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-zinc-200 pt-2.5 font-display text-lg font-extrabold text-[#18181B]">
                  <span>Grand Total</span>
                  <span>{formatNaira(grandTotal)}</span>
                </div>
              </div>
            </div>
          ) : (
            /* ================= STEP 3: PAYMENT METHOD (BANK TRANSFER OR WHATSAPP) ================= */
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#18181B]">
                  3. Select Payment Method
                </h3>
                <p className="text-xs text-zinc-500">
                  Pay directly to WebMall&apos;s bank account with ₦0 gateway charges, or send via WhatsApp.
                </p>
              </div>

              {/* Payment Method Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('Bank Transfer')}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${
                    paymentMethod === 'Bank Transfer'
                      ? 'border-[#F68B1E] bg-[#F68B1E]/10'
                      : 'border-zinc-200 bg-white hover:bg-zinc-50'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <Landmark className="h-4 w-4 text-[#D97706]" />
                    <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                      Instant · ₦0 Fee
                    </span>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm font-bold text-[#18181B]">
                    Bank Transfer
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('WhatsApp')}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors ${
                    paymentMethod === 'WhatsApp'
                      ? 'border-[#10B981] bg-emerald-50/70'
                      : 'border-zinc-200 bg-white hover:bg-zinc-50'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <MessageCircle className="h-4 w-4 text-emerald-600" />
                    <span className="text-[10px] font-bold uppercase tracking-wide text-zinc-500">
                      Chat Order
                    </span>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm font-bold text-[#18181B]">
                    WhatsApp Order
                  </p>
                </button>
              </div>

              {paymentMethod === 'Bank Transfer' ? (
                <div className="space-y-4">
                  {/* Sleek Bank Transfer Account Card */}
                  <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-[#18181B] text-white">
                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                      <span className="text-xs font-semibold text-zinc-300">
                        Transfer Exact Amount To
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyValue(String(Math.round(grandTotal)), 'amount')
                        }
                        className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 font-display text-sm font-extrabold text-[#F68B1E] hover:bg-white/20 tabular-nums"
                      >
                        <span>{formatNaira(grandTotal)}</span>
                        {copiedField === 'amount' ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3 text-zinc-300" />
                        )}
                      </button>
                    </div>

                    <div className="p-4 space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                            Bank Name
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-white">
                            {storeSettings.bank_name}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] uppercase tracking-wider text-zinc-400">
                            Account Name
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-white">
                            {storeSettings.account_name}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between rounded-xl bg-white/10 px-3.5 py-3">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-zinc-300">
                            10-Digit Account Number
                          </p>
                          <p className="mt-0.5 font-mono text-xl font-extrabold tracking-wider text-white tabular-nums">
                            {storeSettings.account_number}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleCopyValue(storeSettings.account_number, 'account')
                          }
                          className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-colors whitespace-nowrap ${
                            copiedField === 'account'
                              ? 'bg-emerald-500 text-white'
                              : 'bg-[#F68B1E] text-[#18181B] hover:bg-[#E57D12]'
                          }`}
                        >
                          {copiedField === 'account' ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Optional Transfer Receipt Screenshot Picker */}
                  <div className="rounded-xl border border-zinc-200 bg-[#F5F6F8] p-3.5">
                    <input
                      ref={receiptInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleReceiptSelected}
                      className="hidden"
                    />

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-[#18181B]">
                          Upload Transfer Receipt Screenshot (Optional)
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          Speeds up verification by our dispatch desk.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={uploadingReceipt}
                        onClick={() => receiptInputRef.current?.click()}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-semibold text-[#18181B] hover:bg-zinc-50"
                      >
                        <ImagePlus className="h-3.5 w-3.5 text-[#F68B1E]" />
                        <span>{uploadingReceipt ? 'Loading...' : transferReceiptUrl ? 'Change' : 'Upload'}</span>
                      </button>
                    </div>

                    {transferReceiptUrl && (
                      <div className="mt-3 flex items-center gap-3 rounded-lg border border-zinc-200 bg-white p-2">
                        <img
                          src={transferReceiptUrl}
                          alt="Transfer receipt preview"
                          className="h-14 w-14 rounded object-cover"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-emerald-700">
                            Receipt screenshot attached
                          </p>
                          <p className="text-[11px] text-zinc-500">
                            Saved with your WBM order
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTransferReceiptUrl('')}
                          className="rounded p-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950 space-y-1.5">
                  <p className="font-display text-sm font-bold">
                    Order Directly via WhatsApp
                  </p>
                  <p className="leading-relaxed text-emerald-900">
                    Your full item list, automatic bulk pricing, and Lagos delivery address will be saved as an official <span className="font-mono font-semibold">WBM-</span> order and formatted for instant WhatsApp confirmation with our Lagos sales desk.
                  </p>
                </div>
              )}

              {stepError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {stepError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Sticky Drawer Footer */}
        {items.length > 0 && (
          <div className="border-t border-zinc-200 bg-[#F5F6F8] px-5 py-4 space-y-3">
            {mode === 'cart' ? (
              <>
                <div className="space-y-1 text-sm tabular-nums">
                  <div className="flex justify-between text-zinc-600">
                    <span>Subtotal ({totalCount} {totalCount === 1 ? 'unit' : 'units'})</span>
                    <span className="font-bold text-[#18181B]">{formatNaira(subtotal)}</span>
                  </div>
                  {bulkSavings > 0 && (
                    <div className="flex justify-between text-xs font-semibold text-emerald-700">
                      <span>Bulk Wholesale Savings</span>
                      <span>-{formatNaira(bulkSavings)}</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMode('checkout');
                    setStep(1);
                    setStepError('');
                  }}
                  className="flex h-12 w-full items-center justify-center rounded-xl bg-[#F68B1E] px-4 text-sm font-extrabold text-[#18181B] hover:bg-[#E57D12] transition-colors tabular-nums"
                >
                  Proceed to Checkout ({formatNaira(subtotal)})
                </button>
              </>
            ) : step === 1 ? (
              <button
                type="button"
                onClick={() => {
                  if (validateStep1()) setStep(2);
                }}
                className="flex h-12 w-full items-center justify-center rounded-xl bg-[#F68B1E] px-4 text-sm font-extrabold text-[#18181B] hover:bg-[#E57D12] transition-colors"
              >
                Continue to Order Summary
              </button>
            ) : step === 2 ? (
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex h-12 w-full items-center justify-center rounded-xl bg-[#F68B1E] px-4 text-sm font-extrabold text-[#18181B] hover:bg-[#E57D12] transition-colors tabular-nums"
              >
                Continue to Payment ({formatNaira(grandTotal)})
              </button>
            ) : paymentMethod === 'Bank Transfer' ? (
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmOrder}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F68B1E] px-4 text-sm font-extrabold text-[#18181B] hover:bg-[#E57D12] disabled:opacity-60 transition-colors"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  {submitting
                    ? 'Confirming Order...'
                    : 'I Have Transferred — Confirm Order'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmOrder}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-sm font-extrabold text-white hover:bg-[#059669] disabled:opacity-60 transition-colors"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                <span>
                  {submitting
                    ? 'Saving Order...'
                    : 'Confirm & Send Order on WhatsApp'}
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
