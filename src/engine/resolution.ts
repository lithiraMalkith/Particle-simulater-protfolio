// Only the particle canvas changes resolution. Keep layout and logo sizing in CSS pixels.
export class ParticleResolution {
  private cap = 0;
  private elapsed = 0;
  private frames = 0;
  private slow = 0;
  private fast = 0;
  private stalls = 0;
  ratio = 1;

  configure(width: number, height: number, dpr: number, touch: boolean) {
    const cap = Math.min(dpr, touch ? 2 : 3, 4096 / Math.max(width, height));
    if (this.cap === cap) return;
    this.cap = this.ratio = cap;
    this.resetWindow();
  }

  resetWindow() {
    this.elapsed = this.frames = this.slow = this.fast = this.stalls = 0;
  }

  // Two consecutive slow seconds trigger a step down. Require a longer
  // recovery before increasing pixel cost. Ignore startup and tab-switch gaps.
  sample(ms: number, swiping = false) {
    // A swipe lasts only 2.36 s. Repeated 200–370 ms gaps would otherwise
    // outlast the transition or be discarded by the idle sampling window.
    this.stalls = swiping && ms > 50 && ms <= 500 ? this.stalls + 1 : 0;
    if (this.stalls >= 3 && this.ratio > 1) {
      this.ratio = Math.max(1, this.ratio - .5);
      this.resetWindow();
      return true;
    }
    if (this.cap <= 1 || ms <= 0 || ms > 250) return false;
    this.elapsed += ms;
    this.frames++;
    if (this.elapsed < 1000) return false;
    const average = this.elapsed / this.frames;
    this.elapsed = this.frames = 0;
    this.slow = average > 22 ? this.slow + 1 : 0;
    this.fast = average < 18 ? this.fast + 1 : 0;
    const previous = this.ratio;
    if (this.slow >= 2) this.ratio = Math.max(1, previous - .5);
    if (this.fast >= 6) this.ratio = Math.min(this.cap, previous + .5);
    if (previous === this.ratio) return false;
    this.resetWindow();
    return true;
  }
}
