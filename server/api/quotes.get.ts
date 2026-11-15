import { ref, get } from 'firebase/database'
import type { IQuote } from '~/types/models'

export default defineEventHandler(async (): Promise<IQuote[]> => {
  const snapshot = await get(ref(getFirebaseDb(), 'blog/favorite-quotes'))
  const data = snapshot.val() as Record<string, Omit<IQuote, 'key'>> | null
  if (!data) return []

  // Newest first — Firebase push keys are chronological.
  return Object.keys(data)
    .map(key => ({ ...data[key], key } as IQuote))
    .reverse()
})
