export const tickMs = 50

export class FixedClock {
  private remainder = 0

  consume(deltaMs: number) {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return 0
    // Discard long background gaps instead of replaying a hidden tab.
    this.remainder += Math.min(deltaMs, 250)
    const count = Math.floor(this.remainder / tickMs)
    this.remainder -= count * tickMs
    return count
  }

  get fraction() {
    return this.remainder / tickMs
  }
}
