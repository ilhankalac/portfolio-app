/**
 * Test questions for the site search, phrased the way a visitor would ask them.
 * Every build runs them and /search/how-it-works publishes the results, misses included.
 *
 * A question passes when a passage of one of `kinds` that matches `match` is in the top 3.
 * Write the question first and leave it alone if it fails: rewording it to pass defeats the test.
 */

export interface SearchQuestion {
  question: string
  scope: 'work' | 'beyond'
  expected: { label: string, kinds: string[], match: RegExp }
}

const job = ['Experience', 'CV']

export const searchQuestions: SearchQuestion[] = [
  { question: 'Has he saved a company money?', scope: 'work', expected: { label: 'Cutting map costs at ViaLuxury', kinds: ['CV'], match: /€5,000/ } },
  { question: 'Can he make a website faster?', scope: 'work', expected: { label: 'Frontend performance work', kinds: job, match: /page speed|lighthouse|performance/i } },
  { question: 'Experience making apps usable for people with disabilities', scope: 'work', expected: { label: 'WCAG compliance', kinds: job, match: /wcag|accessib/i } },
  { question: 'Does he know how to run experiments on users?', scope: 'work', expected: { label: 'A/B tests with PostHog', kinds: job, match: /A\/B test/i } },
  { question: 'login and single sign-on', scope: 'work', expected: { label: 'Authentication work', kinds: job, match: /authenticat|SAML/i } },
  { question: 'Has he worked on payments or checkout?', scope: 'work', expected: { label: 'Checkout at ViaLuxury', kinds: job, match: /checkout|payment/i } },
  { question: 'Can he work in C# on the server?', scope: 'work', expected: { label: 'ASP.NET Core work', kinds: [...job, 'Now'], match: /ASP\.NET|C#/i } },
  { question: 'experience with medical software', scope: 'work', expected: { label: 'US healthcare platform', kinds: job, match: /health|medical/i } },
  { question: 'maps', scope: 'work', expected: { label: 'Self-hosted maps', kinds: [...job, 'Side project'], match: /\bmaps?\b/i } },
  { question: 'translating an app into several languages', scope: 'work', expected: { label: 'Multilingual interfaces', kinds: job, match: /i18n|languages|localized|multilingual/i } },
  { question: 'speeding up slow builds', scope: 'work', expected: { label: 'Webpack to Vite migration', kinds: job, match: /vite/i } },
  { question: 'automated deployment pipelines', scope: 'work', expected: { label: 'CI/CD with GitHub Actions', kinds: job, match: /CI\/CD|GitHub Actions/i } },
  { question: 'software for shops and restaurants', scope: 'work', expected: { label: 'Allegra POS', kinds: job, match: /POS/ } },
  { question: 'cleaning up old messy code', scope: 'work', expected: { label: 'Legacy routing or codebase work', kinds: job, match: /routing systems|legacy|codebase/i } },
  { question: 'How does he use AI when coding?', scope: 'work', expected: { label: 'AI tools in daily work', kinds: ['CV', 'Blog', 'Now'], match: /\bAI\b|claude|copilot/i } },
  { question: 'Has he ever taught anyone?', scope: 'work', expected: { label: 'Workshops for high schoolers', kinds: ['Blog'], match: /high school|workshop|teach|taught|students/i } },
  { question: 'What is he learning at the moment?', scope: 'work', expected: { label: 'Learning section of the Now page', kinds: ['Now'], match: /^(Learning|Goal)/ } },
  { question: 'volunteering and helping the environment', scope: 'work', expected: { label: 'Trash points map', kinds: ['Side project'], match: /dumpsite|trash/i } },
  { question: 'collecting data from websites automatically', scope: 'work', expected: { label: 'COVID-19 scraper', kinds: ['Side project'], match: /scraper|puppeteer/i } },
  { question: 'What is he like as a teammate?', scope: 'work', expected: { label: 'A recommendation', kinds: ['Recommendation'], match: /./ } },
  { question: 'Russian classics', scope: 'beyond', expected: { label: 'Dostoevsky or Tolstoy', kinds: ['Book'], match: /dostoevsky|tolstoy|gogol|chekhov|bulgakov|turgenev|pushkin/i } },
  { question: 'French existentialism', scope: 'beyond', expected: { label: 'Camus or Sartre', kinds: ['Book'], match: /camus|sartre/i } },
  { question: 'trips to Asia', scope: 'beyond', expected: { label: 'Japan or Qatar', kinds: ['Travel'], match: /japan|qatar/i } },
  { question: 'French electronic music duo', scope: 'beyond', expected: { label: 'Daft Punk or Justice', kinds: ['Song'], match: /daft punk|justice/i } },
  { question: 'Can he lead a project on his own?', scope: 'work', expected: { label: 'Sole frontend developer or team lead', kinds: job, match: /sole frontend|^.*\bLed\b/ } },
  { question: 'Does he write tests?', scope: 'work', expected: { label: 'Unit and integration tests', kinds: job, match: /unit tests/i } },
  { question: 'Is he comfortable presenting to clients?', scope: 'work', expected: { label: 'Presenting to clients', kinds: job, match: /clients|stakeholders/i } },
  { question: 'keeping user accounts secure', scope: 'work', expected: { label: 'Authentication or identity work', kinds: job, match: /authenticat|identity|security/i } },
  { question: 'turning designs into code', scope: 'work', expected: { label: 'Figma to frontend code', kinds: job, match: /figma/i } },
  { question: 'German philosophy', scope: 'beyond', expected: { label: 'Nietzsche or Kant', kinds: ['Book'], match: /nietzsche|kant/i } },
  { question: 'Yugoslav writers', scope: 'beyond', expected: { label: 'Andrić, Selimović, Kiš or Pekić', kinds: ['Book'], match: /andrić|selimović|kiš|pekić/i } },
  { question: 'novels from Latin America', scope: 'beyond', expected: { label: 'García Márquez or Sabato', kinds: ['Book'], match: /márquez|sabato/i } },
]
