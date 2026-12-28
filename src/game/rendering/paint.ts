// Local drawing units. All artwork scales from the same logical tile.
export const halfWidth = 56
export const halfHeight = 28

export function center(col: number, row: number) {
  return { x: (col - row) * halfWidth, y: (col + row + 1) * halfHeight }
}

export const ink = '#713c2c'
export const cream = '#fff6da'
export const red = '#e94930'
export type Context = CanvasRenderingContext2D

// Small drawing vocabulary shared by the room, garden and props.
export function paint(c: Context) {
  c.lineJoin = c.lineCap = 'round'
  function finish(color: string, edge = '', weight = 3) {
    if (color) {
      c.fillStyle = color
      c.fill()
    }
    if (edge) {
      c.strokeStyle = edge
      c.lineWidth = weight
      c.stroke()
    }
  }
  function oval(
    x: number,
    y: number,
    rx: number,
    ry: number,
    color: string,
    edge = '',
    weight = 3,
    angle = 0,
  ) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI)
    finish(color, edge, weight)
  }
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string,
    edge = '',
    weight = 3,
  ) {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    finish(color, edge, weight)
  }
  function path(points: number[], color: string, edge = '', weight = 3) {
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!)
    if (color) c.closePath()
    finish(color, edge, weight)
  }
  function line(points: number[], color: string, weight = 3) {
    path(points, '', color, weight)
  }
  function at(x: number, y: number, draw: () => void, scale = 1, slope = 0) {
    c.save()
    c.transform(scale, scale * slope, 0, Math.abs(scale), x, y)
    draw()
    c.restore()
  }
  // Cabinet running along the positive x wall, origin at footprint center.
  function box(w: number, d: number, h: number, top: string, front: string, side: string, edge = ink) {
    const x = (w - d) / 2,
      y = (w + d) / 4,
      a = (w + d) / 2,
      b = (w - d) / 4
    path([-a, -b, -a, -b - h, x, y - h, x, y], front, edge)
    path([x, y, x, y - h, a, b - h, a, b], side, edge)
    path([-a, -b - h, -x, -y - h, a, b - h, x, y - h], top, edge)
  }
  return { oval, rect, path, line, at, box }
}

export function plant(c: Context, scale = 1) {
  const { oval, path, at, rect, line } = paint(c)
  at(
    0,
    0,
    () => {
      oval(0, 0, 31, 12, '#613a2e33')
      path([-23, -32, -17, -4, -10, 0, 10, 0, 17, -4, 23, -32], '#c45432', ink)
      path([-19, -30, -13, -6, 0, -4, 2, -29], '#ed8150')
      rect(-26, -37, 52, 12, 5, '#fa9060', ink)
      oval(0, -35, 22, 6, ink)
      for (const [x, y, a] of [
        [-12, -61, -0.5],
        [6, -70, 0.2],
        [21, -59, 0.8],
        [-23, -49, -1],
        [0, -54, -0.2],
        [14, -45, 0.9],
      ] as const) {
        oval(x, y, 10, 21, x < 0 ? '#86be39' : '#479b44', '#286344', 2.5, a)
        line([x, y, x - Math.sin(a) * 15, y + Math.cos(a) * 15], '#bee65c', 2)
      }
    },
    scale,
  )
}

export function pizza(c: Context) {
  const { oval } = paint(c)
  oval(0, 2, 32, 17, '#b4491d', ink, 2)
  oval(0, -2, 32, 17, '#f8a539', ink, 2)
  oval(0, -2, 27, 14, red)
  oval(0, -2, 25, 12, '#ffe06b')
  for (const [x, y] of [
    [0, -4],
    [-15, -6],
    [15, -7],
    [10, 4],
    [-9, 4],
  ] as const) {
    oval(x, y, 5, 3.6, '#c62b20')
    oval(x - 1, y - 1, 3, 1.5, '#ff6740')
  }
  oval(5, -10, 4, 2, '#43843d')
  oval(-19, 0, 3, 2, '#43843d')
}
