import type { Timestamp } from 'firebase/firestore';

export const PRODUCT_CATEGORIES = [
  'Sports & Cricket',
  'Gaming',
  'Electronics',
  'Mobiles',
  'Computers',
  'Fashion',
  'Home & Living',
  'Groceries',
  'Beauty',
  'Health',
  'Toys',
  'Books',
  'Tools',
  'Auto Accessories',
  'Accessories',
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const PAYMENT_METHODS = ['COD', 'Card', 'JazzCash', 'Easypaisa'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const ORDER_STATUSES = ['Pending', 'Packed', 'Shipped', 'Delivered'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const FIELD_LIMITS = {
  titleMin: 3,
  titleMax: 120,
  descriptionMin: 10,
  descriptionMax: 2000,
  displayNameMax: 80,
  storeNameMax: 80,
  addressMax: 240,
  cityMax: 60,
  phoneMax: 30,
  postalMax: 20,
  reviewMax: 800,
  maxImages: 3,
  maxImageChars: 180000,
  maxPrice: 10000000,
  maxStock: 100000,
  maxShippingFee: 10000,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export interface UserProfile {
  uid: string;
  displayName: string;
  storeName: string;
  storeRating: number;
  photoURL?: string;
  totalSales: number;
  joinedAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface UserPrivateInfo {
  uid: string;
  email?: string;
  phone?: string;
  fullName?: string;
  address?: string;
  city?: string;
  postalCode?: string;
  updatedAt?: Timestamp | Date | null;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  category: ProductCategory;
  price: number;
  originalPrice: number;
  stock: number;
  images: string[];
  sellerId: string;
  sellerName: string;
  storeName: string;
  sellerRating: number;
  rating: number;
  reviewCount: number;
  soldCount: number;
  freeShipping: boolean;
  shippingFee: number;
  estimatedDelivery: string;
  isFlashSale: boolean;
  isActive: boolean;
  isCurated?: boolean;
  discountPercent?: number;
  discountReason?: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface StorePromoState {
  percent: number;
  reason: string;
}

export type SaleScope = 'all' | 'category' | 'products';

export interface SaleSlot {
  id: string;
  slotNumber: number;
  active: boolean;
  percent: number;
  reason: string;
  scope: SaleScope;
  category?: ProductCategory;
  productIds?: string[];
  color: string;
}

export interface DiscountLogEntry {
  id: string;
  scope: 'all' | 'single' | 'category' | 'products';
  targetLabel: string;
  percent: number;
  reason: string;
  appliedBy: string;
  appliedAt: string;
  affectedCount: number;
}

export interface Review {
  id: string;
  productId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp | Date | null;
}

export interface CartItem {
  productId: string;
  quantity: number;
  title: string;
  price: number;
  originalPrice: number;
  image: string;
  sellerId: string;
  storeName: string;
  freeShipping: boolean;
  shippingFee: number;
  isCurated?: boolean;
  updatedAt?: Timestamp | Date | null;
}

export interface OrderItem {
  productId: string;
  title: string;
  price: number;
  quantity: number;
  image: string;
  sellerId: string;
  storeName: string;
  isCurated?: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  sellerIds: string[];
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'Pending' | 'Paid';
  status: OrderStatus;
  shippingAddress: string;
  shippingCity: string;
  shippingPhone: string;
  shippingPostal: string;
  whatsappConfirmed?: boolean;
  whatsappNumber?: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export type AppTab = 'home' | 'categories' | 'sell' | 'cart' | 'account';
