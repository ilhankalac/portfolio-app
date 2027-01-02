/**
 * Single source of truth for the "Now" content.
 *
 * Both the /now page and the NOW strip in the hero read from here, so the two
 * can never drift apart. The hero uses the `short` variants; the page renders
 * the full text.
 */

export type WorkStatus = 'shipping' | 'shipped' | 'wip' | 'paused'

export interface WorkItem {
  title: string
  description: string
  status: WorkStatus
  /** Condensed line for the hero strip — the full description is too long there. */
  short?: string
}

export interface Book {
  title: string
  author: string
}

export interface Goal {
  label: string
  progress: number
}

export const lastUpdated = 'January 2027'
export const location = 'Podgorica, Montenegro'

export const workingOn: WorkItem[] = [
  {
    title: 'ViaLuxury — Luxury travel platform',
    description: 'Full-time, remote. Building the customer-facing frontend in Nuxt 4 & Vue 3: booking flow, holiday packages, payments and multilingual support.',
    short: 'Building ViaLuxury and shipping frontend systems at scale.',
    status: 'shipping',
  },
  {
    title: 'Personal portfolio — ilhan.io',
    description: 'Maintaining and improving this site — adding new features, writing blog posts, and keeping the content fresh.',
    status: 'wip',
  },
]

export const learning: string[] = [
  'Core Web Vitals concepts and optimization techniques',
  'ASP.NET Core Web APIs — writing the code by hand and using AI as a tutor, one step at a time. Done: modular monolith, domain modeling, status workflows, error handling (ProblemDetails). Now: pagination and filtering. Next: PostgreSQL + EF Core.',
  'Database indexes',
]

export const reading: Book[] = [
  { title: 'East of Eden', author: 'John Steinbeck' },
]

export const goals: Goal[] = [
  { label: 'Read 2 books', progress: 0 },
  { label: 'Build a production-ready ASP.NET Core API', progress: 40 },
]

/**
 * The one field the hero asks for that no other part of the site tracks.
 * Keep it to a phrase or two — it is rendered inside a narrow column.
 */
export const thinkingAbout = 'Trying to imagine the world a few years from now with AI. Worried about digital infrastructure, and about where it all goes.'

/** The item the hero strip highlights under "Working". */
export const currentWork = workingOn.find(item => item.status === 'shipping') ?? workingOn[0]!
