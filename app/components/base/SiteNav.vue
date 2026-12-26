<template>
  <header class="nav" :class="{ scrolled }">
    <NuxtLink to="/" class="logo" aria-label="Ilhan Kalač — home">
      <span>Ilhan</span>
      <span>Kalač</span>
    </NuxtLink>

    <nav class="pill" aria-label="Sections">
      <NuxtLink
        v-for="item in items"
        :key="item.id"
        :to="item.to"
        class="pill-link"
        :class="{ active: active === item.id }"
      >
        {{ item.label }}
      </NuxtLink>
    </nav>

    <div class="right">
      <span class="status">[ Open to remote ]</span>

      <NuxtLink to="/search" class="round theme-toggle" aria-label="Search" title="Search">
        <UIcon name="i-mdi-magnify" />
      </NuxtLink>

      <button
        class="round theme-toggle"
        type="button"
        :aria-label="themeLabel"
        :title="themeLabel"
        @click="toggleTheme"
      >
        <!-- The stored preference is only known in the browser; render the icon there. -->
        <ClientOnly>
          <UIcon :name="isDark ? 'i-mdi-white-balance-sunny' : 'i-mdi-moon-waning-crescent'" />
          <template #fallback>
            <UIcon name="i-mdi-circle-half-full" />
          </template>
        </ClientOnly>
      </button>

      <button
        class="round menu-toggle"
        type="button"
        :aria-expanded="menuOpen"
        aria-label="Menu"
        @click="menuOpen = !menuOpen"
      >
        <UIcon :name="menuOpen ? 'i-mdi-close' : 'i-mdi-menu'" />
      </button>
    </div>

    <Transition name="menu">
      <nav v-if="menuOpen" class="sheet" aria-label="Sections">
        <NuxtLink
          v-for="item in items"
          :key="item.id"
          :to="item.to"
          class="sheet-link"
          :class="{ active: active === item.id }"
          @click="menuOpen = false"
        >
          {{ item.label }}
        </NuxtLink>
        <span class="sheet-status">[ Open to remote ]</span>
      </nav>
    </Transition>
  </header>
</template>

<script setup lang="ts">
const route = useRoute()

/** Home sections link by hash; "Explore" covers the blog, films, quotes, songs and now pages. */
const sections = ['home', 'why', 'experience', 'projects', 'about', 'contact']
const items = [
  { id: 'home', label: 'Home', to: '/' },
  { id: 'why', label: 'Why me', to: '/#why' },
  { id: 'experience', label: 'Experience', to: '/#experience' },
  { id: 'projects', label: 'Projects', to: '/#projects' },
  { id: 'about', label: 'About', to: '/#about' },
  { id: 'explore', label: 'Explore', to: '/blogs' },
  { id: 'contact', label: 'Contact', to: '/#contact' },
]

const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')

// The stored theme is only known after hydration; until then use a neutral label
// so the server-rendered attribute is never wrong.
const hydrated = ref(false)
onMounted(() => (hydrated.value = true))
const themeLabel = computed(() => {
  if (!hydrated.value) return 'Toggle theme'
  return isDark.value ? 'Switch to light theme' : 'Switch to dark theme'
})
const toggleTheme = () => {
  colorMode.preference = isDark.value ? 'light' : 'dark'
}

const scrolled = ref(false)
const menuOpen = ref(false)
const homeSection = ref('home')

const active = computed(() => (route.path === '/' ? homeSection.value : 'explore'))

watch(() => route.fullPath, () => (menuOpen.value = false))

onMounted(() => {
  const update = () => {
    scrolled.value = window.scrollY > 10
    if (route.path !== '/') return
    let current = 'home'
    for (const id of sections) {
      const el = document.getElementById(id)
      if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.35) current = id
    }
    homeSection.value = current
  }

  window.addEventListener('scroll', update, { passive: true })
  watch(() => route.path, () => nextTick(update))
  update()
  onUnmounted(() => window.removeEventListener('scroll', update))
})
</script>

<style scoped lang="scss">
.nav {
  position: fixed;
  inset: 0 0 auto;
  z-index: 50;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  padding: 1.1rem 2rem;
  transition: background-color 0.3s ease;

  &.scrolled {
    background: linear-gradient(180deg, rgb(var(--site-bg-rgb) / 0.85), rgb(var(--site-bg-rgb) / 0));
  }

  @media (max-width: 900px) {
    grid-template-columns: auto 1fr auto;
    gap: 1rem;
    padding: 0.9rem 1rem;
  }

  @media (max-width: 720px) {
    grid-template-columns: 1fr auto;
  }
}

.logo {
  display: flex;
  flex-direction: column;
  font-family: var(--site-display);
  font-weight: 800;
  font-size: 0.82rem;
  line-height: 0.95;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--site-text);
  text-decoration: none;
  justify-self: start;
}

.pill {
  display: flex;
  gap: 0.25rem;
  padding: 0.3rem;
  border: 1px solid var(--site-border-strong);
  border-radius: 9999px;
  background: rgb(var(--site-surface-rgb) / 0.7);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);

  @media (max-width: 900px) {
    justify-self: end;
  }

  /* Below this the pill would be clipped — the menu sheet takes over. */
  @media (max-width: 720px) {
    display: none;
  }
}

.pill-link {
  position: relative;
  padding: 0.45rem 0.9rem;
  border-radius: 9999px;
  font-family: var(--site-display);
  font-size: 0.82rem;
  color: var(--site-faint);
  text-decoration: none;
  white-space: nowrap;
  transition: color 0.2s ease;

  &:hover {
    color: var(--site-text);
  }

  &.active {
    color: var(--site-text);

    &::after {
      content: '';
      position: absolute;
      left: 50%;
      bottom: 0.15rem;
      width: 1rem;
      height: 2px;
      border-radius: 2px;
      background: var(--site-text);
      transform: translateX(-50%);
    }
  }

  @media (max-width: 900px) {
    padding: 0.45rem 0.7rem;
  }
}

.right {
  justify-self: end;
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.status {
  font-family: var(--site-mono);
  font-size: 0.68rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--site-faint);

  @media (max-width: 900px) {
    display: none;
  }
}

.round {
  display: grid;
  place-items: center;
  width: 2.6rem;
  height: 2.6rem;
  border: 1px solid var(--site-border-strong);
  border-radius: 50%;
  background: rgb(var(--site-surface-rgb) / 0.7);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  color: var(--site-text);
  font-size: 1.2rem;
  cursor: pointer;
  transition: border-color 0.2s ease;

  &:hover {
    border-color: rgb(var(--site-ink-rgb) / 0.32);
  }
}

.theme-toggle {
  width: 2.3rem;
  height: 2.3rem;
  font-size: 1.05rem;
}

.menu-toggle {
  display: none;

  @media (max-width: 720px) {
    display: grid;
  }
}

.sheet {
  position: absolute;
  top: calc(100% + 0.25rem);
  left: 1rem;
  right: 1rem;
  display: flex;
  flex-direction: column;
  padding: 0.5rem;
  border: 1px solid var(--site-border-strong);
  border-radius: 1.25rem;
  background: rgb(var(--site-surface-rgb) / 0.95);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.sheet-link {
  padding: 0.85rem 1rem;
  border-radius: 0.8rem;
  font-family: var(--site-display);
  font-size: 1.05rem;
  color: var(--site-muted);
  text-decoration: none;

  &.active {
    color: var(--site-text);
    background: var(--site-surface-2);
  }
}

.sheet-status {
  padding: 0.85rem 1rem 0.5rem;
  font-family: var(--site-mono);
  font-size: 0.68rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--site-faint);
}

.menu-enter-active,
.menu-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.menu-enter-from,
.menu-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
