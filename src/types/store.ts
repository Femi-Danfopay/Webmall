export type ProductCategory =
  | 'Freezers & Fridges'
  | 'Air Conditioners'
  | 'Standing & Rechargeable Fans'
  | 'Smart TVs & Sound'
  | 'Generators & Inverters';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Freezers & Fridges',
  'Air Conditioners',
  'Standing & Rechargeable Fans',
  'Smart TVs & Sound',
  'Generators & Inverters',
];

export type FilterCategory = 'All' | ProductCategory;

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: ProductCategory;
  retail_price: number;
  old_price: number;
  wholesale_price: number;
  stock: number;
  specs: string;
  image_url: string;
  svg_variant?: 'rechargeable_fan' | 'single_fridge' | 'stabilizer';
  created_at?: string;
}

export interface ProductReview {
  id: string;
  product_id: string;
  reviewer_name: string;
  location: string;
  rating: number;
  title: string;
  comment: string;
  verified: boolean;
  created_at: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type LagosZoneId = 'pickup' | 'mainland' | 'island';

export interface DeliveryZone {
  id: LagosZoneId;
  label: string;
  subtitle: string;
  fee: number;
}

export const LAGOS_DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: 'pickup',
    label: 'Shop Pickup',
    subtitle: 'Free · Alaba / Ikeja Hub',
    fee: 0,
  },
  {
    id: 'mainland',
    label: 'Lagos Mainland',
    subtitle: 'Obanikoro, Yaba, Ikeja, Surulere',
    fee: 5000,
  },
  {
    id: 'island',
    label: 'Lagos Island',
    subtitle: 'Lekki, VI, Ikoyi, Ajah',
    fee: 8000,
  },
];

export type OrderStatus =
  | 'Awaiting Transfer Confirmation'
  | 'Pending'
  | 'Dispatched'
  | 'Delivered';

export type PaymentMethod = 'Bank Transfer' | 'WhatsApp';

export interface OrderItemSnapshot {
  product_id: string;
  name: string;
  brand: string;
  quantity: number;
  unit_price: number;
  is_wholesale: boolean;
  line_total: number;
}

export interface StoreOrder {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  delivery_zone: string;
  delivery_address: string;
  delivery_note?: string;
  delivery_fee: number;
  subtotal: number;
  total_amount: number;
  payment_method: PaymentMethod;
  transfer_receipt_url?: string;
  status: OrderStatus;
  items: OrderItemSnapshot[];
  created_at: string;
}

export interface StoreSettings {
  id: string;
  bank_name: string;
  account_number: string;
  account_name: string;
  whatsapp_number: string;
  updated_at?: string;
}
