# Creamy Heaven

## Cart checkout and orders

Creamy Heaven keeps cart data in a cookie. A Next.js server action reads the cart, handles pickup or delivery, saves the order in Firestore and then clears the cart.

## Mobile 3D rendering

The storefront uses Three.js and GLTFLoader to load the model. It adjusts position and opacity for smaller screens and disposes of the WebGL renderer during cleanup.

## Sources

[Reviewed revision](https://github.com/lithiraMalkith/Creamy-Heaven/tree/3627afc5f368119a2e227cdf614402118039cdc1)

- `src/lib/cart.ts`, `src/app/(storefront)/checkout/actions.ts` and `src/components/home-redesign/ModelCanvas.tsx`.
