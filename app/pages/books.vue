<template>
  <div>
    <div class="list-header">
      <span class="list-label">Books</span>
      <h1 class="list-title">Books I've Read</h1>
      <p class="list-subtitle">
        Everything I have finished since I started keeping a list in {{ firstYear }}, most recent first.
      </p>
    </div>

    <dl class="stats">
      <div>
        <dt>Books</dt>
        <dd>{{ books.length }}</dd>
      </div>
      <div>
        <dt>Pages logged</dt>
        <dd>{{ totalPages.toLocaleString('en-US') }}</dd>
      </div>
      <div>
        <dt>Per year</dt>
        <dd>{{ perYear }}</dd>
      </div>
      <div>
        <dt>Authors</dt>
        <dd>{{ authorCount }}</dd>
      </div>
    </dl>

    <p class="most-read">
      <span class="most-read-label">Most read</span>
      <span v-for="[author, count] in topAuthors" :key="author" class="most-read-item">
        {{ author }} <span class="count">{{ count }}</span>
      </span>
    </p>

    <section v-for="group in byYear" :key="group.year" class="year-group">
      <h2 class="year-heading">
        <span class="date">{{ group.year }}</span>
        <span class="count">{{ group.books.length }} {{ group.books.length === 1 ? 'book' : 'books' }}</span>
      </h2>
      <ul class="list">
        <li v-for="book in group.books" :id="bookAnchor(book)" :key="bookAnchor(book)" class="row">
          <span class="date">{{ book.finished ? formatDay(book.finished) : '—' }}</span>
          <span class="info">
            <span class="title">{{ book.title }}</span>
            <span v-if="book.original" class="original">{{ book.original }}</span>
            <span v-if="book.author" class="author">{{ book.author }}</span>
          </span>
          <span v-if="book.note" class="note">{{ book.note }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<script lang="ts" setup>
import { bookAnchor, books, type ReadBook } from '~/data/books'

definePageMeta({ layout: 'blog' })

const description = `Every book Ilhan Kalač has read since 2017: ${books.length} books, from Dostoevsky and Nietzsche to Selimović and Camus.`

useHead({
  title: 'Books — Ilhan Kalač',
  link: [{ rel: 'canonical', href: 'https://ilhan.io/books' }],
})

useSeoMeta({
  description,
  ogType: 'website',
  ogTitle: 'Books — Ilhan Kalač',
  ogDescription: description,
  ogImage: 'https://ilhan.io/og-image.jpg',
  ogUrl: 'https://ilhan.io/books',
  twitterCard: 'summary_large_image',
  twitterTitle: 'Books — Ilhan Kalač',
  twitterDescription: description,
  twitterImage: 'https://ilhan.io/og-image.jpg',
})

const yearOf = (date: string) => Number(date.slice(0, 4))

const dated = books.filter(book => book.finished).map(book => book.finished!)
const firstYear = yearOf(dated[0]!)
const lastYear = yearOf(dated.at(-1)!)
const totalPages = books.reduce((sum, book) => sum + (book.pages ?? 0), 0)
const perYear = Math.round(books.length / (lastYear - firstYear + 1))

// Co-authored books count for no single author.
const authorCounts = new Map<string, number>()
for (const book of books) {
  if (book.author) authorCounts.set(book.author, (authorCounts.get(book.author) ?? 0) + 1)
}
const authorCount = authorCounts.size
const topAuthors = [...authorCounts].sort((a, b) => b[1] - a[1]).slice(0, 5)

// Newest first; books are stored in reading order.
const byYear: { year: number, books: ReadBook[] }[] = []
for (const book of [...books].reverse()) {
  // An undated book stays with the year of the book read after it.
  const year = book.finished ? yearOf(book.finished) : byYear.at(-1)!.year
  if (byYear.at(-1)?.year !== year) byYear.push({ year, books: [] })
  byYear.at(-1)!.books.push(book)
}

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const formatDay = (date: string) => `${Number(date.slice(8, 10))} ${months[Number(date.slice(5, 7)) - 1]}`
</script>

<style scoped lang="scss">
.list-header {
  padding-bottom: 0;
}

.list-label {
  display: block;
  font-family: var(--site-mono);
  font-size: 0.8125rem;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--site-accent);
  margin-bottom: 0.4rem;
}

.list-title {
  font-family: var(--site-display);
  font-size: clamp(2.2rem, 4.5vw, 3.25rem);
  font-weight: 600;
  color: rgb(var(--site-ink-rgb) / 0.95);
  margin: 0;
  line-height: 1.05;
  letter-spacing: -0.03em;
}

.list-subtitle {
  font-size: 0.9375rem;
  color: rgb(var(--site-ink-rgb) / 0.4);
  margin: 0.5rem 0 0;
  line-height: 1.6;
  max-width: 34rem;
}

.stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
  max-width: 44rem;
  margin: 1.25rem 0 0;
  padding: 1.25rem 0;
  border-top: 1px solid var(--site-border);
  border-bottom: 1px solid var(--site-border);

  @media (max-width: 560px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  dt {
    font-family: var(--site-mono);
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--site-muted);
  }

  dd {
    margin: 0.2rem 0 0;
    font-family: var(--site-display);
    font-size: 1.6rem;
    font-weight: 600;
    letter-spacing: -0.02em;
  }
}

.most-read {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1.25rem;
  max-width: 44rem;
  margin: 1rem 0 0;
  font-size: 0.875rem;
}

.most-read-label {
  font-family: var(--site-mono);
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--site-muted);
  align-self: center;
}

.count {
  font-family: var(--site-mono);
  font-size: 0.75rem;
  font-weight: 400;
  color: var(--site-muted);
}

.year-group {
  max-width: 44rem;
  margin-top: 2.5rem;
}

.year-heading {
  display: flex;
  align-items: baseline;
  gap: 1rem;
  margin: 0 0 0.25rem;
  font-family: var(--site-display);
  font-size: 1.25rem;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.row {
  display: flex;
  align-items: baseline;
  gap: 1rem;
  padding: 0.55rem 0;
  scroll-margin-top: 6rem;
}

.date,
.note {
  flex-shrink: 0;
  font-family: var(--site-mono);
  font-size: 0.75rem;
  color: var(--site-muted);
  white-space: nowrap;
}

.date {
  width: 3.25rem;
}

/* The year takes the date column, so the count lines up with the titles. */
.year-heading .date {
  font: inherit;
  color: inherit;
}

.info {
  flex: 1;
  min-width: 0;
}

.title {
  margin-right: 0.5rem;
  font-family: var(--site-display);
  font-weight: 600;
  letter-spacing: -0.01em;
}

.original {
  margin-right: 0.75rem;
  font-size: 0.875rem;
  font-style: italic;
  color: var(--site-muted);
}

.author {
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--site-muted);
}

.note {
  opacity: 0.7;
}
</style>
