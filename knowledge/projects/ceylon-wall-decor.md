# Ceylon Wall Decor

## Interactive design studio

The React studio keeps track of the selected artwork, wall surface, frame and size. When shoppers switch artwork, the component tries to keep the same dimensions if the new product offers them.

## Backend and custom requests

The Next.js custom order form uploads reference photos and submits a design request. The server stores the request in Firestore. A separate admin route uses the quote and delivery fee to turn a request into an order.

## Catalog

The server filters the catalog by publication status before mapping products for the storefront.

## Sources

[Reviewed revision](https://github.com/lithiraMalkith/WallDecor/tree/a00c2d8805804e70bfa59b2cf5207bb0ddf4a617)

- `src/components/hero-studio.tsx`, `src/components/custom-order-form.tsx`, `src/lib/catalog-server.ts`, `src/app/api/custom-requests/route.ts` and `src/app/api/custom-requests/[id]/convert/route.ts`.
