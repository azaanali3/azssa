# Security Specification — Bazaarly Marketplace

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be created or modified by the authenticated verified user matching `userId`; PII (`email`, `phone`, `address`, `postalCode`) is strictly isolated in `/users/{userId}/private/{docId}`.
2. A `Product` document at `/products/{productId}` must carry a valid `sellerId == request.auth.uid`, valid category enum, positive `price <= originalPrice`, `stock >= 0`, `images.size() >= 1 && images.size() <= 3`, and server timestamp `request.time`.
3. Only the seller (`existing().sellerId == request.auth.uid`) may edit listing details or delete a product; verified buyers may only atomically decrement `stock` and increment `soldCount` by the exact purchased delta.
4. A `Review` document at `/products/{productId}/reviews/{reviewId}` requires an existing parent product, matching `productId`, `authorId == request.auth.uid`, and `rating` between `1` and `5`.
5. A `CartItem` under `/users/{userId}/cart/{productId}` is strictly private to `userId == request.auth.uid`.
6. An `Order` document at `/orders/{orderId}` can only be created by `buyerId == request.auth.uid` with initial `status == 'Pending'`, bounded `items` (1..20) and `sellerIds` (1..20), and read only by `buyerId` or UIDs listed in `sellerIds`.
7. Once an `Order` reaches terminal state `status == 'Delivered'`, no further updates are permitted. Status transitions only move forward (`Pending -> Packed -> Shipped -> Delivered`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Product Create**: `{ sellerId: "victim_uid", title: "Fake Item", ... }` -> Rejected (`sellerId != request.auth.uid`).
2. **Shadow Field Injection on Product Create**: `{ ...validProduct, isVerified: true }` -> Rejected (`hasOnly` check).
3. **Negative Price / Discount Inversion**: `{ ...validProduct, price: -100, originalPrice: 500 }` -> Rejected (`price > 0 && originalPrice >= price`).
4. **Unbounded Image Array / Blobs**: `{ ...validProduct, images: ["a", "b", "c", "d"] }` -> Rejected (`images.size() <= 3`).
5. **Poisoned Document ID**: `doc(db, 'products', 'bad$id!'.repeat(200))` -> Rejected (`isValidId`).
6. **Unauthorized Cross-Seller Edit**: Seller B updates Seller A's product `title` or `price` -> Rejected (`existing().sellerId == request.auth.uid`).
7. **Buyer Stock Sabotage**: Buyer updates product `stock` to `9999` or negative -> Rejected (`stock >= 0 && stock < existing().stock`).
8. **PII Snooping**: User B reads `/users/userA/private/contact` -> Rejected (`isOwner(userId)`).
9. **Blanket Order List Scraping**: User B queries `/orders` without buyer/seller scope -> Rejected (`allow list` requires `buyerId == uid || uid in sellerIds`).
10. **Order Status Shortcutting**: Creating an order directly with `status: "Delivered"` -> Rejected (`incoming().status == 'Pending'`).
11. **Terminal State Mutation**: Updating an order whose `existing().status == 'Delivered'` back to `'Pending'` -> Rejected (terminal state lock).
12. **Client-Spoofed Timestamp / Unverified Email**: Creating with `createdAt: Timestamp(2020)` or `email_verified: false` -> Rejected (`== request.time` and `email_verified == true`).

## 3. Verification Note
The rules in `firestore.rules` enforce every invariant above. Run `DRAFT_firestore.rules` through `@firebase/eslint-plugin-security-rules` before finalizing and deploying via `DeployRules`.
