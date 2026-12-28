import { paint, type Context } from './paint'

// Use a local sequence so resizing never changes simulation randomness.
export function drawGarden(c: Context, w: number, h: number) {
  const { oval, line, at, rect } = paint(c)
  let seed = 71
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const base = c.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, Math.max(w, h) * 0.7)
  base.addColorStop(0, '#f5f5b9')
  base.addColorStop(0.55, '#cdeaa0')
  base.addColorStop(1, '#96d692')
  c.fillStyle = base
  c.fillRect(0, 0, w, h)
  const unit = Math.max(0.3, Math.min(w / 960, h / 760))
  function flower(x: number, y: number) {
    const color = random() < 0.8 ? '#fffde7' : '#ffaf74'
    for (let i = 0; i < 5; i++)
      oval(x + Math.cos(i * 1.257) * 4, y + Math.sin(i * 1.257) * 4, 3, 3, color)
    oval(x, y, 2.7, 2.7, '#f7b538')
  }
  for (let i = 0; i < (w * h) / (unit * unit * 3150); i++) {
    const x = random() * w,
      y = random() * h
    at(
      x,
      y,
      () => {
        if (random() < 0.23) {
          line([-6, -4, -2, 0, 0, -7], '#8abe6688', 3)
          line([5, -1, 8, -4], '#8abe6688', 3)
          if (random() < 0.3) flower(10, -7)
        } else {
          oval(0, 0, random() * 9 + 2, random() * 3 + 1, random() < 0.6 ? '#faffc16b' : '#86c07138')
        }
      },
      unit,
    )
  }
  function shrub(x: number, y: number, size: number) {
    at(
      x,
      y,
      () => {
        oval(0, 2, 66, 22, '#598f5750')
        for (const [dx, dy, r] of [
          [0, -42, 40],
          [-34, -25, 28],
          [34, -23, 29],
          [1, -19, 33],
        ] as const) {
          oval(dx, dy, r, r * 0.86, '#458e55', '#438b54', 3)
          oval(dx, dy - 6, r - 1, r * 0.74, '#75bd55')
          oval(dx - 5, dy - 12, r * 0.78, r * 0.52, '#94d558')
          oval(dx - 14, dy - 16, 7, 4, '#c3ea70', '', 0, -0.35)
          oval(dx - 1, dy - 21, 4, 3, '#c3ea70')
        }
        flower(10, -28)
        flower(-32, -40)
        flower(27, -40)
      },
      size,
    )
  }
  for (const side of [-1, 1]) {
    const x = side < 0 ? 0 : w
    at(
      x,
      h * 0.365,
      () => {
        for (const y of [0, 33]) rect(-10, y, 270, 13, 4, '#f8da9b', '#daac71', 2)
        for (let i = 0; i < 6; i++) {
          rect(i * 47, -16, 18, 74, 6, '#ffedb7', '#d9b377', 2)
          oval(i * 47 + 9, 7, 2, 2, '#cc9960')
        }
      },
      -side * unit,
      side * 0.5,
    )
    for (let i = 0; i < 4; i++)
      shrub(x - side * i * 52 * unit, h * 0.42 - i * 27 * unit, (1.35 - i * 0.18) * unit)
    for (let i = 0; i < 6; i++)
      shrub(x - side * i * 52 * unit, h - (100 - i * 29) * unit, (1.7 - i * 0.12) * unit)
    shrub(x, h * 0.89, 2.2 * unit)
  }
}
