<template>
  <section class="ask" aria-labelledby="ask-title">
    <div class="site-container">
      <h2 id="ask-title" class="ask-title">Ask about my work</h2>

      <form role="search" class="field" @submit.prevent="search(query)">
        <input
          v-model="query"
          type="search"
          aria-labelledby="ask-title"
          placeholder="Ask a question or paste a line from a job ad"
          autocomplete="off"
          maxlength="600"
        >
        <button type="submit" class="submit" aria-label="Search">
          <UIcon name="i-mdi-arrow-right" />
        </button>
      </form>

      <div class="examples">
        <NuxtLink v-for="example in examples" :key="example" :to="searchLink(example)" class="example">
          {{ example }}
        </NuxtLink>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
const examples = ['Has he worked on payments?', 'How does he use AI when coding?', 'What is he like as a teammate?']

const query = ref('')

// Only opens the search page: the model never loads on the home page.
const searchLink = (text: string) => ({ path: '/search', hash: text && `#q=${text}` })
const search = (text: string) => navigateTo(searchLink(text.trim()))
</script>

<style scoped lang="scss">
.ask {
  padding: 3.5rem 0 1rem;
}

.ask-title {
  margin: 0 0 1rem;
  font-family: var(--site-display);
  font-size: 1.35rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  text-align: center;
}

.field {
  position: relative;
  max-width: 42rem;
  margin: 0 auto;

  input {
    width: 100%;
    padding: 1rem 4rem 1rem 1.5rem;
    border: 1px solid var(--site-border-strong);
    border-radius: 9999px;
    background: var(--site-surface);
    color: var(--site-text);
    font-family: var(--site-body);
    font-size: 1.1rem;
    text-overflow: ellipsis;

    &::placeholder {
      color: var(--site-muted);
    }

    &::-webkit-search-cancel-button {
      display: none;
    }

    &:focus-visible {
      outline: 2px solid var(--site-accent);
      outline-offset: 1px;
    }
  }
}

.submit {
  position: absolute;
  top: 50%;
  right: 0.55rem;
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border: 0;
  border-radius: 50%;
  background: var(--site-text);
  color: var(--site-bg);
  font-size: 1.1rem;
  cursor: pointer;
  transform: translateY(-50%);
}

.examples {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem 1.5rem;
  margin-top: 1rem;
}

.example {
  font-size: 0.95rem;
  color: var(--site-muted);
  text-decoration: underline;
  text-decoration-color: var(--site-border-strong);
  text-underline-offset: 0.3em;

  &:hover {
    color: var(--site-text);
  }
}
</style>
