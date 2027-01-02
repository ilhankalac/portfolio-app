/**
 * Searches the prebuilt index in the browser. Keyword results are available as soon
 * as the index loads; the ranking by meaning takes over once the model is ready.
 */
export type SearchModelStatus = 'idle' | 'loading' | 'ready' | 'failed'

export function useSiteSearch(query: Ref<string>, scope: Ref<SearchScope>) {
  // One index per scope; the other one is only downloaded when this one has no answer.
  const indexes = shallowRef<Partial<Record<SearchScope, { passages: SearchPassage[], vectors: Int8Array }>>>({})
  const failed = ref<Partial<Record<SearchScope, boolean>>>({})
  const indexFailed = computed(() => !!failed.value[scope.value])
  const other = computed<SearchScope>(() => (scope.value === 'work' ? 'beyond' : 'work'))
  const status = ref<SearchModelStatus>('idle')
  const progress = ref(0)
  /** Time the last query took on this device, model included. */
  const duration = ref<number>()
  const queryVector = shallowRef<{ query: string, vector: Float32Array }>()

  let worker: Worker | undefined
  let requestId = 0
  let sentAt = 0
  let sentQuery = ''
  // Every build gets its own address, so a cached index never outlives the build it came from.
  const { buildId } = useRuntimeConfig().app
  const loadingIndexes = new Set<SearchScope>()

  const loadIndex = async (area = scope.value) => {
    if (indexes.value[area] || loadingIndexes.has(area)) return
    loadingIndexes.add(area)
    failed.value = { ...failed.value, [area]: false }
    try {
      const data = await $fetch<SearchIndex>(`/search-index-${area}.json`, { query: { v: buildId } })
      indexes.value = { ...indexes.value, [area]: { passages: data.passages, vectors: decodeVectors(data.vectors) } }
    } catch {
      failed.value = { ...failed.value, [area]: true }
    } finally {
      loadingIndexes.delete(area)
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
    const index = indexes.value[area]
    if (!index || !text) return []
    const { passages, vectors } = index
    if (status.value !== 'ready') return searchPassages({ query: text, scope: area, passages })
    // Keep the last results on screen for the moment the new query is being embedded.
    if (!queryVector.value) return previous
    return searchPassages({ query: queryVector.value.query, scope: area, passages, vectors, queryVector: queryVector.value.vector })
  }

  const hits = computed<SearchHit[]>(previous => searchIn(scope.value, previous))

  /** The results on screen are not yet those of the typed query. */
  const searching = computed(() =>
    !indexes.value[scope.value] || (status.value === 'ready' && queryVector.value?.query !== query.value.trim()))

  const empty = computed(() => !!query.value.trim() && !indexFailed.value && !searching.value && !hits.value.length)
  watch(empty, isEmpty => isEmpty && loadIndex(other.value))

  const pending = computed(() =>
    !!query.value.trim() && !indexFailed.value
    && (searching.value || (empty.value && !indexes.value[other.value] && !failed.value[other.value])))

  const explanation = computed(() => {
    // Explains the results on screen, not the query still being embedded.
    const answered = status.value === 'ready' ? queryVector.value?.query : query.value.trim()
    if (!answered || !indexes.value[scope.value]) return
    const { work, beyond } = indexes.value
    return explainSearch(answered, scope.value, { work: work?.passages, beyond: beyond?.passages }, hits.value)
  })

  /** Whether the other scope has results that also share the query's words: by meaning alone, some film resembles almost anything. */
  const foundElsewhere = computed(() => {
    const index = indexes.value[other.value]
    return !!index && empty.value
      && searchPassages({ query: query.value, scope: other.value, passages: index.passages, limit: 1 }).length > 0
      && searchIn(other.value).length > 0
  })

  onUnmounted(() => {
    clearTimeout(timer)
    worker?.terminate()
  })

  return { hits, explanation, foundElsewhere, status, progress, duration, pending, indexFailed, loadIndex, loadModel }
}
