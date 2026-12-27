/**
 * Searches the prebuilt index in the browser. Keyword results are available as soon
 * as the index loads; the ranking by meaning takes over once the model is ready.
 */
export type SearchModelStatus = 'idle' | 'loading' | 'ready' | 'failed'

export function useSiteSearch(query: Ref<string>, scope: Ref<SearchScope>) {
  const index = shallowRef<{ passages: SearchPassage[], vectors: Int8Array }>()
  const indexFailed = ref(false)
  const status = ref<SearchModelStatus>('idle')
  const progress = ref(0)
  /** Time the last query took on this device, model included. */
  const duration = ref<number>()
  const queryVector = shallowRef<{ query: string, vector: Float32Array }>()

  let worker: Worker | undefined
  let requestId = 0
  let sentAt = 0
  let sentQuery = ''
  let loadingIndex = false

  const loadIndex = async () => {
    if (index.value || loadingIndex) return
    loadingIndex = true
    indexFailed.value = false
    try {
      const data = await $fetch<SearchIndex>('/search-index.json')
      index.value = { passages: data.passages, vectors: decodeVectors(data.vectors) }
    } catch {
      indexFailed.value = true
    } finally {
      loadingIndex = false
    }
  }

  const fail = () => {
    status.value = 'failed'
    worker?.terminate()
    worker = undefined
  }

  const loadModel = () => {
    if (status.value === 'loading' || status.value === 'ready') return
    status.value = 'loading'
    progress.value = 0
    worker = new Worker(new URL('../workers/search.worker.ts', import.meta.url), { type: 'module' })
    worker.onerror = fail
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') progress.value = Math.round(data.progress)
      else if (data.type === 'error') fail()
      else if (data.type === 'ready') {
        status.value = 'ready'
        embedQuery()
      }
      // Answers to queries that were typed over are dropped.
      else if (data.type === 'vector' && data.id === requestId) {
        duration.value = Math.round(performance.now() - sentAt)
        queryVector.value = { query: sentQuery, vector: data.vector }
      }
    }
    worker.postMessage({ id: 0 })
  }

  const embedQuery = () => {
    const text = query.value.trim()
    if (status.value !== 'ready' || !text || text === sentQuery) return
    sentQuery = text
    sentAt = performance.now()
    worker?.postMessage({ id: ++requestId, query: text })
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  watch(query, () => {
    clearTimeout(timer)
    timer = setTimeout(embedQuery, 150)
  })

  const searchIn = (area: SearchScope, previous: SearchHit[] = []) => {
    const text = query.value.trim()
    if (!index.value || !text) return []
    const { passages, vectors } = index.value
    if (status.value !== 'ready') return searchPassages({ query: text, scope: area, passages })
    // Keep the last results on screen for the moment the new query is being embedded.
    if (!queryVector.value) return previous
    return searchPassages({ query: queryVector.value.query, scope: area, passages, vectors, queryVector: queryVector.value.vector })
  }

  const hits = computed<SearchHit[]>(previous => searchIn(scope.value, previous))

  const explanation = computed(() => {
    if (!index.value) return
    // Explains the results on screen, not the query still being embedded.
    const answered = status.value === 'ready' ? queryVector.value?.query : query.value.trim()
    return answered && explainSearch(answered, scope.value, index.value.passages, hits.value)
  })

  /** Whether the other scope has results that also share the query's words: by meaning alone, some film resembles almost anything. */
  const foundElsewhere = computed(() => {
    if (!index.value || hits.value.length) return false
    const other = scope.value === 'work' ? 'beyond' : 'work'
    return searchPassages({ query: query.value, scope: other, passages: index.value.passages, limit: 1 }).length > 0
      && searchIn(other).length > 0
  })

  const pending = computed(() =>
    !!query.value.trim() && !indexFailed.value
    && (!index.value || (status.value === 'ready' && queryVector.value?.query !== query.value.trim())))

  onUnmounted(() => {
    clearTimeout(timer)
    worker?.terminate()
  })

  return { hits, explanation, foundElsewhere, status, progress, duration, pending, indexFailed, loadIndex, loadModel }
}
