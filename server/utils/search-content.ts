import type { H3Event } from 'h3'
import { ref, get } from 'firebase/database'
import type { IColleagueInfo, IExperience, IFilm, IFreeProject, IQuote } from '~/types/models'
import { authorNotes, bookAnchor, books } from '~/data/books'
import { genres, topSongs } from '~/data/music'
import { goals, learning, reading, thinkingAbout, workingOn } from '~/data/now'
import { countries } from '~/data/travel'

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ' }

const toText = (html = '') =>
  html
    // Bold can start in the middle of a word, so only block tags leave a space behind.
    .replace(/<\/?(?:p|div|li|ul|ol|br|h[1-6]|blockquote)\b[^>]*>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match)
    .replace(/\s+/g, ' ')
    .replace(/ ([.,;:!?])/g, '$1')
    .trim()

/** Splits rich text into its paragraphs and list items; headings and stubs are dropped. */
const toBlocks = (html = '') =>
  html
    .replace(/<h[1-6][^>]*>.*?<\/h[1-6]>/gis, '')
    .split(/<\/(?:p|li|blockquote)>|<br\s*\/?>/i)
    .map(toText)
    .filter(text => text.length > 25)

const techLine = (technologies?: { name: string }[]) =>
  technologies?.length ? [`Built with ${technologies.map(tech => tech.name).join(', ')}.`] : []

function experiencePassages(experiences: IExperience[]): SearchPassage[] {
  return experiences.flatMap((job) => {
    const base = { scope: 'work' as const, kind: 'Experience', title: job.title ?? '', date: job.date, url: `/#experience-${slugify(job.title)}` }
    return [
      ...toBlocks(job.description).map(text => ({ ...base, context: job.position, text })),
      ...(job.projects ?? []).flatMap((project: any) =>
        [...toBlocks(project.description), ...techLine(project.technologies)]
          .map(text => ({ ...base, context: project.name as string, text, url: `${base.url}-${slugify(project.name)}` })),
      ),
    ]
  })
}

/** The CV holds results the site does not mention. Its structure: role / h4 headings followed by lists. */
function cvPassages(html: string): SearchPassage[] {
  const passages: SearchPassage[] = []
  const work = html.split('<h3>Professional Experience</h3>')[1]?.split('</section>')[0] ?? ''
  let title = ''
  for (const [, role, heading, item] of work.matchAll(/<div class="role">\s*<span>(.*?)<\/span>|<h4>(.*?)<\/h4>|<li>(.*?)<\/li>/gs)) {
    if (role || heading) title = toText(role ?? heading)
    else passages.push({ scope: 'work', kind: 'CV', title, text: toText(item), url: '/ilhan-kalac-resume.pdf' })
  }
  if (!passages.length) throw new Error('Search index: no passages found in cv/resume.html — did its markup change?')
  return passages
}

function projectPassages(projects: IFreeProject[]): SearchPassage[] {
  return projects.flatMap(project =>
    [...toBlocks(project.description), ...techLine(project.technologies)].map(text => ({
      scope: 'work' as const, kind: 'Side project', title: project.title, text, url: '/#projects',
    })),
  )
}

function recommendationPassages(recommendations: IColleagueInfo[]): SearchPassage[] {
  return recommendations.filter(rec => rec.fullName).flatMap(rec =>
    toBlocks(rec.textHtml).map(text => ({
      scope: 'work' as const, kind: 'Recommendation', title: rec.fullName!, context: rec.role, text, url: '/#recommendations',
    })),
  )
}

function nowPassages(): SearchPassage[] {
  const base = { scope: 'work' as const, kind: 'Now', url: '/now' }
  return [
    ...workingOn.map(item => ({ ...base, title: 'Working on', context: item.title, text: item.description })),
    ...learning.map(text => ({ ...base, title: 'Learning', text: `Currently learning: ${text}` })),
    ...goals.map(goal => ({ ...base, title: 'Goal', text: `Current goal: ${goal.label} (${goal.progress}% done)` })),
    { ...base, title: 'Thinking about', text: thinkingAbout },
    ...reading.map(book => ({ ...base, scope: 'beyond' as const, title: 'Reading now', text: `${book.title} by ${book.author}` })),
  ]
}

/** Text of a parsed Markdown node: a string, or [tag, props, ...children]. */
const nodeText = (node: any): string =>
  typeof node === 'string' ? node : Array.isArray(node) ? node.slice(2).map(nodeText).join('') : ''

async function blogPassages(event: H3Event): Promise<SearchPassage[]> {
  const posts = await queryCollection(event, 'blogs').select('title', 'path', 'lang', 'body').all()
  // The model reads English, so translated posts are indexed in their English version.
  return posts.filter(post => post.lang !== 'sr').flatMap((post) => {
    let context: string | undefined
    const passages: SearchPassage[] = []
    for (const node of (post.body as any)?.value ?? []) {
      const tag = Array.isArray(node) ? node[0] : ''
      if (/^h[1-6]$/.test(tag)) context = nodeText(node).trim()
      // List items are too short to mean much alone, so a list stays one passage.
      const text = tag === 'ul' || tag === 'ol'
        ? node.slice(2).map((item: any) => nodeText(item).trim()).join('; ')
        : tag === 'p' || tag === 'blockquote' ? nodeText(node).replace(/\s+/g, ' ').trim() : ''
      if (text.length > 25) passages.push({ scope: 'work', kind: 'Blog', title: post.title, context, text, url: post.path })
    }
    return passages
  })
}

function culturePassages(): SearchPassage[] {
  const noted = new Map(topSongs.map(song => [`${song.artist}:${song.title}`, { song, genre: '' }]))
  for (const genre of genres) {
    for (const song of genre.songs) noted.set(`${song.artist}:${song.title}`, { song, genre: genre.label })
  }
  return [
    ...books.map(book => ({
      scope: 'beyond' as const,
      kind: 'Book',
      title: book.title,
      context: book.author,
      text: [book.original, book.author && authorNotes[book.author], book.finished && `Finished in ${book.finished.slice(0, 4)}`].filter(Boolean).join(' · '),
      url: `/books#${bookAnchor(book)}`,
    })),
    ...[...noted.values()].map(({ song, genre }) => ({
      scope: 'beyond' as const, kind: 'Song', title: song.title, context: song.artist, text: [genre, song.note].filter(Boolean).join(' · '), url: '/favorite-songs',
    })),
    ...countries.map(country => ({
      scope: 'beyond' as const, kind: 'Travel', title: country.name, context: country.continent, text: `Visited ${country.cities.join(', ')}, first in ${country.since}`, url: `/travel#${slugify(country.name)}`,
    })),
  ]
}

function quotePassages(quotes: IQuote[]): SearchPassage[] {
  return quotes.map(quote => ({
    scope: 'beyond' as const, kind: 'Quote', title: quote.author || 'Unknown', context: quote.work, text: toText(quote.text), url: `/favorite-quotes/${quote.key}`,
  })).filter(passage => passage.text)
}

function filmPassages(films: IFilm[]): SearchPassage[] {
  return films.filter(film => film?.title).map(film => ({
    scope: 'beyond' as const,
    kind: 'Film',
    title: film.title,
    context: [film.directors?.join(', '), film.year].filter(Boolean).join(' · '),
    text: film.short_synopsis ?? '',
    url: `/list-of-seen-films?q=${encodeURIComponent(film.title)}`,
  }))
}

export async function collectPassages(event: H3Event): Promise<SearchPassage[]> {
  const cv = await useStorage('assets:cv').getItem<string>('resume.html')
  const local = [...cvPassages(cv ?? ''), ...nowPassages(), ...await blogPassages(event), ...culturePassages()]

  let remote: SearchPassage[] = []
  if (useRuntimeConfig(event).public.firebaseDatabaseUrl) {
    const [about, experiences, projects, recommendations, quotes, films] = await Promise.all([
      event.$fetch<string>('/api/portfolio/about'),
      event.$fetch<IExperience[]>('/api/portfolio/experiences'),
      event.$fetch<IFreeProject[]>('/api/portfolio/projects'),
      event.$fetch<IColleagueInfo[]>('/api/portfolio/recommendations'),
      event.$fetch<IQuote[]>('/api/quotes'),
      get(ref(getFirebaseDb(), 'listOfSeenfilms')).then(snapshot => Object.values(snapshot.val() ?? {}) as IFilm[]),
    ])
    remote = [
      ...experiencePassages(experiences),
      ...toBlocks(about).map(text => ({ scope: 'work' as const, kind: 'About', title: 'About Ilhan', text, url: '/#about' })),
      ...projectPassages(projects),
      ...recommendationPassages(recommendations),
      ...quotePassages(quotes),
      ...filmPassages(films),
    ]
  } else {
    console.warn('[search] Firebase is not configured: experience, projects, recommendations, quotes and films are left out of the index.')
  }

  // The CV repeats some lines of the experience section; keep the one on the site.
  const seen = new Set<string>()
  return [...remote, ...local].filter((passage) => {
    if (passage.scope === 'beyond') return true
    const key = searchWords(passage.text).join(' ')
    return !seen.has(key) && seen.add(key)
  })
}
