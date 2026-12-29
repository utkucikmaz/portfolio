import { useEffect, useState } from 'react'
import { loadNotebook, type Block, type Notebook } from './language'

const NUMERALS = 'I II III IV V VI VII VIII IX X XI XII XIII XIV'.split(' ')

export function Quotation({ of }: { of: Block | undefined }) {
  if (of?.[0] !== 'q') return null
  const [, text, source, original] = of
  return (
    <figure className='quotation'>
      <blockquote>{text}</blockquote>
      <figcaption>
        {original !== text && <span dir='auto'>{original}</span>}
        <cite>{source}</cite>
      </figcaption>
    </figure>
  )
}

function Leaf({ block }: { block: Block }) {
  if (block[0] === 'q') return <Quotation of={block} />
  if (block[0] === 'h') return <h4>{block[1]}</h4>
  if (block[0] === 't') return <p>{block[1]}</p>
  return (
    <p className='point'>
      <strong>{block[1]}</strong> {block[2]}
    </p>
  )
}

/** Volute Defteri: the small book in the app's settings, whole. */
export default function Defter({ lang }: { lang: string }) {
  const [book, setBook] = useState<Notebook>()

  useEffect(() => {
    let wanted = true
    void loadNotebook(lang).then((found) => {
      if (wanted) setBook(found)
    })
    return () => {
      wanted = false
    }
  }, [lang])

  if (!book) return <section className='chapter defter' data-thread />
  let place = 0
  return (
    <section className='chapter defter' id='defter' data-thread>
      <div className='defter-head'>
        <h2>{book.title}</h2>
        <p className='motto'>{book.motto}</p>
        <p>{book.how}</p>
      </div>
      <div className='contents'>
        {book.parts.map((part) => (
          <div key={part.title}>
            <h3>{part.title}</h3>
            {part.topics.map((topic) => (
              <details key={topic.id} name='defter'>
                <summary>
                  <span className='numeral'>{NUMERALS[place++]}</span>
                  <span className='topic'>{topic.title}</span>
                  <span className='gist'>{topic.summary}</span>
                  <svg viewBox='0 0 24 24' aria-hidden='true'>
                    <path d='m6 9 6 6 6-6' />
                  </svg>
                </summary>
                <div className='leaf'>
                  {topic.blocks.map((block, i) => (
                    <Leaf key={i} block={block} />
                  ))}
                </div>
              </details>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
