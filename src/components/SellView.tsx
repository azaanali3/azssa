import { useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Link2,
  LogOut,
  Package,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  applyImageFallback,
  calcDiscountPercent,
  compressImageFile,
  formatPKR,
  STUDIO_PRESET_OPTIONS,
} from '../data/catalog';
import { isOwnerEmail } from '../config/owner';
import {
  FIELD_LIMITS,
  PRODUCT_CATEGORIES,
  type Order,
  type OrderStatus,
  type Product,
  type ProductCategory,
} from '../types/marketplace';
import { EmailGate } from './EmailGate';

interface SellViewProps {
  verifiedEmail: string | null;
  onEmailVerified: (email: string) => void;
  onSignOutSeller: () => void;
  onBackToShop: () => void;
  sellerProducts: Product[];
  sellerOrders: Order[];
  onCreateProduct: (input: {
    title: string;
    description: string;
    category: ProductCategory;
    price: number;
    originalPrice: number;
    stock: number;
    images: string[];
    storeName: string;
    freeShipping: boolean;
    shippingFee: number;
    estimatedDelivery: string;
  }) => void;
  onUpdateProduct: (
    productId: string,
    updates: Partial<Product>
  ) => void;
  onDeleteProduct: (productId: string) => void;
  onAdvanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onNotify: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

const NEXT_STATUS: Record<OrderStatus, OrderStatus | null> = {
  Pending: 'Packed',
  Packed: 'Shipped',
  Shipped: 'Delivered',
  Delivered: null,
};

export function SellView({
  verifiedEmail,
  onEmailVerified,
  onSignOutSeller,
  onBackToShop,
  sellerProducts,
  sellerOrders,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAdvanceOrderStatus,
  onNotify,
}: SellViewProps) {
  const [mode, setMode] = useState<'create' | 'dashboard'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Electronics');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [description, setDescription] = useState('');
  const [storeName, setStoreName] = useState('');
  const [freeShipping, setFreeShipping] = useState(true);
  const [shippingFee, setShippingFee] = useState('250');
  const [estimatedDelivery, setEstimatedDelivery] = useState('2–4 working days');
  const [images, setImages] = useState<string[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);

  // STRICT EMAIL GATE: Never render Sell form or Seller Dashboard without verified email
  if (!verifiedEmail) {
    return <EmailGate onVerified={onEmailVerified} onBackToShop={onBackToShop} />;
  }

  const isOwner = isOwnerEmail(verifiedEmail);

  const numericPrice = Number(price) || 0;
  const numericOriginal = Number(originalPrice) || numericPrice;
  const discountPreview = calcDiscountPercent(numericPrice, numericOriginal);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setCategory('Electronics');
    setPrice('');
    setOriginalPrice('');
    setStock('10');
    setDescription('');
    setFreeShipping(true);
    setShippingFee('250');
    setEstimatedDelivery('2–4 working days');
    setImages([]);
    setUrlInput('');
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setTitle(product.title);
    setCategory(product.category);
    setPrice(String(product.price));
    setOriginalPrice(String(product.originalPrice));
    setStock(String(product.stock));
    setDescription(product.description);
    setStoreName(product.storeName);
    setFreeShipping(product.freeShipping);
    setShippingFee(String(product.shippingFee));
    setEstimatedDelivery(product.estimatedDelivery);
    setImages(product.images);
    setMode('create');
    document.getElementById('sell-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const remaining = FIELD_LIMITS.maxImages - images.length;
    if (remaining <= 0) {
      onNotify(`Up to ${FIELD_LIMITS.maxImages} photos allowed per listing.`, 'info');
      return;
    }

    setUploading(true);
    try {
      const processed: string[] = [];
      for (const file of files.slice(0, remaining)) {
        const compressed = await compressImageFile(file, 520, 0.72);
        processed.push(compressed);
      }
      setImages((prev) => [...prev, ...processed].slice(0, FIELD_LIMITS.maxImages));
      onNotify(`${processed.length} photo${processed.length === 1 ? '' : 's'} added.`, 'success');
    } catch {
      onNotify('Could not read the selected image file.', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  function handleAddUrl() {
    const clean = urlInput.trim();
    if (!clean) return;
    if (!clean.startsWith('https://') && !clean.startsWith('/src/assets/')) {
      onNotify('Use a valid https:// URL or upload a photo from your device.', 'error');
      return;
    }
    if (images.length >= FIELD_LIMITS.maxImages) {
      onNotify(`Maximum ${FIELD_LIMITS.maxImages} photos per listing.`, 'info');
      return;
    }
    setImages((prev) => [...prev, clean]);
    setUrlInput('');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < FIELD_LIMITS.titleMin) {
      onNotify('Enter a product title of at least 3 characters.', 'error');
      return;
    }
    if (description.trim().length < FIELD_LIMITS.descriptionMin) {
      onNotify('Add a description of at least 10 characters.', 'error');
      return;
    }
    if (numericPrice <= 0) {
      onNotify('Enter a valid selling price in PKR.', 'error');
      return;
    }
    if (images.length === 0) {
      onNotify('Upload at least 1 photo or pick a sample product photo.', 'error');
      return;
    }

    if (!verifiedEmail) return;
    const defaultStore = storeName.trim() || `${verifiedEmail.split('@')[0]}'s Store`;
    const resolvedOriginal = Math.max(numericPrice, numericOriginal);

    if (editingId) {
      onUpdateProduct(editingId, {
        title: title.trim(),
        description: description.trim(),
        category,
        price: numericPrice,
        originalPrice: resolvedOriginal,
        stock: Math.max(0, Math.round(Number(stock) || 0)),
        images,
        storeName: defaultStore,
        freeShipping,
        shippingFee: freeShipping ? 0 : Math.max(0, Number(shippingFee) || 0),
        estimatedDelivery: estimatedDelivery.trim() || '2–4 working days',
      });
      resetForm();
      setMode('dashboard');
      onNotify('Listing updated in marketplace.', 'success');
    } else {
      onCreateProduct({
        title: title.trim(),
        description: description.trim(),
        category,
        price: numericPrice,
        originalPrice: resolvedOriginal,
        stock: Math.max(0, Math.round(Number(stock) || 0)),
        images,
        storeName: defaultStore,
        freeShipping,
        shippingFee: freeShipping ? 0 : Math.max(0, Number(shippingFee) || 0),
        estimatedDelivery: estimatedDelivery.trim() || '2–4 working days',
      });
      resetForm();
      onBackToShop();
    }
  }

  const totalRevenue = sellerOrders.reduce((sum, o) => sum + o.total, 0);
  const totalStock = sellerProducts.reduce((sum, p) => sum + p.stock, 0);

  return (
    <div className="space-y-6">
      {/* Verified Email Bar + Segmented Controls */}
      <div className="bg-white rounded-xl border border-gray-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-700 min-w-0 flex-wrap">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="truncate">
            Verified: <strong className="text-gray-900">{verifiedEmail}</strong>
          </span>
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase leading-none ${
              isOwner ? 'bg-[#DC2626] text-white' : 'bg-[#111827] text-white'
            }`}
          >
            {isOwner && <Crown className="w-2.5 h-2.5" />}
            {isOwner ? 'OWNER' : 'PEOPLE PERSON'}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex p-0.5 bg-gray-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('create')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'create'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {editingId ? 'Edit Listing' : 'New Listing'}
            </button>
            <button
              type="button"
              onClick={() => setMode('dashboard')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'dashboard'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Dashboard ({sellerProducts.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setMode('create');
              onSignOutSeller();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:text-gray-900 hover:bg-gray-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Lock Seller
          </button>
        </div>
      </div>

      {mode === 'create' ? (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-5">
            {/* Multi-photo Upload */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-gray-900">
                  Product Photos ({images.length}/{FIELD_LIMITS.maxImages})
                </label>
                <span className="text-xs text-gray-500">Live preview included</span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {images.map((img, i) => (
                  <div
                    key={`upload-${i}`}
                    className="relative aspect-[4/3] rounded-xl overflow-hidden border border-gray-200 bg-[#FAFAFA]"
                  >
                    <img
                      src={img}
                      alt={`Preview ${i + 1}`}
                      referrerPolicy="no-referrer"
                      onError={applyImageFallback}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-black/70 text-white flex items-center justify-center hover:bg-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {i === 0 && (
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-white/90 text-[10px] font-semibold text-gray-900">
                        Cover
                      </span>
                    )}
                  </div>
                ))}

                {images.length < FIELD_LIMITS.maxImages && (
                  <label className="aspect-[4/3] rounded-xl border-2 border-dashed border-gray-300 hover:border-[#DC2626] hover:bg-red-50/40 transition-colors flex flex-col items-center justify-center gap-1.5 text-gray-600 cursor-pointer">
                    {uploading ? (
                      <span className="text-xs font-medium">Processing...</span>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-[#DC2626]" />
                        <span className="text-xs font-semibold">Upload Photo</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFileSelect}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="flex-1 relative">
                  <Link2 className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="Or paste an https:// image URL"
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-gray-200 text-xs focus:border-[#DC2626] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddUrl}
                  className="h-9 px-3 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer shrink-0"
                >
                  Add URL
                </button>
              </div>

              <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap">
                <span className="text-xs text-gray-500 inline-flex items-center gap-1">
                  <ImagePlus className="w-3.5 h-3.5" />
                  Quick studio photo:
                </span>
                {STUDIO_PRESET_OPTIONS.slice(0, 6).map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      if (images.length >= FIELD_LIMITS.maxImages) return;
                      if (!images.includes(preset.url)) {
                        setImages((prev) => [...prev, preset.url]);
                      }
                    }}
                    className="text-xs text-[#DC2626] hover:underline font-medium cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-gray-100">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-sm font-semibold text-gray-900" htmlFor="prod-title">
                  Product Title
                </label>
                <input
                  id="prod-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={FIELD_LIMITS.titleMax}
                  placeholder="e.g., Wireless Noise-Cancelling Headphones"
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-gray-900" htmlFor="prod-category">
                  Category
                </label>
                <select
                  id="prod-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white focus:border-[#DC2626] focus:outline-none"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-gray-900" htmlFor="prod-price">
                  Price (PKR)
                </label>
                <input
                  id="prod-price"
                  type="number"
                  required
                  min={1}
                  max={FIELD_LIMITS.maxPrice}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="2499"
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm tabular-nums focus:border-[#DC2626] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-gray-900" htmlFor="prod-orig">
                  Original Price (PKR)
                </label>
                <input
                  id="prod-orig"
                  type="number"
                  min={1}
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  placeholder="3999"
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm tabular-nums focus:border-[#DC2626] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-gray-900" htmlFor="prod-stock">
                  Stock Quantity
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  required
                  min={0}
                  max={FIELD_LIMITS.maxStock}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm tabular-nums focus:border-[#DC2626] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-gray-900" htmlFor="prod-desc">
                Description
              </label>
              <textarea
                id="prod-desc"
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={FIELD_LIMITS.descriptionMax}
                placeholder="Key specifications, dimensions, warranty, and box contents..."
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none resize-y"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-gray-900" htmlFor="prod-store">
                  Store Name
                </label>
                <input
                  id="prod-store"
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  maxLength={FIELD_LIMITS.storeNameMax}
                  placeholder={`${verifiedEmail.split('@')[0]}'s Store`}
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-gray-900" htmlFor="prod-eta">
                  Estimated Delivery
                </label>
                <input
                  id="prod-eta"
                  type="text"
                  value={estimatedDelivery}
                  onChange={(e) => setEstimatedDelivery(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-gray-300 text-sm focus:border-[#DC2626] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <label className="inline-flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={freeShipping}
                  onChange={(e) => setFreeShipping(e.target.checked)}
                  className="w-4 h-4 accent-[#DC2626]"
                />
                <span>Free Shipping</span>
              </label>

              {!freeShipping && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-600">Fee (PKR):</span>
                  <input
                    type="number"
                    min={0}
                    max={FIELD_LIMITS.maxShippingFee}
                    value={shippingFee}
                    onChange={(e) => setShippingFee(e.target.value)}
                    className="w-24 h-8 px-2 rounded border border-gray-300 text-xs tabular-nums"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="px-7 h-11 rounded-xl bg-[#DC2626] text-white text-sm font-semibold hover:bg-[#B91C1C] transition-colors cursor-pointer"
              >
                {editingId ? 'Save Changes' : 'Publish to Grid'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 h-11 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-3 lg:sticky lg:top-24">
            <h2 className="text-sm font-semibold text-gray-700">Grid Tile Preview</h2>
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden max-w-[260px]">
              <div className="relative aspect-[4/3] bg-[#FAFAFA] flex items-center justify-center overflow-hidden">
                {images[0] ? (
                  <img
                    src={images[0]}
                    alt="Tile preview"
                    referrerPolicy="no-referrer"
                    onError={applyImageFallback}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center text-gray-400">
                    <Package className="w-7 h-7 mx-auto mb-1" />
                    <span className="text-[11px]">No photo yet</span>
                  </div>
                )}
                {discountPreview > 0 && (
                  <span
                    className={`absolute top-2 left-2 px-1.5 py-0.5 rounded text-white text-[10px] font-bold tabular-nums ${
                      discountPreview >= 50 ? 'bg-[#DC2626]' : 'bg-[#DC2626]'
                    }`}
                  >
                    {`${discountPreview}% OFF`}
                  </span>
                )}
              </div>
              <div className="p-3 space-y-1">
                <p className="text-[13px] font-semibold text-gray-900 line-clamp-2 min-h-[2.25rem]">
                  {title.trim() || 'Product Title'}
                </p>
                <p className="font-display text-[15px] font-bold text-[#DC2626] tabular-nums">
                  {formatPKR(numericPrice || 0)}
                </p>
                {numericOriginal > numericPrice && (
                  <p className="text-[11px] text-gray-400 line-through tabular-nums">
                    {formatPKR(numericOriginal)}
                  </p>
                )}
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Active Listings</p>
              <p className="font-display text-2xl font-bold text-gray-900 mt-1 tabular-nums">
                {sellerProducts.filter((p) => p.isActive).length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Total Stock</p>
              <p className="font-display text-2xl font-bold text-gray-900 mt-1 tabular-nums">
                {totalStock.toLocaleString()}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Orders</p>
              <p className="font-display text-2xl font-bold text-gray-900 mt-1 tabular-nums">
                {sellerOrders.length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Order Volume</p>
              <p className="font-display text-2xl font-bold text-[#DC2626] mt-1 tabular-nums">
                {formatPKR(totalRevenue)}
              </p>
            </div>
          </div>

          <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-gray-900">Your Listings</h2>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setMode('create');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#DC2626] text-white text-xs font-semibold hover:bg-[#B91C1C] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Product
              </button>
            </div>

            {sellerProducts.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-gray-600 mb-3">
                  You have not published any items under {verifiedEmail} yet.
                </p>
                <button
                  type="button"
                  onClick={() => setMode('create')}
                  className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
                >
                  Create Listing
                </button>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {sellerProducts.map((prod) => (
                  <div
                    key={prod.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center gap-4"
                  >
                    <img
                      src={prod.images[0]}
                      alt={prod.title}
                      referrerPolicy="no-referrer"
                      onError={applyImageFallback}
                      className="w-20 h-16 rounded-lg object-cover bg-[#FAFAFA] border border-gray-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900 truncate">{prod.title}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500 mt-1 tabular-nums">
                        <span className="font-semibold text-[#DC2626]">{formatPKR(prod.price)}</span>
                        <span>{prod.category}</span>
                        <span>{prod.stock} in stock</span>
                        <span className={prod.isActive ? 'text-emerald-700 font-medium' : 'text-gray-500'}>
                          {prod.isActive ? 'Live' : 'Paused'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateProduct(prod.id, { isActive: !prod.isActive });
                          onNotify(prod.isActive ? 'Listing paused.' : 'Listing is live.', 'info');
                        }}
                        className="h-9 px-3 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {prod.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {prod.isActive ? 'Pause' : 'Live'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(prod)}
                        className="h-9 px-3 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProduct(prod.id)}
                        aria-label={`Delete ${prod.title}`}
                        className="h-9 w-9 rounded-lg border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-200">
              <h2 className="font-display text-lg font-semibold text-gray-900">
                Seller Orders ({sellerOrders.length})
              </h2>
            </div>
            {sellerOrders.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">
                Orders containing your products will appear here.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {sellerOrders.map((order) => {
                  const next = NEXT_STATUS[order.status];
                  return (
                    <div key={order.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-semibold text-gray-900 tabular-nums">{order.orderNumber}</span>
                          <span aria-hidden="true" className="text-gray-300">·</span>
                          <span className="font-medium text-[#DC2626]">{order.status}</span>
                          <span aria-hidden="true" className="text-gray-300">·</span>
                          <span className="text-gray-600">{order.paymentMethod}</span>
                        </div>
                        <p className="text-xs text-gray-600">
                          {order.buyerName}, {order.shippingCity} ({order.shippingPhone}) ·{' '}
                          <strong className="tabular-nums">{formatPKR(order.total)}</strong>
                        </p>
                      </div>
                      {next ? (
                        <button
                          type="button"
                          onClick={() => onAdvanceOrderStatus(order.id, next)}
                          className="px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold hover:bg-gray-800 cursor-pointer shrink-0"
                        >
                          Mark as {next}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                          Delivered
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
