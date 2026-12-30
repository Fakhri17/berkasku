<script setup lang="ts">
import type { tools } from '@/tools'

defineProps<{ name: (typeof tools)[number]['icon'] }>()
</script>

<template>
  <svg
    width="62"
    height="62"
    viewBox="0 0 64 64"
    stroke="currentColor"
    stroke-width="2.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    fill="none"
    aria-hidden="true"
  >
    <g v-if="name === 'compress'">
      <g transform="translate(6 6) scale(.8) rotate(-9 32 32)">
        <path d="M17 14h23l11 11v31H17Z" fill="currentColor" />
        <path d="M14 10h23l11 11v31H14Z" fill="var(--paper)" />
        <path d="M37 10v11h11M22 30h18M22 37h12" />
      </g>
      <path d="M2 19h11V8M2 8l11 11M62 45H51v11m0-11 11 11" stroke-width="3.6" />
    </g>
    <g v-else-if="name === 'photo'">
      <path d="M4 17V5h12m32 0h12v12M4 47v12h12m32 0h12V47" stroke-width="3.2" />
      <rect x="16" y="13" width="35" height="42" rx="4" fill="currentColor" />
      <rect x="13" y="10" width="35" height="42" rx="4" fill="var(--paper)" />
      <circle cx="30.5" cy="24.5" r="6.6" fill="#b5a5ff" />
      <path d="M19 45c0-14 23-14 23 0Z" fill="#b5a5ff" />
    </g>
    <g v-else>
      <g transform="rotate(-15 32 32)">
        <path d="M24 34c4-9-3-12-3-20a11 11 0 0 1 22 0c0 8-7 11-3 20" fill="var(--paper)" />
        <path d="M15 41h36v9H15Z" fill="currentColor" />
        <path d="M9 44v-5q0-7 8-7h30q8 0 8 7v5Z" fill="var(--paper)" />
        <path d="M28 12q1-3 4-3" />
      </g>
      <path d="M13 60h41" stroke-width="3.4" />
    </g>
  </svg>
</template>

<style scoped>
svg {
  width: clamp(50px, 5vw, 62px);
  height: auto;
}
</style>
