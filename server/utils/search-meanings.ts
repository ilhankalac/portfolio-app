/**
 * What a line about my work means in plain words, for the search model only; visitors never see it.
 * CV lines name tools ("PostHog A/B tests"), visitors ask about results ("experiments on users").
 * Say only what the line itself says. The key is a piece of the line's text.
 */
const meanings: Record<string, string> = {
  '€5,000 per year': 'Reduced running costs and saved the company money.',
  'PostHog A/B tests': 'Ran experiments on real users and used the data to redesign a product.',
  'feature-flag experiments': 'Ran experiments on users and tracked analytics to make decisions from data.',
  'as the sole frontend developer': 'Works independently and takes ownership of a whole project, from planning to release.',
  'Rebuilt search and checkout': 'Improved the booking and checkout flow to increase sales conversion.',
  'Improved page speed and Lighthouse scores': 'Made a slow website load faster.',
  'migrated a large part of the frontend to TypeScript': 'Full-stack work on the server and the client, and modernizing old code.',
  'Use AI tools (Claude Code) daily': 'Uses AI assistants for programming.',
  'Led frontend development across 3 enterprise products': 'Technical leadership: led a team and set coding standards.',
  'achieving full WCAG compliance on a US healthcare platform': 'Made an app accessible to people with disabilities.',
  'Collaborated closely with designers, backend team, and stakeholders': 'Teamwork and communication with other departments.',
  'reducing build times by ~60%': 'Sped up slow builds and developer tooling.',
  'Unified four separate routing systems': 'Cleaned up messy legacy code and made it simpler to maintain.',
  'Consolidated five separate routers': 'Cleaned up messy legacy code and made it simpler to maintain.',
  'flagged by internal and external WCAG audits': 'Made an app accessible to people with disabilities.',
  '7,000+ retail locations': 'Cash register software for shops and restaurants, used at large scale.',
  'multi-language i18n': 'Translated an app into several languages.',
  '500+ monthly transactions': 'Software for renting equipment, used by music schools.',
  'automated CI/CD pipelines': 'Automated testing and deployment, DevOps.',
  'transact SQL': 'Works with relational databases.',
  'integrated and unit tests': 'Writes automated tests.',
  'Presented final product to clients': 'Presents work to clients and communicates with customers.',
  'transitioned to working on a 6-year-old codebase': 'Works with old legacy code.',
  'Translating designs from Figma': 'Turns the work of designers into user interfaces.',
  'identity verification for DTC portal': 'Security and checking who a user is.',
  'passwordless authentication flow': 'Login and account security.',
  'authentication flows (SAML': 'Login, single sign-on and account security.',
  'Provided technical support': 'Helps customers and fixes problems after a launch.',
}

export const meaningOf = (passage: SearchPassage) =>
  Object.entries(meanings).find(([piece]) => passage.scope === 'work' && passage.text.includes(piece))?.[1]

/** Pieces that no passage has any more, because the text on the site or in the CV changed. */
export const unusedMeanings = (passages: SearchPassage[]) =>
  Object.keys(meanings).filter(piece => !passages.some(passage => passage.text.includes(piece)))
