/** Runs the embedding model off the main thread, so typing stays smooth while it loads. */
import { env, pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers'
import { SEARCH_MODEL, SEARCH_MODEL_REVISION } from '../../shared/utils/search'

// Otherwise the library first looks for the model on this site.
env.allowLocalModels = false

let extractor: Promise<FeatureExtractionPipeline> | undefined

const load = () => {
  extractor ??= pipeline('feature-extraction', SEARCH_MODEL, {
    revision: SEARCH_MODEL_REVISION,
    dtype: 'q8',
    device: 'wasm',
    progress_callback: (info) => {
      if (info.status === 'progress' && info.file.endsWith('.onnx')) self.postMessage({ type: 'progress', progress: info.progress })
    },
  })
  return extractor
}

self.onmessage = async ({ data }: MessageEvent<{ id: number, query?: string }>) => {
  try {
    const model = await load()
    if (data.query === undefined) return self.postMessage({ type: 'ready' })
    const output = await model(data.query, { pooling: 'mean', normalize: true })
    self.postMessage({ type: 'vector', id: data.id, vector: output.data })
  } catch (error) {
    self.postMessage({ type: 'error', message: String(error) })
  }
}
