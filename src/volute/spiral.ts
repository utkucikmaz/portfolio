// The spiral of the app, drawn for whoever is reading: the clock in the middle
// is theirs, now is the red dot at twelve o'clock, and time winds outward from
// it, anticlockwise, as it does in Volute.

const MIN = 60
const HOUR = 60 * MIN
const DAY = 24 * HOUR
const YEAR = 365.25 * DAY

export type ScaleName = 'day' | 'week' | 'month' | 'year' | 'life'

/** How long one turn takes (seconds) and how many turns are shown. */
const SCALES: Record<ScaleName, { turn: number; turns: number }> = {
  day: { turn: 12 * HOUR, turns: 3.4 },
  week: { turn: DAY, turns: 7.4 },
  month: { turn: 7 * DAY, turns: 5.4 },
  year: { turn: YEAR / 12, turns: 12.4 },
  life: { turn: YEAR, turns: 58 },
}

/** The order in which the page scrolls through them. */
export const STOPS: readonly ScaleName[] = [
  'week',
  'day',
  'month',
  'year',
  'life',
]

export interface SpiralView {
  /** Place among STOPS, 0…4. */
  stop: number
  /** How much of tomorrow's coffee is drawn, 0…1. */
  coffee: number
  cx: number
  cy: number
  radius: number
}

interface Band {
  from: number
  length: number
  color: string
}

const BLUE = '#3b8ee8'
const ORANGE = '#f0a03c'
const GREEN = '#4cb782'
const RED = '#e8594c'
const VIOLET = '#8c68e8'
const NOW = '#ff6a5a'
const GOLD = '#e8c07a'

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (v: number, a: number, b: number) => {
  const x = clamp((v - a) / (b - a))
  return x * x * (3 - 2 * x)
}
const mix = (a: number, b: number, x: number) => a + (b - a) * x

function midnight(now: Date, days: number): number {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
  return (d.getTime() - now.getTime()) / 1000
}

/** An ordinary life: weeks with work and runs, trips in the year, chapters after it. */
function plans(now: Date): Band[] {
  const out: Band[] = []
  const add = (day: number, h: number, hours: number, color: string) =>
    out.push({
      from: midnight(now, day) + h * HOUR,
      length: hours * HOUR,
      color,
    })
  for (let day = -1; day < 45; day++) {
    const w = (now.getDay() + day + 70) % 7
    if (w >= 1 && w <= 5) {
      add(day, 10, 3, BLUE)
      add(day, 13.2, 1, ORANGE)
    }
    if (w === 1 || w === 3 || w === 5) add(day, 7, 0.9, GREEN)
    if (w === 2) add(day, 16, 1.4, GREEN)
    if (w === 4) add(day, 14.5, 2.2, RED)
    if (w === 4) add(day, 18.5, 1.7, VIOLET)
    if (w === 0) add(day, 18, 3, ORANGE)
    if (w === 6) add(day, 11, 2.5, VIOLET)
  }
  const seasons: [number, number, string][] = [
    [9, 3, VIOLET],
    [19, 9, BLUE],
    [33, 5, GREEN],
    [52, 14, RED],
    [80, 9, ORANGE],
    [104, 20, BLUE],
    [131, 6, GREEN],
    [150, 16, ORANGE],
    [188, 10, VIOLET],
    [214, 21, GREEN],
    [251, 12, RED],
    [280, 18, BLUE],
    [318, 8, ORANGE],
    [340, 14, VIOLET],
    [372, 12, GREEN],
  ]
  for (const [d, n, color] of seasons)
    out.push({ from: d * DAY, length: n * DAY, color })
  const chapters: [number, number, string][] = [
    [0.9, 0.5, BLUE],
    [2.2, 0.35, GREEN],
    [3.6, 0.8, VIOLET],
    [6.1, 0.4, ORANGE],
    [8.4, 0.9, BLUE],
    [11.3, 0.5, RED],
    [14.2, 0.7, GREEN],
    [18.6, 0.45, ORANGE],
    [22.1, 0.85, VIOLET],
    [27.4, 0.6, BLUE],
    [33.2, 0.8, ORANGE],
    [39.5, 0.5, GREEN],
    [46.3, 0.7, VIOLET],
  ]
  for (const [y, n, color] of chapters)
    out.push({ from: y * YEAR, length: n * YEAR, color })
  return out
}

type RGB = [number, number, number]
const NIGHT: RGB = [27, 28, 74]
const DUSK: RGB = [116, 54, 62]
const NOON: RGB = [116, 86, 44]
const WINTER: RGB = [34, 42, 94]
const SPRING: RGB = [38, 82, 74]
const SUMMER: RGB = [122, 92, 44]
const AUTUMN: RGB = [116, 54, 52]

const GROUND: RGB = [17, 22, 34]

const blend = (a: RGB, b: RGB, x: number): RGB => [
  mix(a[0], b[0], x),
  mix(a[1], b[1], x),
  mix(a[2], b[2], x),
]

function daylight(hour: number): RGB {
  const up = smooth(hour, 6.2, 8.6) * (1 - smooth(hour, 16.6, 19.4))
  return up < 0.5
    ? blend(NIGHT, DUSK, up * 2)
    : blend(DUSK, NOON, (up - 0.5) * 2)
}

function season(share: number): RGB {
  const ring = [WINTER, SPRING, SUMMER, AUTUMN] as const
  const x = (((share - 0.04) % 1) + 1) * 4
  const i = Math.floor(x)
  return blend(
    ring[i % 4] ?? WINTER,
    ring[(i + 1) % 4] ?? WINTER,
    smooth(x - i, 0, 1)
  )
}

export class Spiral {
  private readonly ctx: CanvasRenderingContext2D
  private width = 0
  private height = 0
  private bands: Band[] = []
  private bandsOf = ''
  private lang = 'en'
  private formats: Partial<Record<string, Intl.DateTimeFormat>> = {}

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('This browser draws no canvas')
    this.ctx = ctx
  }

  setLanguage(lang: string) {
    this.lang = lang
    this.formats = {}
  }

  resize(width: number, height: number) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    this.width = width
    this.height = height
    this.canvas.width = Math.round(width * ratio)
    this.canvas.height = Math.round(height * ratio)
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  private say(date: Date, options: Intl.DateTimeFormatOptions): string {
    const key = JSON.stringify(options)
    const format = (this.formats[key] ??= new Intl.DateTimeFormat(
      this.lang === 'ar' ? 'ar-EG-u-nu-latn' : this.lang,
      options
    ))
    return format.format(date)
  }

  draw(view: SpiralView, now = new Date()) {
    const { ctx } = this
    const { cx, cy, radius: R } = view
    const day = now.toDateString()
    if (this.bandsOf !== day) {
      this.bands = plans(now)
      this.bandsOf = day
    }
    // The plans are told from their day's beginning; the clock has moved on since.
    const i = Math.min(STOPS.length - 2, Math.floor(clamp(view.stop, 0, 4)))
    const x = clamp(view.stop - i)
    const a = SCALES[STOPS[i] ?? 'week']
    const b = SCALES[STOPS[i + 1] ?? 'week']
    const turn = Math.exp(mix(Math.log(a.turn), Math.log(b.turn), x))
    const turns = Math.exp(mix(Math.log(a.turns), Math.log(b.turns), x))
    const inner = R * mix(0.2, 0.15, smooth(turns, 8, 50))
    const gap = (R - inner) / turns
    const TAU = Math.PI * 2
    const at = (t: number): [number, number, number] => {
      const n = t / turn
      const r = inner + n * gap
      const angle = -Math.PI / 2 - n * TAU
      return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, angle]
    }

    ctx.clearRect(0, 0, this.width, this.height)

    // the light: days and nights first, then the seasons
    const days = 1 - smooth(Math.log(turn / DAY), 0.2, 2.6)
    const start = now.getHours() + now.getMinutes() / 60
    const yearStart = new Date(now.getFullYear(), 0, 1).getTime()
    const share = (now.getTime() - yearStart) / 1000 / YEAR
    const light = (n: number): string => {
      const t = n * turn
      const c = blend(
        season(share + t / YEAR),
        daylight((start + t / HOUR) % 24),
        days
      )
      const [red, green, blue] = blend(
        GROUND,
        c,
        1 - smooth(n, turns - 1.1, turns)
      )
      return `rgb(${red | 0},${green | 0},${blue | 0})`
    }
    // One stroke a turn: its colours go round with it.
    const stops =
      days > 0.02 ? Math.round(clamp((turn / DAY) * 24, 48, 168)) : 24
    // Safari before 16.1 has no round gradient: one colour a turn there
    const conic = typeof ctx.createConicGradient === 'function'
    ctx.lineCap = 'butt'
    ctx.lineJoin = 'round'
    ctx.lineWidth = gap + 1.2
    for (let n = 0; n < turns; n++) {
      if (conic) {
        const round = ctx.createConicGradient(-Math.PI / 2, cx, cy)
        for (let k = 0; k <= stops; k++)
          round.addColorStop(1 - k / stops, light(n + k / stops))
        ctx.strokeStyle = round
      } else ctx.strokeStyle = light(n + 0.5)
      const until = Math.min(1, turns - n)
      ctx.beginPath()
      for (let k = 0; k <= 72; k++) {
        const [px, py] = at((n + (k / 72) * until) * turn)
        if (k === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()
    }

    // the line itself
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = `rgba(236,238,248,${mix(0.62, 0.3, smooth(turns, 12, 50))})`
    ctx.lineWidth = clamp(gap * 0.05, 0.7, 1.8)
    ctx.beginPath()
    const each = turns > 20 ? 60 : 90
    const fine = Math.ceil(turns * each)
    for (let k = 0; k <= fine; k++) {
      const [px, py] = at((k / each) * turn)
      if (k === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()

    // now, straight up
    ctx.strokeStyle = 'rgba(255,106,90,.75)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(cx, cy - inner)
    ctx.lineTo(cx, cy - R - 10)
    ctx.stroke()

    for (const band of this.bands) {
      const size = band.length / turn
      const seen = smooth(size, 0.008, 0.028) * (1 - smooth(size, 1.1, 2))
      if (seen > 0.01 && band.from < turn * turns)
        this.stroke(at, band, turn, turns, gap, seen)
    }

    const coffee: Band = {
      from: midnight(now, 1) + 20 * HOUR,
      length: HOUR,
      color: GOLD,
    }
    if (view.coffee > 0) {
      const size = coffee.length / turn
      const seen = smooth(size, 0.008, 0.028)
      if (seen > 0.01) {
        const [px, py] = at(coffee.from + coffee.length / 2)
        const ripple = 1 - view.coffee
        ctx.strokeStyle = `rgba(232,192,122,${ripple * 0.8 * seen})`
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(px, py, 8 + view.coffee * 46, 0, TAU)
        ctx.stroke()
        this.stroke(
          at,
          { ...coffee, length: coffee.length * view.coffee },
          turn,
          turns,
          gap,
          seen
        )
      }
    }

    this.labels(at, now, turn, turns, gap, R, cx, cy)

    ctx.fillStyle = NOW
    ctx.beginPath()
    ctx.arc(cx, cy - inner, clamp(gap * 0.2, 3.5, 6.5), 0, TAU)
    ctx.fill()

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const size = inner * 0.33
    ctx.font = `650 ${size}px -apple-system, "SF Pro Display", system-ui, sans-serif`
    ctx.fillStyle = NOW
    ctx.fillText(
      this.say(now, { hour: 'numeric', minute: '2-digit' }),
      cx,
      cy - size * 0.28,
      inner * 1.5
    )
    ctx.font = `500 ${size * 0.62}px -apple-system, system-ui, sans-serif`
    ctx.fillStyle = 'rgba(225,228,240,.85)'
    ctx.fillText(
      this.say(now, { weekday: 'short', day: 'numeric' }),
      cx,
      cy + size * 0.72,
      inner * 1.6
    )
  }

  private stroke(
    at: (t: number) => [number, number, number],
    band: Band,
    turn: number,
    turns: number,
    gap: number,
    alpha: number
  ) {
    const { ctx } = this
    const width = gap * 0.44
    const end = Math.min(band.from + band.length, turn * turns)
    const from = Math.max(0, band.from)
    if (end <= from) return
    const parts = Math.max(2, Math.ceil(((end - from) / turn) * 80))
    ctx.globalAlpha =
      alpha * (1 - smooth(from / turn, turns - 0.7, turns - 0.05))
    ctx.beginPath()
    for (let k = 0; k <= parts; k++) {
      const [px, py] = at(mix(from, end, k / parts))
      if (k === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.lineCap = 'round'
    if (width > 4) {
      ctx.strokeStyle = 'rgba(10,12,24,.75)'
      ctx.lineWidth = width + 3
      ctx.stroke()
    }
    ctx.strokeStyle = band.color
    ctx.lineWidth = width
    ctx.stroke()
    ctx.globalAlpha = 1
  }

  /** The hours around the rim and each turn's own name at its foot. */
  private labels(
    at: (t: number) => [number, number, number],
    now: Date,
    turn: number,
    turns: number,
    gap: number,
    R: number,
    cx: number,
    cy: number
  ) {
    const { ctx } = this
    const date = (t: number) => new Date(now.getTime() + t * 1000)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const font = clamp(R * 0.031, 9.5, 14)

    const hours = 1 - smooth(turn / DAY, 1.05, 1.5)
    if (hours > 0.02) {
      ctx.font = `500 ${font * 0.92}px -apple-system, system-ui, sans-serif`
      ctx.fillStyle = `rgba(200,206,226,${0.75 * hours})`
      const every = turn < 0.8 * DAY ? 1 : 2
      const first = 3600 - (now.getMinutes() * MIN + now.getSeconds())
      for (let k = 0; k * HOUR < turn; k += every) {
        const t = first + k * HOUR
        const angle = -Math.PI / 2 - (t / turn) * Math.PI * 2
        const rim = t + Math.floor(turns - 0.3 - t / turn) * turn
        const near = Math.abs(Math.sin((t / turn) * Math.PI))
        if (near < 0.09) continue
        const r = R + font * 1.9 + 4
        ctx.fillText(
          this.say(date(rim), { hour: 'numeric' }),
          cx + Math.cos(angle) * r,
          cy + Math.sin(angle) * r
        )
      }
    }

    const every = turns > 20 ? 10 : 1
    if (gap * every < font * 1.25) return
    const options: Intl.DateTimeFormatOptions =
      turn < 1.6 * DAY
        ? { weekday: 'short', day: 'numeric' }
        : turn < 16 * DAY
          ? { day: 'numeric', month: 'short' }
          : turn < 200 * DAY
            ? { month: 'long' }
            : { year: 'numeric' }
    ctx.font = `600 ${font}px -apple-system, system-ui, sans-serif`
    for (let n = every === 1 ? 0 : every - 1; n < turns - 0.9; n += every) {
      const t = (n + 0.5) * turn
      const [px, py] = at(t)
      // A month is named after its middle, not after 30,4 days' steps.
      const text = this.say(
        turn > 25 * DAY && turn < 200 * DAY
          ? new Date(
              now.getFullYear(),
              now.getMonth() + n + (now.getDate() > 15 ? 1 : 0),
              15
            )
          : date(t),
        options
      )
      const w = ctx.measureText(text).width
      const behind = blend(
        season((now.getMonth() + 0.5) / 12 + t / YEAR),
        daylight(date(t).getHours()),
        1 - smooth(Math.log(turn / DAY), 0.2, 2.6)
      )
      ctx.fillStyle = `rgba(${behind[0] | 0},${behind[1] | 0},${behind[2] | 0},.9)`
      ctx.beginPath()
      ctx.ellipse(px, py, w / 2 + 6, font * 0.75, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = 'rgba(236,238,248,.92)'
      ctx.fillText(text, px, py)
    }
  }
}
