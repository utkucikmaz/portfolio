import type { Words } from './language'

/** Turn this on the day the app is in the store: the note becomes the link. */
const IN_THE_STORE = false
const STORE = 'https://apps.apple.com/app/id6846443739'

const Apple = () => (
  <svg viewBox='0 0 24 24' aria-hidden='true'>
    <path d='M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09ZM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25Z' />
  </svg>
)

export default function Get({ words }: { words: Words }) {
  return IN_THE_STORE ? (
    <a className='get' href={STORE}>
      <Apple />
      {words.get}
    </a>
  ) : (
    <p className='get get-soon'>
      <Apple />
      {words.soon}
    </p>
  )
}
