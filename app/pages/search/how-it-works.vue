<template>
  <div>
    <div class="list-header">
      <span class="list-label">Search</span>
      <h1 class="list-title">How the search works</h1>
      <p class="list-subtitle">
        No server and no API key. The model runs on your device, and it only finds text that is already on this site.
        <NuxtLink to="/search" class="text-link">Back to search</NuxtLink>
      </p>
    </div>

    <div class="site-prose prose">
      <h2>From question to answer</h2>
      <p>
        When the site is built, its content is split into {{ evaluation ? evaluation.passages.toLocaleString('en-US') : 'short' }}
        passages. A model called all-MiniLM-L6-v2 turns each one into 384 numbers that describe its meaning,
        and they are saved in two static files, one for work and one for the rest.
      </p>
      <p>
        When you search, the same model runs in your browser with Transformers.js and turns your question into numbers too.
        The passages with the closest numbers come first, with a small boost for exact words.
        Where a line of my CV only names a tool, the model also reads a short note I wrote on what it means.
        That is how “speeding up slow builds” finds my move from Webpack to Vite.
      </p>

      <h2>What I chose, and what it costs</h2>
      <ul>
        <li><strong>It finds, it does not write.</strong> A chatbot could invent experience I do not have. This can only show you what I wrote, or what colleagues wrote about me.</li>
        <li><strong>Your question stays with you.</strong> It is never sent anywhere. The model itself comes from Hugging Face and its runtime from jsDelivr, so those two see a download, not your question.</li>
        <li><strong>The first search is heavy.</strong> The download is about 28 MB, then your browser keeps it. It starts only when you type, and plain word matching works in the meantime.</li>
        <li><strong>It reads English.</strong> A multilingual model would be several times larger.</li>
      </ul>

      <template v-if="evaluation">
        <h2>Does it work?</h2>
        <p>
          Every build asks the search {{ evaluation.questions.length }} test questions. It passes when a right passage is in the top three.
          Searching by meaning passes <strong>{{ passed('semantic') }} of {{ evaluation.questions.length }}</strong>;
          matching words alone passes <strong>{{ passed('keyword') }}</strong>.
          The questions were written for this site, and I improved the search until the ones it missed passed,
          so take this as a regression test rather than a benchmark.
        </p>
      </template>
    </div>

    <div v-if="evaluation" class="table-wrap">
      <table>
        <thead>
          <tr>
            <th scope="col">Question</th>
            <th scope="col">By meaning</th>
            <th scope="col">Words only</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in evaluation.questions" :key="row.question">
            <th scope="row">
              {{ row.question }}
              <span class="expected">{{ row.expected }}</span>
            </th>
            <td :class="{ miss: !row.semantic }">{{ place(row.semantic) }}</td>
            <td :class="{ miss: !row.keyword }">{{ place(row.keyword) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'blog' })

const description = 'How the search on ilhan.io runs an AI model in the browser, what it costs, and how it does on its test questions.'

useHead({
  title: 'How the search works — Ilhan Kalač',
  link: [{ rel: 'canonical', href: 'https://ilhan.io/search/how-it-works' }],
})

useSeoMeta({
  description,
  ogType: 'article',
  ogTitle: 'How the search works — Ilhan Kalač',
  ogDescription: description,
  ogImage: 'https://ilhan.io/og-image.jpg',
  ogUrl: 'https://ilhan.io/search/how-it-works',
  twitterCard: 'summary_large_image',
  twitterTitle: 'How the search works — Ilhan Kalač',
  twitterDescription: description,
  twitterImage: 'https://ilhan.io/og-image.jpg',
})

const { data: evaluation } = await useFetch('/api/search/evaluation')

const passed = (method: 'semantic' | 'keyword') => evaluation.value?.questions.filter(row => row[method]).length ?? 0
const place = (position: number | null) => (position ? ['1st', '2nd', '3rd'][position - 1] : 'Missed')
</script>

<style scoped lang="scss">
@use '~/assets/css/list-page';

.text-link {
  color: var(--site-accent);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.prose {
  max-width: 40rem;
  margin-top: 1rem;

  h2 {
    margin: 2.25rem 0 0.6rem;
    font-family: var(--site-display);
    font-size: 1.35rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: var(--site-text);
  }

  ul {
    list-style: disc;
  }

  li {
    margin: 0.6rem 0;
  }
}

.table-wrap {
  max-width: 44rem;
  margin-top: 1.25rem;
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.95rem;
}

th,
td {
  padding: 0.7rem 1rem 0.7rem 0;
  border-bottom: 1px solid var(--site-border);
  text-align: left;
  vertical-align: top;
}

thead th {
  font-size: 0.85rem;
  font-weight: 400;
  color: var(--site-muted);
  white-space: nowrap;
}

tbody th {
  font-weight: 400;
}

.expected {
  display: block;
  font-size: 0.85rem;
  color: var(--site-muted);
}

td {
  white-space: nowrap;
}

.miss {
  color: var(--site-muted);
}
</style>
