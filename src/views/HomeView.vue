<script setup lang="ts">
import { tools } from '@/tools'
import ToolIcon from '@/components/ToolIcon.vue'
</script>

<template>
  <section class="hero" aria-labelledby="headline">
    <div>
      <h1 id="headline">Urus berkas<br /><span class="accent">di sini aja.</span></h1>
      <p class="intro">
        Untuk kerja, kuliah, atau keperluan sehari-hari, kamu bisa atur PDF, kompres gambar,
        dan bikin pas foto langsung dari HP atau laptop.
      </p>
      <p class="privacy">
        <svg width="24" height="26" viewBox="0 0 24 26" aria-hidden="true">
          <g stroke="currentColor" stroke-width="2" stroke-linejoin="round">
            <path d="M12 2Q7 5 2.5 5v7q0 7 9.5 12 9.5-5 9.5-12V5Q17 5 12 2Z" fill="#74d6a4" />
            <path d="m7.5 12 3.2 3.2 5.9-6" fill="none" stroke-linecap="round" />
          </g>
        </svg>
        File tidak diupload ke server.
      </p>
    </div>
    <img class="mascot" src="@/assets/folder.svg" width="480" height="360" alt="" />
  </section>

  <section class="tools" aria-labelledby="tools-title">
    <h2 id="tools-title">
      Pilih alat
      <svg width="58" height="34" viewBox="0 0 58 34" fill="none" aria-hidden="true">
        <path
          d="M3 8C20 0 41 6 46 28M34 21l13 9 8-14"
          stroke="currentColor"
          stroke-width="3.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </h2>
    <div class="cards">
      <RouterLink
        v-for="tool in tools"
        :key="tool.path"
        :to="tool.path"
        :class="['card', tool.icon]"
      >
        <div class="icons">
          <ToolIcon :name="tool.icon" />
          <svg class="arrow" width="42" height="42" viewBox="0 0 42 42" aria-hidden="true">
            <circle
              cx="21"
              cy="21"
              r="19.75"
              fill="var(--paper)"
              stroke="currentColor"
              stroke-width="2.2"
            />
            <path
              d="M13.5 28.5l15-15m-14 0h14v14"
              fill="none"
              stroke="currentColor"
              stroke-width="2.8"
              stroke-linejoin="round"
              stroke-linecap="round"
            />
          </svg>
        </div>
        <h3>{{ tool.title }}</h3>
        <p>{{ tool.description }}</p>
      </RouterLink>
    </div>
  </section>
</template>

<style scoped>
.hero {
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  text-align: center;
  padding-block: 22px 36px;
  gap: 12px;
}

.mascot {
  width: min(60%, 236px);
  height: auto;
}

h1 {
  font-size: clamp(36px, 12.6vw, 64px);
  line-height: 1.04;
  letter-spacing: -0.045em;
}

.intro {
  max-width: 49ch;
  font-size: 16px;
  margin-top: 18px;
  color: #443f39;
  text-wrap: pretty;
}

.privacy {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  margin-top: 16px;
  font-size: 14px;
  font-weight: 700;
}

.tools {
  padding-bottom: 54px;
}

h2 {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 20px;
  font-size: clamp(28px, 3vw, 36px);
}

h2 svg {
  width: 1.55em;
  transform: translateY(6px);
}

.cards {
  display: grid;
  gap: 20px;
}

.card {
  border: 2px solid;
  border-radius: 20px;
  padding: 20px;
  box-shadow: 4px 5px var(--ink);
}

.compress {
  background: #ffdf79;
}

.photo {
  background: #ccc1ff;
}

.stamp {
  background: #9de4c7;
}

.scan {
  background: #ffb29c;
}

.pages {
  background: #a9d9ff;
}

.print {
  background: #ffc3df;
}

.icons {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 14px;
}

.arrow {
  width: 38px;
  height: auto;
}

h3 {
  font-size: 24px;
  margin-bottom: 8px;
}

.card p {
  text-wrap: pretty;
}

@media (min-width: 760px) {
  .hero {
    flex-direction: row;
    justify-content: space-between;
    padding-block: clamp(40px, 4vw, 62px) clamp(36px, 3.5vw, 56px);
    text-align: left;
    gap: 4%;
  }

  h1 {
    font-size: clamp(51px, 6.65vw, 86px);
  }

  .intro {
    font-size: clamp(17px, 1.5vw, 20px);
    margin-top: 24px;
    max-width: 47ch;
  }

  .privacy {
    justify-content: flex-start;
    font-size: 16px;
    margin-top: 20px;
  }

  .mascot {
    width: 43%;
    margin-right: 2%;
  }

  .cards {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: clamp(16px, 2vw, 28px);
  }

  .card {
    padding: clamp(16px, 2vw, 28px);
  }

  .icons {
    margin-bottom: 24px;
  }

  .arrow {
    width: 42px;
  }

  h3 {
    font-size: clamp(17px, 2.15vw, 28px);
    margin-bottom: 10px;
  }
}

@media (min-width: 1000px) and (max-height: 800px) {
  .hero {
    padding-block: 28px;
  }

  .mascot {
    width: 39%;
    margin-right: 4%;
  }

  .icons {
    margin-bottom: 16px;
  }
}

@media (hover: hover) {
  .card:hover {
    transform: translate(-2px, -3px);
    box-shadow: 6px 8px var(--ink);
  }
}

.card:active {
  transform: translate(3px, 3px);
  box-shadow: 1px 2px var(--ink);
}

@media (prefers-reduced-motion: no-preference) {
  .card {
    transition:
      transform 150ms ease,
      box-shadow 150ms ease;
  }
}
</style>
