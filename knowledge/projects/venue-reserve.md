# Venue Reserve

## Backend booking and reservation conflicts

The Next.js reservation endpoint validates input with Zod, checks that the venue is active and looks for conflicting pending or approved reservations. It finds or creates the customer and records the reservation in MongoDB using Mongoose.

## Payments

The payment endpoint checks the reservation and records a pending payment. A pending record alone does not confirm that a payment processor charged a customer.

## Particle animation

The hero scene uses React Three Fiber, a Three.js point cloud and per-frame animation with additive blending.

## Sources

[Reviewed revision](https://github.com/lithiraMalkith/VenueReserve/tree/3e048fedfcbefa3b111e3ee94c9afb4fdd4dec07)

- `app/api/reservations/route.ts`, `app/api/payments/route.ts`, `lib/db.ts` and `components/three/HeroScene.tsx`.
