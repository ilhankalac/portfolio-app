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
  ('a an and any are as at be been but by can could did do does ever for from had has have he her him his how i ilhan in into is it its '
    + 'kalač kalac me my of on or our she so some something that the their them they this to was we were what when where which who why will '
    + 'with work worked working would you your about experience').split(' '),
)

/** Lowercase words with a light plural trim, so "payments" also finds "payment". */
export function searchWords(text: string): string[] {
  const words = text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu) ?? []
  return words.filter(word => !STOP_WORDS.has(word)).map(word => (word.length > 4 ? word.replace(/s$/, '') : word))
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

  const ranked = hits.filter(hit => hit.passage.scope === scope).sort((a, b) => b.score - a.score)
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

export const slugify = (value = '') =>
  value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
