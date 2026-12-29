import { useEffect, useRef, useState } from 'react'
import { Spiral, STOPS, type ScaleName, type SpiralView } from './spiral'
import { isRightToLeft, type Words } from './language'
import Get from './Get'

const still = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v: number) => Math.min(1, Math.max(0, v))

/** The opening: one spiral that stays while the page scrolls from this week to a whole life. */
export default function Stage({ words, lang }: { words: Words; lang: string }) {
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const field = useRef<HTMLSpanElement>(null)
  const [scale, setScale] = useState<ScaleName>('week')

  useEffect(() => {
    const box = stage.current
    const surface = canvas.current
    if (!box || !surface) return
    const spiral = new Spiral(surface)
    spiral.setLanguage(lang)
    const steps = [...box.querySelectorAll<HTMLElement>('[data-step]')]
    const calm = still()
    const rtl = isRightToLeft(lang)
    let width = 0
    let height = 0
    let target = 0
    // It opens on a whole life and winds in to this week.
    let shown = calm || window.scrollY > 40 ? -1 : 3.4
    let typed = 0
    let frame = 0
    let last = 0
    let visible = true

    const place = (): Pick<SpiralView, 'cx' | 'cy' | 'radius'> => {
      if (width < 860)
        return {
          cx: width / 2,
          cy: Math.min(height * 0.34, width * 0.5 + 92),
          radius: Math.min(width * 0.43, height * 0.25),
        }
      const radius = Math.min(height * 0.41, width * 0.252)
      const cx = width - Math.max(radius + 72, width * 0.322)
      return { cx: rtl ? width - cx : cx, cy: height * 0.53, radius }
    }

    const read = () => {
      const top = box.getBoundingClientRect().top
      const at = -top / height
      target = Math.min(STOPS.length - 1, Math.max(0, at / 1.1))
      steps.forEach((step, i) => {
        const r = step.getBoundingClientRect()
        const away =
          i === 0
            ? Math.max(0, height - r.bottom)
            : Math.max(
                0,
                Math.abs(r.top + r.height / 2 - height / 2) -
                  Math.max(0, r.height - height * 1.1) / 2
              )
        const seen = clamp(1.9 - (away / height) * 3.6)
        step.style.opacity = String(seen)
        step.style.filter =
          seen < 1 && !calm ? `blur(${((1 - seen) * 6).toFixed(1)}px)` : ''
      })
      setScale(STOPS[Math.round(target)] ?? 'week')
    }

    const tick = (time: number) => {
      frame = 0
      const dt = Math.min(0.05, (time - last) / 1000 || 0.016)
      last = time
      if (shown < 0 || calm) shown = target
      else {
        const speed = shown > 2 && target < 0.2 ? 1.9 : 5
        shown += (target - shown) * (1 - Math.exp(-dt * speed))
      }
      // The sentence writes itself while the day is near, then finds its place.
      const near = clamp(1 - Math.abs(target - 1) * 1.9)
      typed = calm
        ? near > 0
          ? 1
          : 0
        : Math.min(1, Math.max(0, typed + (near > 0 ? dt / 2.3 : -dt * 2)))
      const letters = [...words.sentence]
      if (field.current)
        field.current.textContent = letters
          .slice(0, Math.round(clamp(typed / 0.68) * letters.length))
          .join('')
      spiral.draw({
        ...place(),
        stop: shown,
        coffee: clamp((typed - 0.72) / 0.28),
      })
      const busy =
        Math.abs(target - shown) > 0.002 ||
        (typed > 0 && typed < 1) ||
        (typed === 0 && near > 0)
      if (busy && visible) frame = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (!frame && visible) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }
    const measure = () => {
      width = surface.clientWidth
      height = surface.clientHeight
      spiral.resize(width, height)
      read()
      wake()
    }
    const scrolled = () => {
      if (!visible) return
      read()
      wake()
    }

    const size = new ResizeObserver(measure)
    size.observe(surface)
    const eye = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true
      if (visible) wake()
    })
    eye.observe(surface)
    window.addEventListener('scroll', scrolled, { passive: true })
    // Nothing moves at rest; the clock is looked at every few seconds.
    const clock = window.setInterval(wake, 5000)
    return () => {
      size.disconnect()
      eye.disconnect()
      window.removeEventListener('scroll', scrolled)
      window.clearInterval(clock)
      cancelAnimationFrame(frame)
    }
  }, [lang, words])

  const go = (name: ScaleName) => {
    const box = stage.current
    if (!box) return
    const top = box.getBoundingClientRect().top + window.scrollY
    window.scrollTo({
      top: top + STOPS.indexOf(name) * 1.1 * window.innerHeight,
      behavior: still() ? 'auto' : 'smooth',
    })
  }

  const [type, scales, life] = [words.plan[0], words.see[0], words.heads[3]]
  return (
    <div className='stage' ref={stage}>
      <div className='stage-hold'>
        <canvas ref={canvas} aria-hidden='true' />
        <div className='scales' role='group' aria-label='Volute'>
          {(['day', 'week', 'month', 'year', 'life'] as const).map((name) => (
            <button
              key={name}
              type='button'
              aria-pressed={scale === name}
              onClick={() => go(name)}
            >
              {words.label[name]}
            </button>
          ))}
        </div>
      </div>
      <div className='steps'>
        <section className='step step-first' data-step>
          <h1>
            {words.heads[0]?.map((line) => <span key={line}>{line} </span>)}
          </h1>
          <p>{words.lead}</p>
          <Get words={words} />
        </section>
        <section className='step' data-step>
          <h2>{type?.[0]}</h2>
          <p className='field'>
            <svg viewBox='0 0 24 24' aria-hidden='true'>
              <path d='M12 3c.8 5.2 3.8 8.2 9 9-5.2.8-8.2 3.8-9 9-.8-5.2-3.8-8.2-9-9 5.2-.8 8.2-3.8 9-9Z' />
            </svg>
            <span className='field-whole'>{words.sentence}</span>
            <span className='field-typed' ref={field} aria-hidden='true' />
          </p>
          <p>{type?.[1]}</p>
        </section>
        <section className='step step-long' data-step>
          <div className='hold'>
            <h2>{scales?.[0]}</h2>
            <p>{scales?.[1]}</p>
          </div>
        </section>
        <section className='step' data-step>
          <h2>{life?.join(' ')}</h2>
          <p>{words.ask}</p>
        </section>
      </div>
    </div>
  )
}
