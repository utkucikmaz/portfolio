/** t: text, h: heading, p: a point and what lies behind it, q: a quotation, its source, its original. */
export type Block =
  | ['t', string]
  | ['h', string]
  | ['p', string, string]
  | ['q', string, string, string]

export interface Topic {
  id: string
  title: string
  summary: string
  blocks: Block[]
}

export interface Notebook {
  title: string
  motto: string
  how: string
  parts: { title: string; topics: Topic[] }[]
}

export interface Words {
  skyBook: Topic
  astrologyBook: Topic
  lead: string
  intro: string
  see: [string, string][]
  plan: [string, string][]
  sky: [string, string][]
  day: [string, string][]
  why: [string, string]
  yours: string
  ask: string
  heads: string[][]
  subs: string[]
  sentence: string
  soon: string
  get: string
  label: Record<
    'day' | 'week' | 'month' | 'year' | 'life' | 'now' | 'support' | 'privacy',
    string
  >
}

/** As they call themselves, in the order of the privacy and support pages. */
export const LANGUAGES: Record<string, string> = {
  en: 'English',
  tr: 'Türkçe',
  de: 'Deutsch',
  fr: 'Français',
  es: 'Español',
  it: 'Italiano',
  pt: 'Português',
  ca: 'Català',
  nl: 'Nederlands',
  sv: 'Svenska',
  nb: 'Norsk',
  da: 'Dansk',
  pl: 'Polski',
  ru: 'Русский',
  ar: 'العربية',
  he: 'עברית',
  ja: '日本語',
  ko: '한국어',
  'zh-Hans': '简体中文',
  'zh-Hant': '繁體中文',
  th: 'ไทย',
  id: 'Bahasa Indonesia',
}

const files = import.meta.glob<{ default: unknown }>('./content/*.json')

export async function loadWords(lang: string): Promise<Words> {
  const file = files[`./content/${lang}.json`]
  if (!file) throw new Error(`No words in ${lang}`)
  return (await file()).default as Words
}

const books = import.meta.glob<{ default: unknown }>('./notebook/*.json')

export async function loadNotebook(lang: string): Promise<Notebook> {
  const file = books[`./notebook/${lang}.json`]
  if (!file) throw new Error(`No notebook in ${lang}`)
  return (await file()).default as Notebook
}

/** "pt-BR" → "pt", "zh-TW" → "zh-Hant", "no" → "nb"; as in site.js. */
function known(tag: string | null | undefined): string | null {
  if (!tag) return null
  const parts = tag.toLowerCase().split('-')
  const first = parts[0] ?? ''
  const same: Record<string, string> = {
    no: 'nb',
    nn: 'nb',
    iw: 'he',
    in: 'id',
  }
  let code = same[first] ?? first
  if (code === 'zh')
    code = parts.some((p) => ['hant', 'tw', 'hk', 'mo'].includes(p))
      ? 'zh-Hant'
      : 'zh-Hans'
  return code in LANGUAGES ? code : null
}

// The privacy and support pages read the same key, so a choice holds on all three.
const KEY = 'spiral.lang'

export function firstLanguage(): string {
  let saved: string | null = null
  try {
    saved = localStorage.getItem(KEY)
  } catch {
    /* private window */
  }
  const asked = new URLSearchParams(location.search).get('lang')
  for (const tag of [asked, saved, ...navigator.languages]) {
    const lang = known(tag)
    if (lang) return lang
  }
  return 'en'
}

export function remember(lang: string) {
  try {
    localStorage.setItem(KEY, lang)
  } catch {
    /* private window */
  }
}

export const isRightToLeft = (lang: string) => lang === 'ar' || lang === 'he'
