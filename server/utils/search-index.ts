import type { H3Event } from 'h3'
import { searchQuestions } from '~/data/searchQuestions'

export interface SearchEvaluation {
  passages: number
  questions: {
    question: string
    expected: string
    /** 1-based position of the first right answer; null when it was not in the top 3. */
    semantic: number | null
    keyword: number | null
  }[]
}

let building: Promise<{ index: SearchIndex, evaluation: SearchEvaluation }> | undefined

/** Built once per process: the index and the evaluation routes share the result. */
export function getSearchIndex(event: H3Event) {
  building ??= buildSearchIndex(event).catch((error) => {
    building = undefined
    throw error
  })
  return building
}

async function buildSearchIndex(event: H3Event) {
  const passages = await collectPassages(event)

  // The model (23 MB) is downloaded on the first build and then cached in node_modules.
  const { pipeline } = await import('@huggingface/transformers')
  const extractor = await pipeline('feature-extraction', SEARCH_MODEL, { revision: SEARCH_MODEL_REVISION, dtype: 'q8' })
  const embed = async (texts: string[]) => {
    const rows: number[][] = []
    for (let i = 0; i < texts.length; i += 32) {
      const output = await extractor(texts.slice(i, i + 32), { pooling: 'mean', normalize: true })
      rows.push(...output.tolist())
    }
    return rows
  }

  const encoded = encodeVectors(await embed(passages.map(embeddingText)))
  const vectors = decodeVectors(encoded)

  const kinds = new Set(passages.map(passage => passage.kind))
  // A build without Firebase lacks some sources; their questions would fail for the wrong reason.
  const questions = searchQuestions.filter(({ expected }) => expected.kinds.some(kind => kinds.has(kind)))
  const queryVectors = await embed(questions.map(({ question }) => question))

  const evaluation: SearchEvaluation = {
    passages: passages.length,
    questions: questions.map(({ question, scope, expected }, i) => {
      const position = (queryVector?: number[]) => {
        const hits = searchPassages({ query: question, scope, passages, limit: 3, ...(queryVector && { vectors, queryVector }) })
        const found = hits.findIndex(({ passage }) =>
          expected.kinds.includes(passage.kind) && expected.match.test(passageText(passage)))
        return found < 0 ? null : found + 1
      }
      return { question, expected: expected.label, semantic: position(queryVectors[i]), keyword: position() }
    }),
  }

  return { index: { passages, vectors: encoded } satisfies SearchIndex, evaluation }
}
