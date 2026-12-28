import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  FIELD_LIMITS,
  type CartItem,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type ProductCategory,
  type UserPrivateInfo,
  type UserProfile,
} from '../types/marketplace';

const app = initializeApp(firebaseConfig);
export const db: Firestore = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function createSafeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${rand}`;
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(result.user);
  return result.user;
}

export async function logOut(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const cleanName = (user.displayName || 'Marketplace Member').slice(0, FIELD_LIMITS.displayNameMax);
    const defaultStore = `${cleanName.split(' ')[0]}'s Store`.slice(0, FIELD_LIMITS.storeNameMax);
    const profilePayload = {
      uid: user.uid,
      displayName: cleanName,
      storeName: defaultStore,
      storeRating: 5,
      photoURL: (user.photoURL || '').slice(0, 500),
      totalSales: 0,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profilePayload);
    return {
      ...profilePayload,
      joinedAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserStoreProfile(
  uid: string,
  displayName: string,
  storeName: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: displayName.trim().slice(0, FIELD_LIMITS.displayNameMax),
      storeName: storeName.trim().slice(0, FIELD_LIMITS.storeNameMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserPrivateInfo(uid: string): Promise<UserPrivateInfo | null> {
  const path = `users/${uid}/private/contact`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'contact'));
    return snap.exists() ? (snap.data() as UserPrivateInfo) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserPrivateInfo(
  uid: string,
  info: Omit<UserPrivateInfo, 'uid' | 'updatedAt'>
): Promise<void> {
  const path = `users/${uid}/private/contact`;
  const ref = doc(db, 'users', uid, 'private', 'contact');
  try {
    await setDoc(ref, {
      uid,
      email: (info.email || '').trim().slice(0, 120),
      phone: (info.phone || '').trim().slice(0, FIELD_LIMITS.phoneMax),
      fullName: (info.fullName || '').trim().slice(0, FIELD_LIMITS.displayNameMax),
      address: (info.address || '').trim().slice(0, FIELD_LIMITS.addressMax),
      city: (info.city || '').trim().slice(0, FIELD_LIMITS.cityMax),
      postalCode: (info.postalCode || '').trim().slice(0, FIELD_LIMITS.postalMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface ProductInput {
  title: string;
  description: string;
  category: ProductCategory;
  price: number;
  originalPrice: number;
  stock: number;
  images: string[];
  freeShipping: boolean;
  shippingFee: number;
  estimatedDelivery: string;
  isFlashSale: boolean;
  isActive: boolean;
  storeName: string;
}

export async function createProductListing(
  user: User,
  profile: UserProfile | null,
  input: ProductInput
): Promise<string> {
  const productId = createSafeId('prod');
  const path = `products/${productId}`;
  const price = Math.max(1, Math.min(FIELD_LIMITS.maxPrice, Number(input.price)));
  const originalPrice = Math.max(
    price,
    Math.min(20000000, Number(input.originalPrice) || price)
  );
  const stock = Math.max(0, Math.min(FIELD_LIMITS.maxStock, Math.round(Number(input.stock) || 0)));
  const images = input.images.slice(0, FIELD_LIMITS.maxImages).map((img) => img.slice(0, FIELD_LIMITS.maxImageChars));

  try {
    await setDoc(doc(db, 'products', productId), {
      title: input.title.trim().slice(0, FIELD_LIMITS.titleMax),
      description: input.description.trim().slice(0, FIELD_LIMITS.descriptionMax),
      category: input.category,
      price,
      originalPrice,
      stock,
      images,
      sellerId: user.uid,
      sellerName: (profile?.displayName || user.displayName || 'Verified Seller').slice(0, FIELD_LIMITS.displayNameMax),
      storeName: (input.storeName.trim() || profile?.storeName || 'Bazaarly Store').slice(0, FIELD_LIMITS.storeNameMax),
      sellerRating: Math.min(5, Math.max(1, profile?.storeRating || 5)),
      rating: 0,
      reviewCount: 0,
      soldCount: 0,
      freeShipping: Boolean(input.freeShipping),
      shippingFee: input.freeShipping ? 0 : Math.max(0, Math.min(FIELD_LIMITS.maxShippingFee, Number(input.shippingFee) || 0)),
      estimatedDelivery: (input.estimatedDelivery.trim() || '3–5 working days').slice(0, 60),
      isFlashSale: Boolean(input.isFlashSale),
      isActive: Boolean(input.isActive),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return productId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProductListing(
  productId: string,
  input: Partial<ProductInput>
): Promise<void> {
  const path = `products/${productId}`;
  const updateData: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (input.title !== undefined) updateData.title = input.title.trim().slice(0, FIELD_LIMITS.titleMax);
  if (input.description !== undefined) updateData.description = input.description.trim().slice(0, FIELD_LIMITS.descriptionMax);
  if (input.category !== undefined) updateData.category = input.category;
  if (input.price !== undefined) updateData.price = Math.max(1, Math.min(FIELD_LIMITS.maxPrice, Number(input.price)));
  if (input.originalPrice !== undefined) {
    const basePrice = Number(updateData.price ?? input.price ?? 1);
    updateData.originalPrice = Math.max(basePrice, Math.min(20000000, Number(input.originalPrice)));
  }
  if (input.stock !== undefined) updateData.stock = Math.max(0, Math.min(FIELD_LIMITS.maxStock, Math.round(Number(input.stock))));
  if (input.images !== undefined) {
    updateData.images = input.images.slice(0, FIELD_LIMITS.maxImages).map((img) => img.slice(0, FIELD_LIMITS.maxImageChars));
  }
  if (input.freeShipping !== undefined) {
    updateData.freeShipping = Boolean(input.freeShipping);
    if (input.freeShipping) updateData.shippingFee = 0;
  }
  if (input.shippingFee !== undefined && !input.freeShipping) {
    updateData.shippingFee = Math.max(0, Math.min(FIELD_LIMITS.maxShippingFee, Number(input.shippingFee)));
  }
  if (input.estimatedDelivery !== undefined) updateData.estimatedDelivery = input.estimatedDelivery.trim().slice(0, 60);
  if (input.isFlashSale !== undefined) updateData.isFlashSale = Boolean(input.isFlashSale);
  if (input.isActive !== undefined) updateData.isActive = Boolean(input.isActive);
  if (input.storeName !== undefined) updateData.storeName = input.storeName.trim().slice(0, FIELD_LIMITS.storeNameMax);

  try {
    await updateDoc(doc(db, 'products', productId), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductListing(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addProductReview(
  product: Product,
  user: User,
  rating: number,
  comment: string
): Promise<void> {
  const reviewId = createSafeId('rev');
  const reviewPath = `products/${product.id}/reviews/${reviewId}`;
  const productPath = `products/${product.id}`;
  const clampedRating = Math.min(5, Math.max(1, Math.round(rating)));
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'products', product.id, 'reviews', reviewId), {
      productId: product.id,
      authorId: user.uid,
      authorName: (user.displayName || 'Verified Buyer').slice(0, FIELD_LIMITS.displayNameMax),
      rating: clampedRating,
      comment: comment.trim().slice(0, FIELD_LIMITS.reviewMax),
      createdAt: serverTimestamp(),
    });
    const newCount = (product.reviewCount || 0) + 1;
    const totalScore = (product.rating || 0) * (product.reviewCount || 0) + clampedRating;
    const newAvg = Math.round((totalScore / newCount) * 10) / 10;
    batch.update(doc(db, 'products', product.id), {
      rating: Math.min(5, Math.max(1, newAvg)),
      reviewCount: newCount,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${reviewPath} | ${productPath}`);
  }
}

export async function upsertCloudCartItem(uid: string, item: CartItem): Promise<void> {
  const path = `users/${uid}/cart/${item.productId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'cart', item.productId), {
      productId: item.productId,
      quantity: Math.max(1, Math.min(99, Math.round(item.quantity))),
      title: item.title.slice(0, FIELD_LIMITS.titleMax),
      price: item.price,
      originalPrice: Math.max(item.price, item.originalPrice),
      image: item.image.slice(0, FIELD_LIMITS.maxImageChars),
      sellerId: item.sellerId,
      storeName: item.storeName.slice(0, FIELD_LIMITS.storeNameMax),
      freeShipping: Boolean(item.freeShipping),
      shippingFee: Math.max(0, item.shippingFee || 0),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeCloudCartItem(uid: string, productId: string): Promise<void> {
  const path = `users/${uid}/cart/${productId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'cart', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface CheckoutPayload {
  items: CartItem[];
  liveProducts: Product[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  shippingAddress: string;
  shippingCity: string;
  shippingPhone: string;
  shippingPostal: string;
  buyerName: string;
}

export async function placeMarketplaceOrder(
  user: User,
  payload: CheckoutPayload
): Promise<Order> {
  const orderId = createSafeId('ord');
  const orderNumber = `BZ-${Date.now().toString().slice(-6)}`;
  const path = `orders/${orderId}`;
  const sellerIds = Array.from(new Set(payload.items.map((item) => item.sellerId))).slice(0, 20);
  const compactItems = payload.items.slice(0, 20).map((item) => ({
    productId: item.productId,
    title: item.title.slice(0, 120),
    price: item.price,
    quantity: item.quantity,
    image: item.image.slice(0, 50000),
    sellerId: item.sellerId,
    storeName: item.storeName.slice(0, 80),
    isCurated: Boolean(item.isCurated),
  }));

  const paymentStatus: 'Pending' | 'Paid' = payload.paymentMethod === 'COD' ? 'Pending' : 'Paid';

  try {
    const batch = writeBatch(db);
    const orderDoc = {
      orderNumber,
      buyerId: user.uid,
      buyerName: (payload.buyerName.trim() || user.displayName || 'Customer').slice(0, FIELD_LIMITS.displayNameMax),
      sellerIds,
      items: compactItems,
      subtotal: payload.subtotal,
      deliveryFee: payload.deliveryFee,
      total: payload.total,
      paymentMethod: payload.paymentMethod,
      paymentStatus,
      status: 'Pending' as OrderStatus,
      shippingAddress: payload.shippingAddress.trim().slice(0, 300),
      shippingCity: payload.shippingCity.trim().slice(0, 60),
      shippingPhone: payload.shippingPhone.trim().slice(0, 30),
      shippingPostal: payload.shippingPostal.trim().slice(0, 20),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    batch.set(doc(db, 'orders', orderId), orderDoc);

    // Atomically decrement live Firestore product stock where applicable
    for (const item of payload.items) {
      const liveProd = payload.liveProducts.find((p) => p.id === item.productId && !p.isCurated);
      if (liveProd && liveProd.stock >= item.quantity) {
        const nextStock = Math.max(0, liveProd.stock - item.quantity);
        const purchased = liveProd.stock - nextStock;
        if (purchased > 0) {
          batch.update(doc(db, 'products', liveProd.id), {
            stock: nextStock,
            soldCount: (liveProd.soldCount || 0) + purchased,
            updatedAt: serverTimestamp(),
          });
        }
      }
      // Clear cart item if present
      batch.delete(doc(db, 'users', user.uid, 'cart', item.productId));
    }

    await batch.commit();

    return {
      id: orderId,
      ...orderDoc,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function advanceOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
  currentPaymentStatus: 'Pending' | 'Paid'
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: nextStatus,
      paymentStatus: nextStatus === 'Delivered' ? 'Paid' : currentPaymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export { collection, doc, db as firestoreDb };
