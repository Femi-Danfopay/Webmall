import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  Camera,
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  Landmark,
  Lock,
  LogOut,
  Minus,
  PackagePlus,
  Pencil,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  compressImageFile,
  formatNaira,
  isMissingProjectSubdomain,
  supabase,
} from '../lib/supabase';
import {
  PRODUCT_CATEGORIES,
  type OrderStatus,
  type Product,
  type ProductCategory,
  type StoreOrder,
  type StoreSettings,
} from '../types/store';
import { ProductVisual } from './ProductVisual';

interface AdminPanelProps {
  products: Product[];
  orders: StoreOrder[];
  storeSettings: StoreSettings;
  onSaveSettings: (
    settings: Omit<StoreSettings, 'id' | 'updated_at'>
  ) => Promise<void>;
  onAddProduct: (product: Omit<Product, 'id' | 'created_at'>) => Promise<void>;
  onUpdateProduct: (
    id: string,
    patch: Partial<Pick<Product, 'stock' | 'retail_price' | 'old_price' | 'wholesale_price'>>
  ) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

const POPULAR_BANKS = ['OPay', 'Moniepoint MFB', 'GTBank', 'Access Bank', 'Zenith Bank'];

export function AdminPanel({
  products,
  orders,
  storeSettings,
  onSaveSettings,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
}: AdminPanelProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) {
          setSession(data.session ?? null);
          setAuthChecking(false);
        }
      })
      .catch(() => {
        if (active) setAuthChecking(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (active) {
          setSession(nextSession ?? null);
          setAuthChecking(false);
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const [activeTab, setActiveTab] = useState<'inventory' | 'orders'>('inventory');
  const [inventorySearch, setInventorySearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<'All' | OrderStatus>('All');

  // Store Payment & WhatsApp Settings Card State
  const [showPaymentSettings, setShowPaymentSettings] = useState(false);
  const [bankName, setBankName] = useState(storeSettings.bank_name);
  const [accountNumber, setAccountNumber] = useState(storeSettings.account_number);
  const [accountName, setAccountName] = useState(storeSettings.account_name);
  const [whatsappNumber, setWhatsappNumber] = useState(storeSettings.whatsapp_number);
  const [settingsError, setSettingsError] = useState('');
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // 3-Step Add Product Wizard State
  const [showAddForm, setShowAddForm] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Freezers & Fridges');
  const [imageUrl, setImageUrl] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [retailPrice, setRetailPrice] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [wholesalePrice, setWholesalePrice] = useState('');
  const [stock, setStock] = useState('10');
  const [specs, setSpecs] = useState('');
  const [formError, setFormError] = useState('');
  const [publishing, setPublishing] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  // Inline Edit Price State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRetail, setEditRetail] = useState('');
  const [editWholesale, setEditWholesale] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewReceipt, setPreviewReceipt] = useState<string | null>(null);

  const handleOwnerSignIn = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedEmail = loginEmail.trim();
    if (!trimmedEmail || !loginPassword) {
      setAuthError('Enter your Supabase owner email and password.');
      return;
    }

    setSigningIn(true);
    setAuthError('');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: loginPassword,
      });

      if (error) {
        const msg = error.message || 'Invalid owner credentials.';
        if (
          msg.toLowerCase().includes('failed to fetch') &&
          isMissingProjectSubdomain
        ) {
          setAuthError(
            'Cannot sign in against https://supabase.co (that is Supabase’s main website, not your project API). Add your full Project URL (https://<project-ref>.supabase.co) as VITE_SUPABASE_URL.'
          );
        } else {
          setAuthError(msg);
        }
        return;
      }

      if (data.session) {
        setSession(data.session);
        setLoginPassword('');
      }
    } catch {
      setAuthError(
        isMissingProjectSubdomain
          ? 'Cannot sign in against https://supabase.co (that is Supabase’s main website, not your project API). Add your full Project URL (https://<project-ref>.supabase.co) as VITE_SUPABASE_URL.'
          : 'Unable to reach Supabase Auth. Check your internet connection and project URL.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
      setSession(null);
    } finally {
      setSigningOut(false);
    }
  };

  const handleOpenSettings = () => {
    if (!showPaymentSettings) {
      setBankName(storeSettings.bank_name);
      setAccountNumber(storeSettings.account_number);
      setAccountName(storeSettings.account_name);
      setWhatsappNumber(storeSettings.whatsapp_number);
      setSettingsError('');
      setSettingsSaved(false);
    }
    setShowPaymentSettings((v) => !v);
  };

  const handleSavePaymentSettings = async () => {
    setSettingsError('');
    const digitsOnlyAcc = accountNumber.replace(/\D/g, '');
    const digitsOnlyWa = whatsappNumber.replace(/\D/g, '');
    if (!bankName.trim()) {
      setSettingsError('Enter your Bank Name (e.g. OPay, Moniepoint, GTBank).');
      return;
    }
    if (digitsOnlyAcc.length !== 10) {
      setSettingsError('Account Number must be exactly 10 digits.');
      return;
    }
    if (!accountName.trim()) {
      setSettingsError('Enter the Account Name shown on your bank account.');
      return;
    }
    if (digitsOnlyWa.length < 10) {
      setSettingsError('Enter a valid Store WhatsApp Number.');
      return;
    }

    setSavingSettings(true);
    try {
      await onSaveSettings({
        bank_name: bankName.trim(),
        account_number: digitsOnlyAcc,
        account_name: accountName.trim(),
        whatsapp_number: whatsappNumber.trim(),
      });
      setSettingsSaved(true);
      window.setTimeout(() => setSettingsSaved(false), 2500);
    } finally {
      setSavingSettings(false);
    }
  };

  const handlePhotoSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    setFormError('');
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch {
      setFormError('Could not process photo. Please try another image.');
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const resetWizard = () => {
    setWizardStep(1);
    setName('');
    setBrand('');
    setCategory('Freezers & Fridges');
    setImageUrl('');
    setRetailPrice('');
    setOldPrice('');
    setWholesalePrice('');
    setStock('10');
    setSpecs('');
    setFormError('');
  };

  const handleNextStep = () => {
    setFormError('');
    if (wizardStep === 1) {
      if (!name.trim() || !brand.trim()) {
        setFormError('Enter both Product Name and Brand.');
        return;
      }
      setWizardStep(2);
      return;
    }
    if (wizardStep === 2) {
      const r = Number(retailPrice);
      const w = Number(wholesalePrice);
      if (!r || r <= 0 || !w || w <= 0) {
        setFormError('Enter valid Retail and Bulk (3+) Naira prices.');
        return;
      }
      setWizardStep(3);
    }
  };

  const handlePublishProduct = async () => {
    const r = Number(retailPrice);
    const w = Number(wholesalePrice);
    const o = Number(oldPrice) || Math.round(r * 1.12);
    const s = Math.max(0, Math.round(Number(stock) || 0));

    if (!specs.trim()) {
      setFormError('Add brief key specs (e.g. 200L · Copper Coil · 1-Yr Warranty).');
      return;
    }

    setPublishing(true);
    setFormError('');
    try {
      await onAddProduct({
        name: name.trim(),
        brand: brand.trim(),
        category,
        retail_price: r,
        old_price: o > r ? o : Math.round(r * 1.12),
        wholesale_price: w,
        stock: s,
        specs: specs.trim(),
        image_url: imageUrl,
      });
      resetWizard();
      setShowAddForm(false);
    } finally {
      setPublishing(false);
    }
  };

  const startEditPrice = (product: Product) => {
    setEditingId(product.id);
    setEditRetail(String(product.retail_price));
    setEditWholesale(String(product.wholesale_price));
  };

  const saveEditPrice = async (product: Product) => {
    const nextRetail = Number(editRetail);
    const nextWholesale = Number(editWholesale);
    if (!nextRetail || nextRetail <= 0 || !nextWholesale || nextWholesale <= 0) return;
    await onUpdateProduct(product.id, {
      retail_price: nextRetail,
      wholesale_price: nextWholesale,
      old_price:
        product.old_price > nextRetail
          ? product.old_price
          : Math.round(nextRetail * 1.12),
    });
    setEditingId(null);
  };

  if (authChecking) {
    return (
      <section className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center px-4 py-10">
        <div className="w-full rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm font-medium text-zinc-600">
            Verifying owner session...
          </p>
        </div>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="mx-auto flex min-h-[75vh] max-w-md items-center justify-center px-4 py-10">
        <div className="w-full rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#18181B] text-[#F68B1E]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-center font-display text-xl font-extrabold text-[#18181B]">
            WebMall Owner Sign In
          </h1>
          <p className="mt-1 text-center text-xs text-zinc-500">
            Sign in with your Supabase Auth owner credentials to manage inventory, bank settings, and orders.
          </p>

          <form onSubmit={handleOwnerSignIn} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="owner-email"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Owner Email
              </label>
              <input
                id="owner-email"
                type="email"
                autoComplete="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="owner@webmall.ng"
                className="h-11 w-full rounded-lg border border-zinc-300 bg-[#F5F6F8] px-3 text-sm text-[#18181B] placeholder:text-zinc-400 focus:border-[#F68B1E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F68B1E]/25"
              />
            </div>

            <div>
              <label
                htmlFor="owner-password"
                className="block text-xs font-semibold text-zinc-700 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="owner-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-11 w-full rounded-lg border border-zinc-300 bg-[#F5F6F8] pl-3 pr-10 text-sm text-[#18181B] placeholder:text-zinc-400 focus:border-[#F68B1E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F68B1E]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-zinc-500 hover:text-[#18181B]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={signingIn}
              className="flex h-11 w-full items-center justify-center rounded-lg bg-[#F68B1E] px-4 text-sm font-bold text-[#18181B] hover:bg-[#E57D12] disabled:opacity-60 transition-colors"
            >
              {signingIn ? 'Signing In...' : 'Sign In to Store Manager'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const filteredProducts = products.filter((p) => {
    const q = inventorySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  const filteredOrders = orders.filter((o) =>
    orderFilter === 'All' ? true : o.status === orderFilter
  );

  const attentionCount = orders.filter(
    (o) => o.status === 'Awaiting Transfer Confirmation' || o.status === 'Pending'
  ).length;

  return (
    <section className="mx-auto max-w-[1040px] px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Top Admin Header, Segmented Tabs & Sign Out */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#18181B]">
            Store Manager
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500">
            Signed in as <strong className="text-[#18181B]">{session.user.email}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap tabular-nums ${
                activeTab === 'inventory'
                  ? 'bg-[#18181B] text-white'
                  : 'text-zinc-600 hover:text-[#18181B]'
              }`}
            >
              Inventory ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap tabular-nums ${
                activeTab === 'orders'
                  ? 'bg-[#18181B] text-white'
                  : 'text-zinc-600 hover:text-[#18181B]'
              }`}
            >
              Orders ({orders.length}
              {attentionCount > 0 ? ` · ${attentionCount} Active` : ''})
            </button>
          </div>

          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs sm:text-sm font-semibold text-zinc-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 transition-colors whitespace-nowrap"
          >
            <LogOut className="h-4 w-4" />
            <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      {/* COMPACT STORE PAYMENT & WHATSAPP SETTINGS CARD */}
      <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Landmark className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#18181B]">
                Store Payment &amp; WhatsApp Settings
              </h2>
              <p className="text-xs text-zinc-500 truncate tabular-nums">
                {storeSettings.bank_name} · <strong className="font-mono text-[#18181B]">{storeSettings.account_number}</strong> · {storeSettings.account_name} · WA: {storeSettings.whatsapp_number}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenSettings}
            className="h-10 shrink-0 self-start sm:self-auto rounded-lg border border-zinc-300 bg-white px-4 text-xs font-bold text-[#18181B] hover:bg-zinc-50 transition-colors whitespace-nowrap"
          >
            {showPaymentSettings ? 'Close Settings' : 'Edit Bank & WhatsApp'}
          </button>
        </div>

        {showPaymentSettings && (
          <div className="border-t border-zinc-200 bg-[#F5F6F8]/60 p-5 space-y-4">
            {/* Quick-Tap Bank Presets */}
            <div>
              <p className="text-xs font-medium text-zinc-600 mb-1.5">
                Quick-Select Nigerian Bank
              </p>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_BANKS.map((bank) => (
                  <button
                    key={bank}
                    type="button"
                    onClick={() => setBankName(bank)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      bankName === bank
                        ? 'bg-[#18181B] text-white'
                        : 'border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    {bank}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">
                  Bank Name
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g. OPay, Moniepoint MFB, GTBank"
                  className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:border-[#F68B1E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">
                  10-Digit Account Number
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={accountNumber}
                  onChange={(e) =>
                    setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder="e.g. 8034567890"
                  className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 font-mono text-sm font-bold tracking-wider tabular-nums focus:border-[#F68B1E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">
                  Account Name
                </label>
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="e.g. WebMall Appliances Nigeria"
                  className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:border-[#F68B1E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 mb-1">
                  Store WhatsApp Number
                </label>
                <input
                  type="tel"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="e.g. 2348034567890 or 08034567890"
                  className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm tabular-nums focus:border-[#F68B1E] focus:outline-none"
                />
              </div>
            </div>

            {settingsError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {settingsError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-zinc-500">
                Appears automatically on every customer&apos;s checkout &amp; WhatsApp proof link.
              </p>

              <button
                type="button"
                disabled={savingSettings}
                onClick={handleSavePaymentSettings}
                className={`inline-flex h-11 items-center gap-2 rounded-lg px-5 text-xs sm:text-sm font-bold transition-colors ${
                  settingsSaved
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#18181B] text-white hover:bg-zinc-800'
                }`}
              >
                {settingsSaved ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Saved! Live on Checkout</span>
                  </>
                ) : (
                  <span>{savingSettings ? 'Saving...' : 'Save Payment Settings'}</span>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* TAB 1: INVENTORY & 3-STEP QUICK ADD */}
      {activeTab === 'inventory' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F68B1E]/15 text-[#D97706]">
                  <PackagePlus className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-[#18181B]">
                    Add New Product
                  </h2>
                  <p className="text-xs text-zinc-500">
                    3 quick steps · Snap or pick a phone photo (auto-compressed)
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="h-10 rounded-lg bg-[#F68B1E] px-4 text-xs sm:text-sm font-bold text-[#18181B] hover:bg-[#E57D12] transition-colors whitespace-nowrap shrink-0"
              >
                {showAddForm ? 'Close Form' : '+ Add Product'}
              </button>
            </div>

            {showAddForm && (
              <div className="border-t border-zinc-200 p-5 space-y-5">
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { step: 1, label: '1. Photo & Name' },
                    { step: 2, label: '2. Naira Pricing' },
                    { step: 3, label: '3. Stock & Specs' },
                  ].map((item) => {
                    const active = wizardStep === item.step;
                    const done = wizardStep > item.step;
                    return (
                      <button
                        key={item.step}
                        type="button"
                        onClick={() => {
                          if (item.step < wizardStep) setWizardStep(item.step as 1 | 2 | 3);
                        }}
                        className={`rounded-lg px-2.5 py-2 text-xs font-semibold text-left transition-colors ${
                          active
                            ? 'bg-[#18181B] text-white'
                            : done
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-[#F5F6F8] text-zinc-500'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {wizardStep === 1 && (
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-semibold text-zinc-700 mb-2">
                        Product Photo (Auto-compressed, no URL needed)
                      </p>

                      <input
                        ref={cameraInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handlePhotoSelected}
                        className="hidden"
                      />
                      <input
                        ref={galleryInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoSelected}
                        className="hidden"
                      />

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-[#F5F6F8]">
                          {compressing ? (
                            <span className="text-xs text-zinc-500">Compressing...</span>
                          ) : imageUrl ? (
                            <img
                              src={imageUrl}
                              alt="Uploaded preview"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="text-[11px] text-zinc-400 px-2 text-center">
                              No photo yet
                            </span>
                          )}
                        </div>

                        <div className="flex flex-1 flex-wrap gap-2.5">
                          <button
                            type="button"
                            onClick={() => cameraInputRef.current?.click()}
                            className="inline-flex h-11 flex-1 min-w-[140px] items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 text-xs font-semibold text-[#18181B] hover:bg-zinc-50"
                          >
                            <Camera className="h-4 w-4 text-[#F68B1E]" />
                            <span>Snap Photo</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => galleryInputRef.current?.click()}
                            className="inline-flex h-11 flex-1 min-w-[140px] items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 text-xs font-semibold text-[#18181B] hover:bg-zinc-50"
                          >
                            <ImagePlus className="h-4 w-4 text-emerald-600" />
                            <span>Pick from Gallery</span>
                          </button>
                          {imageUrl && (
                            <button
                              type="button"
                              onClick={() => setImageUrl('')}
                              className="inline-flex h-11 items-center justify-center rounded-lg px-3 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1">
                          Product Name
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="e.g. Scanfrost 250L Chest Freezer"
                          className="h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-[#F68B1E] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-600 mb-1">
                          Brand
                        </label>
                        <input
                          type="text"
                          value={brand}
                          onChange={(e) => setBrand(e.target.value)}
                          placeholder="e.g. Scanfrost, Hisense, OX"
                          className="h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-[#F68B1E] focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-zinc-600 mb-1">
                          Category
                        </label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value as ProductCategory)}
                          className="h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-sm focus:border-[#F68B1E] focus:outline-none"
                        >
                          {PRODUCT_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {wizardStep === 2 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">
                        Retail Price (₦)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={retailPrice}
                        onChange={(e) => setRetailPrice(e.target.value)}
                        placeholder="e.g. 365000"
                        className="h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm tabular-nums focus:border-[#F68B1E] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">
                        Wholesale 3+ Price (₦)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={wholesalePrice}
                        onChange={(e) => setWholesalePrice(e.target.value)}
                        placeholder="e.g. 342000"
                        className="h-11 w-full rounded-lg border border-emerald-300 bg-emerald-50/40 px-3 text-sm tabular-nums focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">
                        Old Price (₦, optional)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={oldPrice}
                        onChange={(e) => setOldPrice(e.target.value)}
                        placeholder="Auto +12% if blank"
                        className="h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm tabular-nums focus:border-[#F68B1E] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {wizardStep === 3 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 mb-1">
                        Stock Quantity
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        className="h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm tabular-nums focus:border-[#F68B1E] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-zinc-600 mb-1">
                        Key Specs
                      </label>
                      <input
                        type="text"
                        value={specs}
                        onChange={(e) => setSpecs(e.target.value)}
                        placeholder="e.g. 250L Capacity · Fast Freeze · 1-Yr Warranty"
                        className="h-11 w-full rounded-lg border border-zinc-300 px-3 text-sm focus:border-[#F68B1E] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {formError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-between gap-3 pt-1">
                  {wizardStep > 1 ? (
                    <button
                      type="button"
                      onClick={() => setWizardStep((s) => (s - 1) as 1 | 2)}
                      className="h-11 rounded-lg border border-zinc-300 px-5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
                    >
                      Back
                    </button>
                  ) : (
                    <span />
                  )}

                  {wizardStep < 3 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="h-11 rounded-lg bg-[#18181B] px-6 text-sm font-bold text-white hover:bg-zinc-800"
                    >
                      Continue
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={publishing}
                      onClick={handlePublishProduct}
                      className="h-11 rounded-lg bg-[#F68B1E] px-6 text-sm font-bold text-[#18181B] hover:bg-[#E57D12] disabled:opacity-60"
                    >
                      {publishing ? 'Publishing...' : 'Publish to Storefront'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={inventorySearch}
              onChange={(e) => setInventorySearch(e.target.value)}
              placeholder="Filter inventory by appliance or brand..."
              className="h-11 w-full rounded-xl border border-zinc-200 bg-white pl-10 pr-4 text-sm text-[#18181B] placeholder:text-zinc-400 focus:border-[#F68B1E] focus:outline-none"
            />
          </div>

          <div className="space-y-3">
            {filteredProducts.map((product) => {
              const isEditing = editingId === product.id;
              const isConfirmingDelete = confirmDeleteId === product.id;

              return (
                <div
                  key={product.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-zinc-200/70 bg-[#F1F3F6]">
                        <ProductVisual product={product} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                          {product.brand} · {product.category}
                        </p>
                        <h3 className="font-display text-sm sm:text-base font-bold text-[#18181B] truncate">
                          {product.name}
                        </h3>
                        {!isEditing && (
                          <p className="mt-0.5 text-xs text-zinc-600 tabular-nums">
                            Retail:{' '}
                            <strong className="text-[#18181B]">
                              {formatNaira(product.retail_price)}
                            </strong>{' '}
                            · Bulk 3+:{' '}
                            <strong className="text-emerald-700">
                              {formatNaira(product.wholesale_price)}
                            </strong>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5">
                      <div className="flex h-10 items-center rounded-lg border border-zinc-200 bg-[#F5F6F8]">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProduct(product.id, {
                              stock: Math.max(0, product.stock - 1),
                            })
                          }
                          aria-label={`Decrease stock for ${product.name}`}
                          className="flex h-10 w-10 items-center justify-center rounded-l-lg text-zinc-700 hover:bg-zinc-200/70"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-[4.5rem] px-2 text-center text-xs font-bold tabular-nums text-[#18181B]">
                          {product.stock} in stock
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProduct(product.id, { stock: product.stock + 1 })
                          }
                          aria-label={`Increase stock for ${product.name}`}
                          className="flex h-10 w-10 items-center justify-center rounded-r-lg text-zinc-700 hover:bg-zinc-200/70"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          isEditing ? setEditingId(null) : startEditPrice(product)
                        }
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-[#18181B] hover:bg-zinc-50"
                      >
                        <Pencil className="h-3.5 w-3.5 text-zinc-500" />
                        <span>{isEditing ? 'Cancel' : 'Edit Price'}</span>
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProduct(product.id);
                              setConfirmDeleteId(null);
                            }}
                            className="h-10 rounded-lg bg-red-600 px-3 text-xs font-bold text-white hover:bg-red-700"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-10 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-600"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(product.id)}
                          aria-label={`Delete ${product.name}`}
                          className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-zinc-100 pt-3">
                      <div className="flex-1 min-w-[130px]">
                        <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                          Retail Price (₦)
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          value={editRetail}
                          onChange={(e) => setEditRetail(e.target.value)}
                          className="h-10 w-full rounded-lg border border-zinc-300 px-3 text-sm tabular-nums focus:border-[#F68B1E] focus:outline-none"
                        />
                      </div>
                      <div className="flex-1 min-w-[130px]">
                        <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                          Bulk 3+ Price (₦)
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          value={editWholesale}
                          onChange={(e) => setEditWholesale(e.target.value)}
                          className="h-10 w-full rounded-lg border border-emerald-300 px-3 text-sm tabular-nums focus:border-emerald-600 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => saveEditPrice(product)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#10B981] px-4 text-xs font-bold text-white hover:bg-[#059669]"
                      >
                        <Check className="h-4 w-4" />
                        <span>Save Price</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS MANAGER */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                'All',
                'Awaiting Transfer Confirmation',
                'Pending',
                'Dispatched',
                'Delivered',
              ] as const
            ).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setOrderFilter(status)}
                className={`h-9 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                  orderFilter === status
                    ? 'bg-[#18181B] text-white'
                    : 'border border-zinc-200 bg-white text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center">
              <ShoppingBag className="mx-auto h-8 w-8 text-zinc-300" />
              <p className="mt-3 font-display text-base font-bold text-[#18181B]">
                No {orderFilter === 'All' ? '' : orderFilter.toLowerCase()} orders yet
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                New Bank Transfer and WhatsApp orders from customers appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        <span className="font-mono font-bold text-sm text-[#18181B]">
                          {order.order_code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{order.payment_method}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {new Date(order.created_at).toLocaleDateString('en-NG', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="mt-1 font-display text-base font-bold text-[#18181B]">
                        {order.customer_name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-600">
                        <a
                          href={`tel:${order.customer_phone.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#D97706] hover:underline tabular-nums"
                        >
                          <Phone className="h-3 w-3" />
                          <span>{order.customer_phone}</span>
                        </a>
                        <span aria-hidden="true">·</span>
                        <span>
                          {order.delivery_zone}: {order.delivery_address}
                        </span>
                      </div>
                      {order.delivery_note && (
                        <p className="mt-1 text-xs text-zinc-500 italic">
                          Delivery Note: {order.delivery_note}
                        </p>
                      )}
                    </div>

                    <div className="text-right tabular-nums">
                      <p className="font-display text-lg font-extrabold text-[#18181B]">
                        {formatNaira(order.total_amount)}
                      </p>
                      <p className="text-[11px] text-zinc-500">
                        Includes {formatNaira(order.delivery_fee)} delivery
                      </p>
                    </div>
                  </div>

                  {order.transfer_receipt_url && (
                    <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-[#F5F6F8] p-2.5">
                      <button
                        type="button"
                        onClick={() => setPreviewReceipt(order.transfer_receipt_url!)}
                        className="h-12 w-12 shrink-0 overflow-hidden rounded border border-zinc-300"
                      >
                        <img
                          src={order.transfer_receipt_url}
                          alt="Customer transfer screenshot"
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <div className="flex-1 text-xs">
                        <p className="font-semibold text-[#18181B]">
                          Customer Transfer Screenshot Attached
                        </p>
                        <button
                          type="button"
                          onClick={() => setPreviewReceipt(order.transfer_receipt_url!)}
                          className="font-semibold text-[#D97706] hover:underline"
                        >
                          View Full Receipt Image
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="rounded-lg bg-[#F5F6F8] px-3.5 py-2.5 text-xs text-zinc-700 space-y-1">
                    {order.items.map((item) => (
                      <div
                        key={item.product_id}
                        className="flex items-center justify-between gap-2 tabular-nums"
                      >
                        <span>
                          <strong>{item.quantity}x</strong> {item.name}
                          {item.is_wholesale ? ' (Bulk)' : ''}
                        </span>
                        <span className="font-semibold">{formatNaira(item.line_total)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-xs font-medium text-zinc-500">
                      Order Fulfillment Status
                    </span>
                    <div className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-[#F5F6F8] p-1">
                      {(
                        [
                          'Awaiting Transfer Confirmation',
                          'Pending',
                          'Dispatched',
                          'Delivered',
                        ] as OrderStatus[]
                      ).map((status) => {
                        const active = order.status === status;
                        return (
                          <button
                            key={status}
                            type="button"
                            onClick={() => onUpdateOrderStatus(order.id, status)}
                            className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                              active
                                ? status === 'Delivered'
                                  ? 'bg-emerald-600 text-white'
                                  : status === 'Dispatched'
                                    ? 'bg-[#F68B1E] text-[#18181B]'
                                    : status === 'Awaiting Transfer Confirmation'
                                      ? 'bg-amber-600 text-white'
                                      : 'bg-[#18181B] text-white'
                                : 'text-zinc-600 hover:text-[#18181B]'
                            }`}
                          >
                            {status === 'Awaiting Transfer Confirmation'
                              ? 'Awaiting Transfer'
                              : status}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Fullscreen Transfer Receipt Preview Modal */}
      {previewReceipt && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4"
          onClick={() => setPreviewReceipt(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-lg overflow-hidden rounded-2xl bg-white p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewReceipt(null)}
              aria-label="Close receipt preview"
              className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={previewReceipt}
              alt="Full transfer receipt"
              className="max-h-[82vh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
}
