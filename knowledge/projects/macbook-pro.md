# MacBook Pro

## Rotation and scroll animation

React Three Fiber renders the laptop. A GSAP ScrollTrigger timeline pins the feature canvas and rotates the model group one full turn around its Y axis as the visitor scrolls. A second timeline changes the screen video and reveals text.

## State and model switching

A Zustand store tracks color, scale and screen texture. The model switcher uses GSAP to move the laptop groups and fade their materials when changing sizes.

## Sources

[Reviewed revision](https://github.com/lithiraMalkith/Apple-MacBook-Clone/tree/9fac0b9d017f8d435eb0c56e84b8c2fa3ee4c05c)

- `src/components/Features.jsx`, `src/components/ProductViewer.jsx`, `src/components/three/ModelSwitcher.jsx` and `src/store/index.js`.
