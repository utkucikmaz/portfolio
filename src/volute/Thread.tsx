import { useEffect, useRef } from 'react'

type Point = [number, number]

/**
 * Time isn't a line: a gold thread leaves the first spiral, wanders down the page
 * from margin to margin and, at the very end, winds itself around now.
 */
export default function Thread() {
  const svg = useRef<SVGSVGElement>(null)
  const path = useRef<SVGPathElement>(null)
  const dot = useRef<SVGCircleElement>(null)

  useEffect(() => {
    const picture = svg.current
    const line = path.current
    const end = dot.current
    const page = picture?.parentElement
    if (!picture || !line || !end || !page) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let total = 0
    let reach: number[] = [] // how much of the thread lies above y = 40·i
    let turnsFrom = 0
    let coilTop = 0
    let coilLength = 1

    const lay = () => {
      const box = page.getBoundingClientRect()
      const width = box.width
      const small = width < 860
      const rtl = document.documentElement.dir === 'rtl'
      const side = (left: boolean) => {
        const margin = small ? 9 : Math.max(20, (width - 1240) / 2 - 24)
        return left !== rtl ? margin : width - margin
      }
      picture.setAttribute('viewBox', `0 0 ${width} ${box.height}`)
      const place = (el: Element) => {
        const r = el.getBoundingClientRect()
        return {
          top: r.top - box.top,
          bottom: r.bottom - box.top,
          x: r.left - box.left + r.width / 2,
          y: r.top - box.top + r.height / 2,
          half: Math.min(r.width, r.height) / 2,
        }
      }
      const parts = [...page.querySelectorAll('[data-thread]')].map(place)
      const coilBox = page.querySelector('[data-coil]')
      if (!coilBox) return
      const coil = place(coilBox)
      const first = parts[0]
      let d = `M ${width * (small ? 0.5 : rtl ? 0.33 : 0.67)} ${-40}`
      let x = side(false)
      let left = false
      // Never quite straight: along a margin it breathes, between two chapters it crosses over.
      const breathe = (y0: number, y1: number) => {
        const sway = (small ? 5 : 15) * (x < width / 2 ? 1 : -1)
        const third = (y1 - y0) / 3
        d += ` C ${x} ${y0 + third}, ${x + sway} ${y0 + third}, ${x + sway} ${y0 + third * 1.5}`
        d += ` S ${x} ${y1 - third}, ${x} ${y1}`
      }
      const overlap = small ? 70 : 150
      if (first)
        d += ` C ${width * 0.67} ${first.top + 90}, ${x} ${first.top + 40}, ${x} ${first.top + 330}`
      parts.forEach((part, i) => {
        const next = parts[i + 1]
        const y0 = part.bottom - overlap
        breathe(part.top + (i === 0 ? 330 : overlap), y0)
        if (!next) return
        left = !left
        const to = side(left)
        const y1 = next.top + overlap
        const half = (y1 - y0) * 0.55
        d += ` C ${x} ${y0 + half}, ${to} ${y1 - half}, ${to} ${y1}`
        x = to
      })
      // and in, turn after turn
      const R = coil.half
      const enter = x < width / 2 ? Math.PI : 0
      const way = x < width / 2 ? -1 : 1
      const start: Point = [
        coil.x + Math.cos(enter) * R,
        coil.y + Math.sin(enter) * R,
      ]
      const from = (parts[parts.length - 1]?.bottom ?? 0) - overlap
      d += ` C ${x} ${from + (start[1] - from) * 0.6}, ${start[0]} ${start[1] - R * 0.7}, ${start[0]} ${start[1]}`
      line.setAttribute('d', d)
      turnsFrom = line.getTotalLength()
      const TURNS = 5
      for (let k = 1; k <= TURNS * 60; k++) {
        const s = k / (TURNS * 60)
        const r = R * (1 - s * 0.94)
        const a = enter + way * s * TURNS * Math.PI * 2
        d += ` L ${(coil.x + Math.cos(a) * r).toFixed(1)} ${(coil.y + Math.sin(a) * r).toFixed(1)}`
      }
      line.setAttribute('d', d)
      total = line.getTotalLength()
      coilTop = coil.y - R
      coilLength = R * 1.1
      const a = enter + way * TURNS * Math.PI * 2
      end.setAttribute('cx', String(coil.x + Math.cos(a) * R * 0.06))
      end.setAttribute('cy', String(coil.y + Math.sin(a) * R * 0.06))
      reach = []
      const parted = 700
      let row = 0
      for (let k = 0; k <= parted; k++) {
        const l = (turnsFrom * k) / parted
        const { y } = line.getPointAtLength(l)
        while (row * 40 < y) {
          reach[row] = l
          row++
        }
      }
      reach[row] = turnsFrom
      line.style.strokeDasharray = `${total} ${total}`
      pull()
    }

    const pull = () => {
      if (!total) return
      const top = page.getBoundingClientRect().top
      const y = window.innerHeight * 0.72 - top
      let length = reach[Math.max(0, Math.floor(y / 40))] ?? turnsFrom
      // the page may end before the eye gets there: the last turns follow what is left to scroll
      const left =
        document.documentElement.scrollHeight -
        window.innerHeight -
        window.scrollY
      const wound = Math.min(
        1,
        Math.max(0, (y - coilTop) / coilLength, 1 - left / 160)
      )
      if (y >= coilTop || left < 160)
        length = Math.max(length, turnsFrom + (total - turnsFrom) * wound)
      if (calm) length = total
      line.style.strokeDashoffset = String(total - length)
      end.style.opacity = length > total - 30 ? '1' : '0'
    }

    const size = new ResizeObserver(lay)
    size.observe(page)
    window.addEventListener('scroll', pull, { passive: true })
    return () => {
      size.disconnect()
      window.removeEventListener('scroll', pull)
    }
  }, [])

  return (
    <svg className='thread' ref={svg} aria-hidden='true'>
      <path ref={path} />
      <circle ref={dot} r='7' />
    </svg>
  )
}
