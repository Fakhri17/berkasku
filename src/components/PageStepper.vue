<script setup lang="ts">
const props = defineProps<{ total: number }>()
const page = defineModel<number>({ required: true })

function jump(event: Event) {
  const input = event.target as HTMLInputElement
  const value = input.valueAsNumber
  if (Number.isInteger(value)) page.value = Math.min(props.total, Math.max(1, value))
  input.value = String(page.value)
}
</script>

<template>
  <div class="pager">
    <button type="button" :disabled="page <= 1" aria-label="Halaman sebelumnya" @click="page--">
      ←
    </button>
    <label>
      <input
        type="number"
        inputmode="numeric"
        min="1"
        :max="total"
        :value="page"
        aria-label="Nomor halaman hasil"
        @change="jump"
        @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
      />
      / {{ total }}
    </label>
    <button type="button" :disabled="page >= total" aria-label="Halaman berikutnya" @click="page++">
      →
    </button>
  </div>
</template>

<style scoped>
.pager,
label {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-weight: bold;
}

button,
input {
  border: 1.5px solid;
  background: white;
  border-radius: 9px;
  height: 40px;
  min-width: 40px;
  font: inherit;
  text-align: center;
}

input {
  width: 64px;
}
button:disabled {
  opacity: 0.35;
  cursor: default;
}
</style>
