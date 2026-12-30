<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { tools } from '@/tools'

const route = useRoute()
const menuOpen = ref(false)
const menuButton = ref<HTMLButtonElement>()

watch(
  () => route.path,
  () => (menuOpen.value = false),
)

function dismissMenu() {
  if (!menuOpen.value) return
  menuOpen.value = false
  menuButton.value?.focus()
}
</script>

<template>
  <header id="atas" @keydown.esc="dismissMenu">
    <div class="container header-content">
      <RouterLink class="brand" to="/" @click="menuOpen = false">
        <img src="/logo.svg" width="44" height="44" alt="" />
        <span>berkasku<span class="accent">.cv</span></span>
      </RouterLink>
      <button
        ref="menuButton"
        class="menu-button"
        type="button"
        aria-controls="navigation"
        :aria-expanded="menuOpen"
        :aria-label="menuOpen ? 'Tutup menu' : 'Buka menu'"
        @click="menuOpen = !menuOpen"
      >
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
          <path
            :d="menuOpen ? 'M5 5L19 19M19 5L5 19' : 'M3 5H21M3 12H21M3 19H21'"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-width="2.2"
          />
        </svg>
      </button>
      <nav id="navigation" aria-label="Menu utama" :class="{ open: menuOpen }">
        <RouterLink to="/" @click="menuOpen = false">Beranda</RouterLink>
        <RouterLink
          v-for="tool in tools"
          :key="tool.path"
          :to="tool.path"
          @click="menuOpen = false"
        >
          {{ tool.label }}
        </RouterLink>
      </nav>
    </div>
  </header>
  <main class="container">
    <RouterView />
  </main>
  <footer class="container">
    <span>© {{ new Date().getFullYear() }} berkasku.cv</span>
    <a href="#atas">
      Kembali ke atas
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M10 17V3m-6 6 6-6 6 6" stroke="currentColor" stroke-width="2" />
      </svg>
    </a>
  </footer>
</template>

<style>
* {
  box-sizing: border-box;
}

:root {
  --ink: #201f1c;
  --orange: #e94e20;
  --paper: #fffaf1;
  font-family: 'Helvetica Neue', Arial, sans-serif;
  color: var(--ink);
  background: var(--paper);
  line-height: 1.5;
}

body,
h1,
h2,
h3,
p {
  margin: 0;
}

#app {
  display: flex;
  flex-direction: column;
  min-height: 100svh;
}

main {
  flex: 1;
}

.container {
  width: min(1120px, 89%);
  margin-inline: auto;
}

h1,
h2,
h3,
.brand {
  font-weight: 900;
  letter-spacing: -0.035em;
  line-height: 1.1;
}

a {
  color: inherit;
  text-decoration: none;
}

button {
  font: inherit;
  color: inherit;
  cursor: pointer;
}

:focus-visible {
  outline: 3px solid #2259c0;
  outline-offset: 4px;
}

.accent {
  color: var(--orange);
}
</style>

<style scoped>
header {
  border-bottom: 2px solid;
}

.header-content,
.brand,
footer,
footer a {
  display: flex;
  align-items: center;
}

.header-content {
  min-height: 70px;
  justify-content: space-between;
  flex-wrap: wrap;
}

.brand {
  gap: 8px;
  font-size: 26px;
  letter-spacing: -0.045em;
}

.brand img {
  width: 38px;
  height: auto;
}

.menu-button {
  display: grid;
  place-items: center;
  background: transparent;
  border: none;
  width: 44px;
  height: 44px;
  margin-right: -9px;
}

nav {
  display: none;
  width: 100%;
  padding-bottom: 16px;
  font-weight: 700;
}

nav.open {
  display: grid;
}

nav a {
  position: relative;
  width: fit-content;
  padding-block: 10px;
}

nav a:hover,
footer a:hover {
  color: #b7360f;
}

nav .router-link-active::after {
  content: '';
  position: absolute;
  inset: auto -3px 4px;
  height: 6px;
  border-radius: 50%;
  background: var(--orange);
  transform: rotate(-2deg);
  clip-path: polygon(0 20%, 75% 0, 100% 30%, 97% 78%, 50% 70%, 2% 100%);
}

footer {
  justify-content: space-between;
  border-top: 1px solid #cfc9bd;
  font-size: 13px;
  padding-block: 14px;
}

footer a {
  gap: 6px;
  padding-block: 12px;
  font-weight: 700;
}

@media (min-width: 760px) {
  .header-content {
    min-height: 84px;
  }

  .brand {
    font-size: 30px;
  }

  .brand img {
    width: 44px;
  }

  .menu-button {
    display: none;
  }

  nav,
  nav.open {
    display: flex;
    width: auto;
    gap: clamp(24px, 3.2vw, 46px);
    padding: 0;
  }

  footer {
    font-size: 14px;
  }
}
</style>
