# Lola Studio

## Cart and inventory

The Next.js cart API stores signed-in customers’ carts in Firestore under each user. It checks the requested product and stock before adding an item. React context exposes the cart to the storefront.

## Images and uploads

The upload route checks the file type and size before sending the image to Cloudinary.

## Orders and popular products

The backend saves orders to Firestore. Its popular-products helper uses order data to select products for the storefront.

## Sources

[Reviewed revision](https://github.com/lithiraMalkith/LolaStudio/tree/f9c8e46e2811e705df30c8dc46734ed7e4cc3249)

- `src/app/api/cart/route.ts`, `src/contexts/cart-context.tsx`, `src/app/api/upload/route.ts`, `src/app/api/orders/route.ts` and `src/lib/store-service.ts`.
