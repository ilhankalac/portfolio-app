// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  future: {
    compatibilityVersion: 4
  },

  ssr: true,

  nitro: {
    preset: 'static',
    // The search index also reads the CV.
    serverAssets: [{ baseName: 'cv', dir: '../cv' }],
    prerender: {
      crawlLinks: true,
      routes: ['/favorite-quotes', '/list-of-seen-films', '/travel', '/books', '/rss.xml', '/search', '/search/how-it-works', '/search-index-work.json', '/search-index-beyond.json'],
    },
  },

  hooks: {
    // Every quote gets its own prerendered page; the list only links to them through a modal.
    async 'prerender:routes'({ routes }) {
      const databaseUrl = process.env.NUXT_PUBLIC_FIREBASE_DATABASE_URL
      if (!databaseUrl) return
      const quotes = await fetch(`${databaseUrl}/blog/favorite-quotes.json?shallow=true`).then(res => res.json())
      for (const key of Object.keys(quotes ?? {})) routes.add(`/favorite-quotes/${key}`)
    },
  },

  experimental: {},

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'description', content: 'Ilhan Kalač — Software Engineer specializing in web development. Explore my experience, projects, and skills.' },
        { name: 'author', content: 'Ilhan Kalač' },
        { property: 'og:type', content: 'website' },
        { property: 'og:url', content: 'https://ilhan.io' },
        { property: 'og:title', content: 'Ilhan Kalač — Software Engineer' },
        { property: 'og:description', content: 'Software Engineer specializing in web development. Explore my experience, projects, and skills.' },
        { property: 'og:image', content: 'https://ilhan.io/og-image.jpg' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: 'Ilhan Kalač — Software Engineer' },
        { name: 'twitter:description', content: 'Software Engineer specializing in web development. Explore my experience, projects, and skills.' },
        { name: 'twitter:image', content: 'https://ilhan.io/og-image.jpg' },
      ],
      link: [
        // Rounded-corner favicons; iOS rounds the apple-touch icon itself, so it stays square.
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
        { rel: 'icon', type: 'image/png', sizes: '192x192', href: '/favicon-192x192.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'canonical', href: 'https://ilhan.io' },
        { rel: 'alternate', type: 'application/rss+xml', title: 'Ilhan Kalač — Blog', href: '/rss.xml' },
      ],
    },
  },

  modules: [
    '@nuxt/ui',
    '@nuxt/content',
    '@pinia/nuxt',
    '@nuxtjs/google-fonts',
    '@nuxtjs/sitemap',
  ],

  content: {
    build: {
      markdown: {
        // Code blocks have a dark background in both site themes.
        highlight: { theme: 'github-dark' },
      },
    },
  },

  css: [
    '~/assets/css/main.css',
    '~/assets/css/theme.scss',
  ],

  googleFonts: {
    families: {
      Roboto: [100, 300, 400, 500, 700, 900],
      Inter: [400, 500, 600, 700],
      'Be Vietnam Pro': [400, 500, 700],
      'Bebas Neue': [400],
      Poppins: [300, 400, 500, 600],
      // Editorial serif used for quote typography.
      Newsreader: [300, 400, 500],
      // Modern geometric display font — hero name and tagline only.
      'Space Grotesk': [500, 600, 700],
      // Site theme: display, body and mono faces.
      Outfit: [400, 500, 600, 700, 800],
      'Source Sans 3': [400, 600],
      'JetBrains Mono': [400, 500],
    },
    display: 'swap',
  },

  colorMode: {
    preference: 'dark',
    fallback: 'dark',
  },

  runtimeConfig: {
    public: {
      firebaseApiKey: '',
      firebaseAuthDomain: '',
      firebaseProjectId: '',
      firebaseStorageBucket: '',
      firebaseMessagingSenderId: '',
      firebaseAppId: '',
      firebaseMeasurementId: '',
      firebaseDatabaseUrl: '',
    }
  },

  sitemap: {
    siteUrl: 'https://ilhan.io',
    exclude: ['/admin-panel/**', '/create-realtime-data', '/login'],
  },

  compatibilityDate: '2025-01-01',
})
