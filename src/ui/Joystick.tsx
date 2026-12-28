import { useRef, type PointerEvent } from 'react'
import type { Controls } from '../game/input/controls'

export function Joystick({ input }: { input: Controls }) {
  const pointer = useRef<number | null>(null)
  function drag(e: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== e.pointerId) return
    const box = e.currentTarget.getBoundingClientRect()
    const dx = e.clientX - box.left - box.width / 2,
      dy = e.clientY - box.top - box.height / 2
    const len = Math.hypot(dx, dy)
    const radius = box.width * 0.32
    const scale = len < 6 ? 0 : 1 / Math.max(len, radius)
    const x = dx * scale,
      y = dy * scale
    e.currentTarget.style.setProperty('--dx', x * radius + 'px')
    e.currentTarget.style.setProperty('--dy', y * radius + 'px')
    input.joystick(x, y)
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== e.pointerId) return
    pointer.current = null
    e.currentTarget.style.removeProperty('--dx')
    e.currentTarget.style.removeProperty('--dy')
    input.joystick(0, 0)
  }
  return (
    <div
      className="joystick"
      role="group"
      aria-label="Movement joystick"
      onPointerDown={(e) => {
        if (pointer.current !== null) return
        pointer.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        drag(e)
      }}
      onPointerMove={drag}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      <span />
    </div>
  )
}
