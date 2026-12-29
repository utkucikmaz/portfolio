import { memo, useEffect, useMemo, useRef, useState } from 'react'
import './ThemeCelestial.css'

interface ThemeCelestialProps {
  isDarkMode: boolean
  cloudCount?: number
}

/** The same sky on every visit. */
function createSeededRandom(seed: number) {
  let value = seed

  return () => {
    value = (value * 1664525 + 1013904223) >>> 0
    return value / 4294967296
  }
}

const NIGHT_CLOUDS = 5
const STAR_LAYERS = 6
// Clouds come in from outside the screen and leave it again
const CLOUD_MARGIN = 300

type Star = { cx: number; cy: number; r: number; fill: string; opacity: number }

function createMilkyWay(): Star[] {
  const random = createSeededRandom(1337)
  const angle = -35 * (Math.PI / 180)
  return Array.from({ length: 80 }, (_, i) => {
    const t = (i / 80) * 2 - 1 // -1 to 1
    const spread = 12 * (1 - Math.abs(t) * 0.3)
    const offsetX = (random() - 0.5) * spread
    const offsetY = (random() - 0.5) * spread * 0.4
    return {
      cx: 30 + t * 45 + offsetX * Math.cos(angle) - offsetY * Math.sin(angle),
      cy: 25 + t * 12 + offsetX * Math.sin(angle) + offsetY * Math.cos(angle),
      r: random() * 0.6 + 0.2,
      fill: '#f0f8ff',
      opacity: random() * 0.5 + 0.3,
    }
  })
}

/** Stars that twinkle together share one layer: six animations, not four hundred. */
function createStarLayers(): Star[][] {
  const random = createSeededRandom(7331)
  const layers: Star[][] = Array.from({ length: STAR_LAYERS }, () => [])
  for (let i = 0; i < 200; i++) {
    const depth = random()
    layers[i % STAR_LAYERS]?.push({
      cx: random() * 100,
      cy: random() * 65,
      r: random() * 1.4 + 0.3 + depth * 0.8,
      fill: random() < 0.5 ? '#f8fafc' : '#e6f0ff',
      opacity: Math.min(1, 0.75 + depth * 0.5),
    })
  }
  return layers
}

const milkyWay = createMilkyWay()
const starLayers = createStarLayers()

const Stars = ({ stars }: { stars: Star[] }): JSX.Element => (
  <>
    {stars.map((star, i) => (
      <circle
        key={i}
        cx={`${star.cx}%`}
        cy={`${star.cy}%`}
        r={star.r}
        fill={star.fill}
        opacity={star.opacity}
      />
    ))}
  </>
)

const Cloud = ({ seed }: { seed: number }): JSX.Element => (
  <svg viewBox='-60 -70 300 150' width='300' height='150'>
    <g transform={`rotate(${(seed - 0.5) * 6})`} fill='url(#cloud-grad)'>
      <circle cx={60 + seed * 30} cy={0} r={18 + seed * 16} />
      <circle cx={55 - seed * 10} cy={-6} r={26 - seed * 12} />
      <circle cx={145 - seed * 20} cy={3} r={18 + seed * 4} />
      <circle cx={95} cy={12} r={14} />
      <circle cx={28} cy={12} r={12} />
    </g>
  </svg>
)

function ThemeCelestial({
  isDarkMode,
  cloudCount = 28,
}: ThemeCelestialProps): JSX.Element {
  const skyRef = useRef<HTMLDivElement | null>(null)
  const [inView, setInView] = useState(true)

  // Nobody sees the sky from further down the page: it rests there
  useEffect(() => {
    const sky = skyRef.current
    if (!sky) return
    const observer = new IntersectionObserver((entries) => {
      setInView(entries.some((entry) => entry.isIntersecting))
    })
    observer.observe(sky)
    return () => observer.disconnect()
  }, [])

  const clouds = useMemo(() => {
    const way = window.innerWidth + CLOUD_MARGIN * 2
    return Array.from({ length: cloudCount }, (_, id) => {
      const layer = Math.random() < 0.5 ? 0.6 : 1 // deeper layer moves a bit slower
      const duration = way / ((Math.random() * 25 + 5) * layer)
      return {
        id,
        seed: Math.random(),
        style: {
          top: `${Math.random() * 43 + 28}%`,
          opacity: Math.random() * 0.4 + 0.35,
          scale: String(Math.random() * 0.9 + 0.5),
          animationDuration: `${duration}s, ${7 + Math.random() * 20}s`,
          animationDelay: `${-Math.random() * duration}s, ${-Math.random() * 20}s`,
        },
      }
    })
  }, [cloudCount])

  return (
    <div
      ref={skyRef}
      aria-hidden='true'
      className={`sky ${isDarkMode ? 'sky-night' : 'sky-day'} ${inView ? '' : 'sky-resting'}`}
    >
      <div className='sky-ground' />
      <svg className='sky-stars'>
        <defs>
          <linearGradient id='cloud-grad' x1='0' x2='1' y1='0' y2='1'>
            <stop offset='0%' stopColor='white' stopOpacity='0.95' />
            <stop offset='60%' stopColor='white' stopOpacity='0.8' />
            <stop offset='100%' stopColor='white' stopOpacity='0.55' />
          </linearGradient>
        </defs>
        <Stars stars={milkyWay} />
      </svg>
      {starLayers.map((stars, i) => (
        <div key={i} className='sky-stars'>
          <svg
            className='sky-twinkle'
            style={{
              animationDuration: `${6 + i * 1.9}s`,
              animationDelay: `${-i * 2.3}s`,
            }}
          >
            <Stars stars={stars} />
          </svg>
        </div>
      ))}
      {clouds.slice(0, isDarkMode ? NIGHT_CLOUDS : clouds.length).map((c) => (
        <div key={c.id} className='sky-cloud' style={c.style}>
          <Cloud seed={c.seed} />
        </div>
      ))}
    </div>
  )
}

export default memo(ThemeCelestial)
