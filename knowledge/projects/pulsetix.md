# PulseTix

## Tickets booking and payment

PulseTix calculates prices by ticket tier and quantity. The React booking dialog creates a confirmation reference in the browser. This is a demo flow with no verified payment processing or persistent ticket issuance.

## Architecture and events

Next.js renders an event list from a local TypeScript catalog. A category filter narrows the list, and the event ID selects the detail page.

## WebGL effects

The MagicRings component uses a Three.js WebGL renderer, an orthographic camera and a custom fragment shader to draw the ring effect.

## Sources

[Reviewed revision](https://github.com/lithiraMalkith/PulseTix/tree/d4caf27687bc90cb2dcfb9d630f2e29b10fd5a8e)

- `app/events/page.tsx`, `app/events/[eventId]/page.tsx`, `data/events.ts` and `components/MagicRings.tsx`.
