<script setup lang="ts">
import { ref, watchEffect } from 'vue'
import { fileSize } from '@/utils/documents'

defineProps<{ label: string; disabled: boolean }>()

const maxBytes = defineModel<number | null>()
const enabled = ref(false)
const target = ref<number | string>('')
const badInput = ref(false)

watchEffect(() => {
  if (!enabled.value || (target.value === '' && !badInput.value)) {
    maxBytes.value = undefined
    return
  }
  const bytes = Number(target.value) * 1024
  const valid = Number.isInteger(target.value) && bytes > 0 && Number.isSafeInteger(bytes)
  maxBytes.value = valid ? bytes : null
})
</script>

<template>
  <label class="toggle">
    <input v-model="enabled" type="checkbox" :disabled="disabled" @change="badInput = false" />
    Batasi ukuran file
  </label>
  <div v-if="enabled">
    <label for="limit">{{ label }}</label>
    <div class="limit">
      <input
        id="limit"
        v-model.number="target"
        type="number"
        inputmode="numeric"
        min="1"
        step="1"
        placeholder="Tanpa batas"
        @input="badInput = ($event.target as HTMLInputElement).validity.badInput"
        :disabled="disabled"
        :aria-invalid="maxBytes === null"
        aria-describedby="hint"
      />
      <b>KB</b>
    </div>
    <small id="hint">
      <template v-if="maxBytes === undefined">Ukuran file mengikuti hasil pemrosesan.</template>
      <span v-else-if="maxBytes === null">Masukkan bilangan bulat minimal 1 KB.</span>
      <template v-else-if="maxBytes >= 1024 ** 2">
        Batas ukuran: {{ fileSize(maxBytes) }}
      </template>
      <template v-else>1 KB = 1.024 byte</template>
    </small>
  </div>
</template>

<style scoped>
.toggle {
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  margin-block: 10px 4px;
  cursor: pointer;
  font-size: 15px;
}

.toggle input {
  accent-color: var(--ink);
  width: 18px;
  height: 18px;
  margin: 0;
}

label[for] {
  font-weight: bold;
}

.limit {
  position: relative;
  margin-block: 8px;
}

.limit input {
  border: 2px solid var(--ink);
  border-radius: 10px;
  padding: 12px 50px 12px 14px;
  width: 100%;
  font-size: 18px;
  font-weight: 700;
  color: inherit;
}

.limit b {
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
}

small {
  font-size: 14px;
  color: #554f45;
}

small span {
  color: #a12b0f;
}
</style>
