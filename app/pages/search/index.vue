<template>
  <div>
    <div class="list-header">
      <span class="list-label">Search</span>
      <h1 class="list-title">Ask about my work</h1>
      <p class="list-subtitle">
        Type a question or paste a line from a job ad. A small AI model runs in your browser and finds
        the parts of this site that answer it. It understands English only.
        <NuxtLink to="/search/how-it-works" class="text-link">How it works</NuxtLink>
      </p>
    </div>

    <form role="search" class="field" @submit.prevent>
      <UIcon name="i-mdi-magnify" class="field-icon" />
      <input
        v-model="query"
        type="search"
        aria-label="Search the site"
        placeholder="Has he worked on payments?"
        autocomplete="off"
        maxlength="600"
        @focus="loadIndex()"
      >
    </form>

    <div class="controls">
      <div class="scopes" role="group" aria-label="What to search">
        <button
          v-for="option in scopes"
          :key="option.id"
          type="button"
          class="scope"
          :class="{ 'scope--active': scope === option.id }"
          :aria-pressed="scope === option.id"
          @click="scope = option.id"
        >
          {{ option.label }}
        </button>
      </div>

      <p v-if="trimmed" class="model" aria-live="polite">
        <template v-if="status === 'loading'">Matching words while the AI model loads{{ progress ? ` (${progress}%)` : '' }}</template>
        <template v-else-if="status === 'ready'">Matching by meaning{{ duration === undefined ? '' : ` · ${duration} ms on your device` }}</template>
        <template v-else-if="status === 'failed'">
          The AI model did not load, so this matches words only.
          <button type="button" class="text-link" @click="loadModel">Try again</button>
        </template>
        <template v-else>
          Matching words only.
          <button type="button" class="text-link" @click="loadModel">Load the AI model (about 28 MB)</button>
        </template>
      </p>
    </div>

    <div v-if="!trimmed" class="examples">
      <h2 class="examples-title">Try one of these</h2>
      <button v-for="example in examples[scope]" :key="example" type="button" class="example" @click="query = example">
        {{ example }}
        <UIcon name="i-mdi-arrow-right" />
      </button>
    </div>

    <p v-else-if="indexFailed" class="message">
      The search data did not load.
      <button type="button" class="text-link" @click="loadIndex()">Try again</button>
    </p>

    <template v-else>
      <p v-if="explanation" class="explanation">{{ explanation }}</p>
      <ol v-if="hits.length" class="results">
        <li v-for="{ passage } in hits" :key="`${passage.kind}:${passage.title}:${passage.text}`">
          <component
            :is="passage.url.endsWith('.pdf') ? 'a' : NuxtLink"
            v-bind="passage.url.endsWith('.pdf') ? { href: passage.url, target: '_blank', rel: 'noopener' } : { to: passage.url }"
            class="result"
          >
            <span class="kind">{{ passage.kind }}</span>
            <span class="body">
              <span class="title">{{ passage.title }}</span>
              <span v-if="passage.context" class="context">{{ passage.context }}</span>
              <span v-if="passage.text" class="text">{{ passage.text }}</span>
            </span>
          </component>
        </li>
      </ol>
      <p v-else-if="pending" class="message" role="status">Searching…</p>
      <p v-else-if="foundElsewhere" class="message">
        Nothing here matches that closely, but there are matches in
        <button type="button" class="text-link" @click="scope = otherScope.id">{{ otherScope.label }}</button>.
        You can also <NuxtLink to="/#contact" class="text-link">ask me directly</NuxtLink>.
      </p>
      <p v-else class="message">
        Nothing on the site matches that closely. Try other words, or
        <NuxtLink to="/#contact" class="text-link">ask me directly</NuxtLink>.
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components'

definePageMeta({ layout: 'blog' })

const description = 'Search Ilhan Kalač\'s experience, projects and writing by meaning, with an AI model that runs in your browser.'

useHead({
  title: 'Search — Ilhan Kalač',
  link: [{ rel: 'canonical', href: 'https://ilhan.io/search' }],
})

useSeoMeta({
  description,
  ogType: 'website',
  ogTitle: 'Search — Ilhan Kalač',
  ogDescription: description,
  ogImage: 'https://ilhan.io/og-image.jpg',
  ogUrl: 'https://ilhan.io/search',
  twitterCard: 'summary_large_image',
  twitterTitle: 'Search — Ilhan Kalač',
  twitterDescription: description,
  twitterImage: 'https://ilhan.io/og-image.jpg',
})

const scopes: { id: SearchScope, label: string }[] = [
  { id: 'work', label: 'Work' },
  { id: 'beyond', label: 'Films, books and more' },
]

const examples: Record<SearchScope, string[]> = {
  work: ['Has he worked on payments?', 'Making apps usable for people with disabilities', 'How does he use AI when coding?'],
  beyond: ['Russian classics', 'Something about loneliness', 'Trips to Asia'],
}

const route = useRoute()
const query = ref('')
const scope = ref<SearchScope>('work')
const trimmed = computed(() => query.value.trim())

const otherScope = computed(() => scopes.find(option => option.id !== scope.value)!)

const { hits, explanation, foundElsewhere, status, progress, duration, pending, indexFailed, loadIndex, loadModel } = useSiteSearch(query, scope)

// Nothing is downloaded until someone searches, and the model waits for a click when data saving is on.
watch([trimmed, scope], ([text]) => {
  if (!text) return
  loadIndex()
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
  if (status.value === 'idle' && !saveData) loadModel()
})

// The search lives in the hash, so a result can be shared without the query reaching the server.
// The router hands the hash over decoded, so the query comes last and may contain "&" or "#".
onMounted(() => {
  const [, beyond, text] = route.hash.match(/^#(in=beyond&)?q=(.*)$/s) ?? []
  if (beyond) scope.value = 'beyond'
  query.value = text ?? ''

  watch([trimmed, scope], ([q, area]) => {
    const hash = q && `#${area === 'beyond' ? 'in=beyond&' : ''}q=${encodeURIComponent(q)}`
    const url = `${route.path}${hash}`
    // The router restores `current` when it leaves the page, so without it Back would lose the query.
    history.replaceState({ ...history.state, current: url }, '', url)
  })
})
</script>

<style scoped lang="scss">
@use '~/assets/css/list-page';

.text-link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--site-accent);
  font: inherit;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

.field {
  position: relative;
  max-width: 44rem;
  margin-top: 1.75rem;

  input {
    width: 100%;
    padding: 0.95rem 1rem 0.95rem 3rem;
    border: 1px solid var(--site-border-strong);
    border-radius: 0.9rem;
    background: var(--site-surface);
    color: var(--site-text);
    font-family: var(--site-body);
    font-size: 1.1rem;

    &::placeholder {
      color: var(--site-muted);
    }

    &:focus-visible {
      outline: 2px solid var(--site-accent);
      outline-offset: 1px;
    }
  }
}

.field-icon {
  position: absolute;
  top: 50%;
  left: 1rem;
  font-size: 1.3rem;
  color: var(--site-muted);
  transform: translateY(-50%);
}

.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem 1.5rem;
  max-width: 44rem;
  margin-top: 0.9rem;
}

.scopes {
  display: flex;
  gap: 0.4rem;
}

.scope {
  padding: 0.35rem 0.85rem;
  border: 1px solid var(--site-border-strong);
  border-radius: 9999px;
  background: none;
  color: var(--site-muted);
  font-family: var(--site-display);
  font-size: 0.85rem;
  cursor: pointer;

  &:hover,
  &--active {
    color: var(--site-text);
  }

  &--active {
    border-color: var(--site-accent);
    background: rgb(var(--site-accent-rgb) / 0.1);
  }
}

.model {
  margin: 0;
  font-size: 0.875rem;
  color: var(--site-muted);
  font-variant-numeric: tabular-nums;
}

.examples {
  max-width: 44rem;
  margin-top: 2.5rem;
}

.examples-title {
  margin: 0 0 0.35rem;
  font-size: 0.9rem;
  font-weight: 400;
  color: var(--site-muted);
}

.example {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 0.8rem 0;
  border: 0;
  border-bottom: 1px solid var(--site-border);
  background: none;
  color: var(--site-text);
  font-family: var(--site-display);
  font-size: 1.05rem;
  text-align: left;
  cursor: pointer;

  &:hover {
    color: var(--site-accent);
  }
}

.results {
  max-width: 44rem;
  margin: 1.5rem 0 0;
  padding: 0;
  list-style: none;
}

.result {
  display: grid;
  grid-template-columns: 8rem minmax(0, 1fr);
  gap: 0.25rem 1rem;
  padding: 1.1rem 0;
  border-top: 1px solid var(--site-border);
  color: inherit;
  text-decoration: none;

  &:hover .title {
    color: var(--site-accent);
  }

  @media (max-width: 560px) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.kind {
  padding-top: 0.15rem;
  font-size: 0.85rem;
  color: var(--site-muted);
}

.title {
  margin-right: 0.6rem;
  font-family: var(--site-display);
  font-weight: 600;
}

.context {
  font-size: 0.9rem;
  color: var(--site-muted);
}

.text {
  display: block;
  margin-top: 0.3rem;
  line-height: 1.6;
  color: rgb(var(--site-ink-rgb) / 0.8);
}

.explanation {
  max-width: 44rem;
  margin: 1.75rem 0 0;
  font-size: 1.1rem;
  line-height: 1.6;
}

.message {
  max-width: 44rem;
  margin: 2rem 0 0;
  color: var(--site-muted);
}
</style>
