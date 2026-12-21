export function randomFactory(seed: number) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const smooth = (value: number) => value * value * (3 - 2 * value);
export const bell = (t: number) => Math.exp(-t * t);
