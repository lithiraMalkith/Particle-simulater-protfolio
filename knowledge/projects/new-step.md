# New Step

## Architecture and inventory

New Step uses Next.js, TypeScript and Firestore. Shoe variants track size and stock. The order route saves orders and attempts to reduce the matching variant’s stock after checkout. This is a best-effort update, with no guarantee of atomic stock reservation.

## Checkout, order totals and delivery

The server validates the checkout data, computes the subtotal and applies a district delivery charge or free delivery above a threshold. It generates an order reference and writes the order to Firestore.

## Discounts and coupons

The discount endpoint looks up the code in Firestore, checks minimum order value and applicable categories, and calculates the discount.

## Sources

[Reviewed revision](https://github.com/lithiraMalkith/NewStep/tree/844e91f540a7ce7c81bc94fe232c64874b486f18)

- `src/app/api/orders/route.ts`, `src/lib/products.ts` and `src/app/api/discounts/validate/route.ts`.
