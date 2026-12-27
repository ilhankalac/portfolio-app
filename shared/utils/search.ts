/**
 * Site search, shared by the build (which embeds the content) and the browser
 * (which embeds only the visitor's query and ranks the passages locally).
 */

/** Both sides must use the same model, or their vectors are not comparable. */
export const SEARCH_MODEL = 'Xenova/all-MiniLM-L6-v2'
export const SEARCH_MODEL_REVISION = '751bff37182d3f1213fa05d7196b954e230abad9'
export const SEARCH_DIMENSIONS = 384

export type SearchScope = 'work' | 'beyond'

export interface SearchPassage {
  scope: SearchScope
  /** Where it comes from, e.g. "Experience" or "Quote". */
  kind: string
  title: string
  /** Second line under the title, e.g. a project name or an author. */
  context?: string
  text: string
  url: string
  /** Period of a job, e.g. "Feb 2021 - Jan 2026". */
  date?: string
}

export interface SearchIndex {
  passages: SearchPassage[]
  /** Unit vectors as int8, one row per passage, base64-encoded. */
  vectors: string
}

export interface SearchHit {
  passage: SearchPassage
  score: number
}

const STOP_WORDS = new Set(
  ('a an and any are as at be been but by can could did do does ever for from had has have he her him his how i ilhan in into is it its know knows '
    + 'kalač kalac me my of on or our she so some something that the their them they this to was we were what when where which who why will '
    + 'with work worked working would you your about experience').split(' '),
)

/** Lowercase words with a light plural trim, so "payments" also finds "payment". */
export function searchWords(text: string): string[] {
  const words = text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu) ?? []
  return words.filter(word => !STOP_WORDS.has(word))
    .map(word => (word.length > 4 ? word.replace(/s$/, '') : word))
    .map(word => (word === 'movie' ? 'film' : word))
}

/** Plurals only: "Road Trip" and "F1 the Movie" are titles, "trips" and "movies" ask for a list. */
const KINDS_ASKED_FOR: [RegExp, string][] = [
  [/\b(films|movies)\b/i, 'Film'],
  [/\bbooks\b/i, 'Book'],
  [/\bsongs\b/i, 'Song'],
  [/\bquotes\b/i, 'Quote'],
  [/\b(trips|travels|countries)\b/i, 'Travel'],
]

/** "movies from 2024" asks for films, and for that year; ranking by meaning alone understands neither. */
function askedFor(query: string, scope: SearchScope, passages: SearchPassage[]): (passage: SearchPassage) => boolean {
  if (scope === 'work') return () => true
  const kinds = KINDS_ASKED_FOR.filter(([pattern]) => pattern.test(query)).map(([, kind]) => kind)
  const ofKind = (passage: SearchPassage) => !kinds.length || kinds.includes(passage.kind)
  const year = query.match(/\b(?:19|20)\d{2}\b/)?.[0]
  // A film's synopsis can mention any year; the one it was made in is in its context.
  const yearText = (passage: SearchPassage) => (passage.kind === 'Film' ? `${passage.title} ${passage.context}` : passageText(passage))
  const ofYear = (passage: SearchPassage) => !year || yearText(passage).includes(year)
  // A year nothing has would hide every result.
  return passages.some(passage => ofKind(passage) && ofYear(passage)) ? passage => ofKind(passage) && ofYear(passage) : ofKind
}

/** Entries people look up by title, author or director, so the model reads those too. */
const TITLE_KINDS = ['Film', 'Book', 'Song', 'Travel']

/** What the model reads. Other passages speak for themselves; names in front only blur their meaning. */
export const embeddingText = (passage: SearchPassage) =>
  passage.text && !TITLE_KINDS.includes(passage.kind) ? passage.text : passageText(passage)

/** Everything a visitor can see of a passage; this is what the keyword search matches. */
export const passageText = (passage: SearchPassage) =>
  [passage.title, passage.context, passage.text].filter(Boolean).join('. ')

/** Share of the query's words found in each passage, weighted so rare words count more. */
export function keywordScores(query: string, passages: SearchPassage[]): number[] {
  const wanted = [...new Set(searchWords(query))]
  if (!wanted.length) return passages.map(() => 0)
  const bags = passages.map(passage => new Set(searchWords(`${passage.kind} ${passageText(passage)}`)))
  const weights = wanted.map((word) => {
    const count = bags.filter(bag => bag.has(word)).length
    return Math.log(1 + passages.length / (1 + count))
  })
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  return bags.map(bag => wanted.reduce((sum, word, i) => sum + (bag.has(word) ? weights[i]! : 0), 0) / total)
}

export function encodeVectors(vectors: number[][]): string {
  const bytes = Int8Array.from(vectors.flat(), value => Math.round(value * 127))
  let binary = ''
  for (const byte of new Uint8Array(bytes.buffer)) binary += String.fromCharCode(byte)
  return btoa(binary)
}

export function decodeVectors(encoded: string): Int8Array {
  const binary = atob(encoded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Int8Array(bytes.buffer)
}

/** Exact words nudge the ranking, so names like "Protomaps" or a film director are found when typed. */
const KEYWORD_WEIGHT = 0.35
/** Below this the passage is not related enough to show. */
const MIN_SCORE: Record<SearchScope, number> = { work: 0.3, beyond: 0.25 }
const MIN_KEYWORD_SCORE = 0.25
/** Results far weaker than the best one are noise next to it, unless they are good in their own right. */
const MIN_SHARE_OF_BEST = 0.65
const GOOD_SCORE = 0.4
/** At most this many passages per title, so one job cannot fill the page. */
const MAX_PER_TITLE = 3

export interface SearchOptions {
  query: string
  scope: SearchScope
  /** All passages of that scope. */
  passages: SearchPassage[]
  /** Leave both out for a keyword-only search. */
  vectors?: Int8Array
  queryVector?: ArrayLike<number>
  limit?: number
}

export function searchPassages({ query, scope, passages, vectors, queryVector, limit = 8 }: SearchOptions): SearchHit[] {
  const semantic = vectors && queryVector
  const keywords = keywordScores(query, passages)

  const hits = passages.map((passage, row) => {
    if (!semantic) return { passage, score: keywords[row]! }
    let similarity = 0
    const offset = row * SEARCH_DIMENSIONS
    for (let i = 0; i < SEARCH_DIMENSIONS; i++) similarity += vectors[offset + i]! * queryVector[i]!
    return { passage, score: similarity / 127 + KEYWORD_WEIGHT * keywords[row]! }
  })

  const wanted = askedFor(query, scope, passages)
  const ranked = hits.filter(hit => wanted(hit.passage)).sort((a, b) => b.score - a.score)
  const cutoff = Math.max(semantic ? MIN_SCORE[scope] : MIN_KEYWORD_SCORE, Math.min(GOOD_SCORE, (ranked[0]?.score ?? 0) * MIN_SHARE_OF_BEST))

  const perTitle = new Map<string, number>()
  return ranked
    .filter(hit => hit.score >= cutoff)
    .filter(({ passage }) => {
      const key = `${passage.kind}:${passage.title}`
      const count = (perTitle.get(key) ?? 0) + 1
      perTitle.set(key, count)
      return count <= MAX_PER_TITLE
    })
    .slice(0, limit)
}

/** Words that say what kind of thing is asked for, not whose it is: "books by Dostoevsky". */
const PERSON_QUERY_FILLER = new Set('book film movie read reading seen watched author director writer directed written wrote'.split(' '))

const list = (items: string[]) => new Intl.ListFormat('en').format(items)

/** "I read 12 books by …": what the site knows about the one author or director the query names. */
function explainPerson(query: string, passages: SearchPassage[]): string | undefined {
  const wanted = searchWords(query).filter(word => !PERSON_QUERY_FILLER.has(word))
  if (!wanted.length) return
  const isWanted = (name: string) => {
    const words = searchWords(name)
    return wanted.every(word => words.includes(word))
  }
  // A film's context is "Director, Director · 1975", a book's is its author.
  const namesOf = (passage: SearchPassage) => (passage.context ?? '').replace(/ · \d{4}$/, '').split(', ')
  const matches = passages.filter(({ kind }) => kind === 'Book' || kind === 'Film')
    .flatMap(passage => namesOf(passage).filter(isWanted).map(name => ({ passage, name })))
  const names = new Set(matches.map(({ name }) => name))
  if (names.size !== 1) return
  const [name] = names

  const books = matches.map(({ passage }) => passage).filter(({ kind }) => kind === 'Book')
  const films = matches.map(({ passage }) => passage).filter(({ kind }) => kind === 'Film')
  // Volumes and rereadings are separate entries, but one book.
  const titles = [...new Set(books.map(({ title }) => title.replace(/, Vol\. .*$/, '')))]
  const years = books.flatMap(({ text }) => text.match(/Finished in (\d{4})/)?.[1] ?? []).sort()
  const [first, last] = [years[0], years.at(-1)]
  const when = !first ? '' : first === last ? ` in ${first}` : ` between ${first} and ${last}`

  return [
    titles.length && `I read ${titles.length === 1 ? titles[0] : `${titles.length} books`} by ${name}${when}.`,
    films.length && `I have seen ${films.length === 1 ? films[0]!.title : `${films.length} films`} directed by ${name}.`,
  ].filter(Boolean).join(' ')
}

/** "This comes up in my work at …": the jobs and side projects whose text has every word of the query. */
function explainWork(query: string, passages: SearchPassage[]): string | undefined {
  const scores = keywordScores(query, passages)
  const exact = passages.filter((passage, i) => scores[i]! > 0.999)
  if (!exact.length) return 'Nothing here uses exactly these words. These are the closest in meaning.'
  // The CV and the Now page name the company inside their title or context.
  const mentions = exact.filter(({ kind }) => ['Experience', 'CV', 'Now'].includes(kind))
    .map(({ title, context }) => `${title} ${context ?? ''}`)
  const jobs = new Set(passages.filter(({ kind, title }) => kind === 'Experience' && title && mentions.some(text => text.includes(title)))
    .map(({ title, date }) => (date ? `${title} (${date.replace(' - ', ' – ')})` : title)))
  const projects = new Set(exact.filter(({ kind }) => kind === 'Side project').map(({ title }) => title))
  const places = [
    jobs.size && `in my work at ${list([...jobs].reverse())}`,
    projects.size && `in my side project${projects.size > 1 ? 's' : ''} ${list([...projects])}`,
  ].filter(Boolean)
  return places.length ? `This comes up ${places.join(', and ')}.` : undefined
}

/** One sentence about the results, put together from the site's own data, so it cannot claim anything else. */
export function explainSearch(query: string, scope: SearchScope, passages: Partial<Record<SearchScope, SearchPassage[]>>, hits: SearchHit[]): string | undefined {
  if (scope === 'work' && hits.length) return explainWork(query, passages.work ?? [])
  return explainPerson(query, passages.beyond ?? [])
}

export const slugify = (value = '') =>
  value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
