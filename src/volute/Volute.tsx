import { useEffect, useState } from 'react'
import Defter, { Quotation } from './Defter'
import Get from './Get'
import Stage from './Stage'
import Thread from './Thread'
import {
  isRightToLeft,
  LANGUAGES,
  loadWords,
  remember,
  type Words,
} from './language'

const Point = ({ of }: { of: [string, string] | undefined }) =>
  of ? (
    <p className='point'>
      <strong>{of[0]}</strong> {of[1]}
    </p>
  ) : null

const Head = ({ lines }: { lines: string[] | undefined }) => (
  <h2>{lines?.map((line) => <span key={line}>{line} </span>)}</h2>
)

/** From the app's own pages: the real sizes against each other are another matter. */
const BODIES: [string, number, number][] = [
  ['sun', 640, 640],
  ['jupiter', 640, 640],
  ['saturn', 1200, 696],
  ['mars', 640, 640],
  ['moon', 760, 760],
  ['webb', 640, 397],
  ['halley', 900, 658],
]

interface Props {
  firstLang: string
  firstWords: Words
}

export default function Volute({ firstLang, firstWords }: Props) {
  const [{ lang, words }, show] = useState({
    lang: firstLang,
    words: firstWords,
  })

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = isRightToLeft(lang) ? 'rtl' : 'ltr'
    document.title = `Volute · ${words.heads[0]?.join(' ') ?? ''}`
  }, [lang, words])

  const choose = (next: string) => {
    void loadWords(next).then((found) => {
      remember(next)
      // An address that asks for a language would win over the choice.
      if (location.search) history.replaceState(null, '', location.pathname)
      show({ lang: next, words: found })
    })
  }

  const shot = (name: string, width: number, height: number) => (
    <img
      src={`/volute/shots/${lang}/${name}.webp`}
      width={width}
      height={height}
      alt=''
      loading='lazy'
      decoding='async'
    />
  )
  const { see, plan, sky, day, heads, label } = words

  return (
    <>
      <header className='bar'>
        <a className='brand' href='/volute/'>
          <img src='/volute/img/icon.png' width='34' height='34' alt='' />
          Volute
        </a>
        <label className='tongue'>
          <svg viewBox='0 0 24 24' aria-hidden='true'>
            <circle cx='12' cy='12' r='9' />
            <path d='M3 12h18M12 3c5 5.5 5 12.5 0 18M12 3c-5 5.5-5 12.5 0 18' />
          </svg>
          <select
            aria-label='Language'
            value={lang}
            onChange={(e) => choose(e.target.value)}
          >
            {Object.entries(LANGUAGES).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </header>

      <main>
        <Stage words={words} lang={lang} />

        <div className='chapters'>
          <Thread key={lang} />

          <section className='chapter relative' data-thread>
            <div className='tell'>
              <h2>{see[1]?.[0]}</h2>
              <p>{see[1]?.[1]}</p>
              <Point of={see[2]} />
            </div>
            <div className='glow'>{shot('life', 960, 1147)}</div>
          </section>

          <section className='chapter night' data-thread>
            <div className='orion'>{shot('orion', 960, 1794)}</div>
            <div className='tell'>
              <Head lines={heads[2]} />
              <p>{words.subs[2]}</p>
              <Point of={sky[0]} />
              <Point of={sky[1]} />
              <Point of={sky[2]} />
            </div>
          </section>

          <section className='chapter heavens' data-thread>
            <div className='tell'>
              <h2>{words.skyBook.summary}</h2>
              {words.skyBook.blocks.map((block) =>
                block[0] === 't' ? <p key={block[1]}>{block[1]}</p> : null
              )}
            </div>
            <div className='bodies' aria-hidden='true'>
              {BODIES.map(([name, width, height]) => (
                <img
                  key={name}
                  className={name}
                  src={`/volute/img/${name}.webp`}
                  width={width}
                  height={height}
                  alt=''
                  loading='lazy'
                  decoding='async'
                />
              ))}
            </div>
            <div className='rest'>
              {words.skyBook.blocks.map((block) =>
                block[0] === 'p' ? (
                  <Point key={block[1]} of={[block[1], block[2]]} />
                ) : null
              )}
            </div>
          </section>

          <section className='chapter orbit' data-thread>
            <div className='tell'>
              <Head lines={heads[1]} />
              <Point of={sky[3]} />
            </div>
            <div className='glow'>{shot('orbit', 960, 1460)}</div>
          </section>

          <section className='chapter birth' data-thread>
            <div className='glow'>{shot('birth', 960, 939)}</div>
            <div className='tell'>
              <Head lines={heads[4]} />
              <p>{sky[4]?.[1]}</p>
              {words.astrologyBook.blocks.map((block) =>
                block[0] === 'p' ? (
                  <Point key={block[1]} of={[block[1], block[2]]} />
                ) : null
              )}
              <Quotation of={words.astrologyBook.blocks[0]} />
            </div>
          </section>

          <section className='chapter fern' data-thread>
            <div className='glow'>{shot('fern', 960, 1168)}</div>
            <div className='tell'>
              <Head lines={heads[7]} />
              <p>{plan[4]?.[1]}</p>
            </div>
          </section>

          <section className='chapter plans' data-thread>
            <div className='tell'>
              <h2>{plan[1]?.[0]}</h2>
              <p>{plan[1]?.[1]}</p>
              <Point of={see[3]} />
              <Point of={plan[2]} />
              <Point of={plan[3]} />
            </div>
            <div className='phone'>{shot('calendar', 640, 1391)}</div>
          </section>

          <section className='chapter wrist' data-thread>
            <div className='tell'>
              <h2>{day[2]?.[0]}</h2>
              <p>{day[2]?.[1]}</p>
            </div>
            <div
              className='watches'
              tabIndex={0}
              role='group'
              aria-label='Apple Watch'
            >
              {[1, 2, 6, 4, 5].map((n) => (
                <div className='watch' key={n}>
                  {shot(`watch-${n}`, 416, 496)}
                </div>
              ))}
            </div>
            <div className='rest'>
              <Point of={day[0]} />
              <Point of={day[1]} />
              <Point of={day[3]} />
            </div>
          </section>

          <section className='chapter why' data-thread>
            <h2>{words.why[0]}</h2>
            <p>{words.why[1]}</p>
          </section>

          <Defter lang={lang} />

          <section className='chapter close'>
            <div className='coil' data-coil />
            <Head lines={heads[6]} />
            <p>{words.yours}</p>
            <Get words={words} />
          </section>
        </div>
      </main>

      <footer className='foot'>
        <a href='/volute/privacy.html'>{label.privacy}</a>
        <a href='/volute/support.html'>{label.support}</a>
        <a href='https://utkucikmaz.com'>Utku Cikmaz</a>
      </footer>
    </>
  )
}
