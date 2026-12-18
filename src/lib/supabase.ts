import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  DEFAULT_STORE_SETTINGS,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from '../data/seedProducts';
import type {
  OrderStatus,
  Product,
  ProductReview,
  StoreOrder,
  StoreSettings,
} from '../types/store';

export const SUPABASE_URL =
  (import.meta.env.VITE_SUPABASE_URL || 'https://supabase.co')
    .trim()
    .replace(/\/+$/, '') || 'https://supabase.co';
export const SUPABASE_ANON_KEY =
  (
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    'sb_publishable_kELKxwXA-O7yyGmvnoAL7g_0MjaOXhT'
  ).trim() || 'sb_publishable_kELKxwXA-O7yyGmvnoAL7g_0MjaOXhT';

function hasProjectSubdomain(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'supabase.co' || parsed.hostname === 'www.supabase.co') {
      return false;
    }
    if (parsed.hostname.endsWith('.supabase.co')) {
      return parsed.hostname.split('.').length >= 3;
    }
    return Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export const isSupabaseProjectConfigured = hasProjectSubdomain(SUPABASE_URL);

export const supabase: SupabaseClient = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

const PRODUCTS_STORAGE_KEY = 'webmall_store_products_v1';
const ORDERS_STORAGE_KEY = 'webmall_store_orders_v1';
const SETTINGS_STORAGE_KEY = 'webmall_store_settings_v1';
const REVIEWS_STORAGE_KEY = 'webmall_product_reviews_v1';

function readLocalProducts(): Product[] {
  try {
    const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(SEED_PRODUCTS));
      return [...SEED_PRODUCTS];
    }
    const parsed = JSON.parse(raw) as Product[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(SEED_PRODUCTS));
      return [...SEED_PRODUCTS];
    }
    return parsed;
  } catch {
    return [...SEED_PRODUCTS];
  }
}

function writeLocalProducts(products: Product[]): void {
  try {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  } catch {
    // Ignore storage quota errors
  }
}

function readLocalOrders(): StoreOrder[] {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(SEED_ORDERS));
      return [...SEED_ORDERS];
    }
    const parsed = JSON.parse(raw) as StoreOrder[];
    return Array.isArray(parsed) ? parsed : [...SEED_ORDERS];
  } catch {
    return [...SEED_ORDERS];
  }
}

function writeLocalOrders(orders: StoreOrder[]): void {
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignore storage quota errors
  }
}

function readLocalSettings(): StoreSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(DEFAULT_STORE_SETTINGS)
      );
      return { ...DEFAULT_STORE_SETTINGS };
    }
    const parsed = JSON.parse(raw) as Partial<StoreSettings>;
    return {
      ...DEFAULT_STORE_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_STORE_SETTINGS };
  }
}

function writeLocalSettings(settings: StoreSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

function readLocalReviews(): ProductReview[] {
  try {
    const raw = localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(SEED_REVIEWS));
      return [...SEED_REVIEWS];
    }
    const parsed = JSON.parse(raw) as ProductReview[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...SEED_REVIEWS];
  } catch {
    return [...SEED_REVIEWS];
  }
}

function writeLocalReviews(reviews: ProductReview[]): void {
  try {
    localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
  } catch {
    // Ignore storage quota errors
  }
}

const canAttemptRemote = hasProjectSubdomain(SUPABASE_URL);

export const storeService = {
  async fetchProducts(): Promise<Product[]> {
    if (canAttemptRemote) {
      try {
        const { data, error } = await supabase
          .from('store_products')
          .select('*')
          .order('created_at', { ascending: true });

        if (!error && Array.isArray(data)) {
          if (data.length === 0) {
            const { data: seeded, error: seedError } = await supabase
              .from('store_products')
              .insert(SEED_PRODUCTS)
              .select('*');

            if (!seedError && Array.isArray(seeded) && seeded.length > 0) {
              writeLocalProducts(seeded as Product[]);
              return seeded as Product[];
            }
          } else {
            writeLocalProducts(data as Product[]);
            return data as Product[];
          }
        }
      } catch {
        // Fall through to local store
      }
    }
    return readLocalProducts();
  },

  async addProduct(
    input: Omit<Product, 'id' | 'created_at'>
  ): Promise<Product> {
    const newProduct: Product = {
      ...input,
      id: `wbm-prod-${Date.now().toString(36)}`,
      created_at: new Date().toISOString(),
    };

    if (canAttemptRemote) {
      try {
        const { data, error } = await supabase
          .from('store_products')
          .insert([newProduct])
          .select('*')
          .single();

        if (!error && data) {
          const current = readLocalProducts();
          writeLocalProducts([data as Product, ...current]);
          return data as Product;
        }
      } catch {
        // Fall back to local store
      }
    }

    const current = readLocalProducts();
    const updated = [newProduct, ...current];
    writeLocalProducts(updated);
    return newProduct;
  },

  async updateProduct(
    id: string,
    patch: Partial<
      Pick<
        Product,
        | 'stock'
        | 'retail_price'
        | 'old_price'
        | 'wholesale_price'
        | 'name'
        | 'brand'
        | 'specs'
      >
    >
  ): Promise<Product[]> {
    if (canAttemptRemote) {
      try {
        await supabase.from('store_products').update(patch).eq('id', id);
      } catch {
        // Fall back to local store
      }
    }

    const current = readLocalProducts();
    const updated = current.map((item) =>
      item.id === id ? { ...item, ...patch } : item
    );
    writeLocalProducts(updated);
    return updated;
  },

  async deleteProduct(id: string): Promise<Product[]> {
    if (canAttemptRemote) {
      try {
        await supabase.from('store_products').delete().eq('id', id);
      } catch {
        // Fall back to local store
      }
    }

    const current = readLocalProducts();
    const updated = current.filter((item) => item.id !== id);
    writeLocalProducts(updated);
    return updated;
  },

  async fetchOrders(): Promise<StoreOrder[]> {
    if (canAttemptRemote) {
      try {
        const { data, error } = await supabase
          .from('store_orders')
          .select('*')
          .order('created_at', { ascending: false });

        if (!error && Array.isArray(data)) {
          writeLocalOrders(data as StoreOrder[]);
          return data as StoreOrder[];
        }
      } catch {
        // Fall back to local store
      }
    }
    return readLocalOrders();
  },

  async createOrder(
    order: StoreOrder
  ): Promise<{ orders: StoreOrder[]; products: Product[] }> {
    if (canAttemptRemote) {
      try {
        await supabase.from('store_orders').insert([order]);
      } catch {
        // Fall back to local store
      }
    }

    const currentOrders = readLocalOrders();
    const nextOrders = [order, ...currentOrders];
    writeLocalOrders(nextOrders);

    const currentProducts = readLocalProducts();
    const qtyById = new Map<string, number>();
    for (const item of order.items) {
      qtyById.set(
        item.product_id,
        (qtyById.get(item.product_id) ?? 0) + item.quantity
      );
    }

    const nextProducts = currentProducts.map((product) => {
      const orderedQty = qtyById.get(product.id);
      if (!orderedQty) return product;
      const newStock = Math.max(0, product.stock - orderedQty);
      if (canAttemptRemote) {
        supabase
          .from('store_products')
          .update({ stock: newStock })
          .eq('id', product.id)
          .then(() => undefined);
      }
      return { ...product, stock: newStock };
    });

    writeLocalProducts(nextProducts);
    return { orders: nextOrders, products: nextProducts };
  },

  async updateOrderStatus(
    orderId: string,
    status: OrderStatus
  ): Promise<StoreOrder[]> {
    if (canAttemptRemote) {
      try {
        await supabase
          .from('store_orders')
          .update({ status })
          .eq('id', orderId);
      } catch {
        // Fall back to local store
      }
    }

    const current = readLocalOrders();
    const updated = current.map((ord) =>
      ord.id === orderId ? { ...ord, status } : ord
    );
    writeLocalOrders(updated);
    return updated;
  },

  async fetchSettings(): Promise<StoreSettings> {
    if (canAttemptRemote) {
      try {
        const { data, error } = await supabase
          .from('store_settings')
          .select('*')
          .eq('id', 'default')
          .maybeSingle();

        if (!error && data) {
          const merged = { ...DEFAULT_STORE_SETTINGS, ...(data as StoreSettings) };
          writeLocalSettings(merged);
          return merged;
        }
      } catch {
        // Fall back to local settings
      }
    }
    return readLocalSettings();
  },

  async saveSettings(
    settings: Omit<StoreSettings, 'id' | 'updated_at'>
  ): Promise<StoreSettings> {
    const next: StoreSettings = {
      id: 'default',
      ...settings,
      updated_at: new Date().toISOString(),
    };

    if (canAttemptRemote) {
      try {
        await supabase.from('store_settings').upsert([next]);
      } catch {
        // Fall back to local settings
      }
    }

    writeLocalSettings(next);
    return next;
  },

  async fetchReviews(): Promise<ProductReview[]> {
    if (canAttemptRemote) {
      try {
        const { data, error } = await supabase
          .from('store_reviews')
          .select('*')
          .order('created_at', { ascending: false });
        if (!error && Array.isArray(data) && data.length > 0) {
          writeLocalReviews(data as ProductReview[]);
          return data as ProductReview[];
        }
      } catch {
        // Fall back to local reviews
      }
    }
    return readLocalReviews();
  },

  async addReview(
    input: Omit<ProductReview, 'id' | 'created_at' | 'verified'>
  ): Promise<ProductReview[]> {
    const nextReview: ProductReview = {
      ...input,
      id: `rev-${Date.now().toString(36)}`,
      verified: true,
      created_at: new Date().toISOString(),
    };

    if (canAttemptRemote) {
      try {
        await supabase.from('store_reviews').insert([nextReview]);
      } catch {
        // Fall back to local reviews
      }
    }

    const current = readLocalReviews();
    const updated = [nextReview, ...current];
    writeLocalReviews(updated);
    return updated;
  },
};

export function formatNaira(amount: number): string {
  return `₦${Math.round(amount).toLocaleString('en-NG')}`;
}

export function getDiscountPercent(retail: number, oldPrice: number): number {
  if (!oldPrice || oldPrice <= retail) return 0;
  return Math.round(((oldPrice - retail) / oldPrice) * 100);
}

/**
 * Formats Nigerian WhatsApp numbers (e.g. 0803... or +234803...) into clean wa.me format (234803...).
 */
export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '2348034567890';
  if (digits.startsWith('0') && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  if (digits.startsWith('234')) {
    return digits;
  }
  return digits;
}

export async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const MAX_DIM = 760;
        let { width, height } = img;
        if (width > height && width > MAX_DIM) {
          height = Math.round((height * MAX_DIM) / width);
          width = MAX_DIM;
        } else if (height > MAX_DIM) {
          width = Math.round((width * MAX_DIM) / height);
          height = MAX_DIM;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = '#F5F6F8';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
