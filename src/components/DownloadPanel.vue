<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Download } from '@/composables/useDownload'
import { fileSize } from '@/utils/documents'
import PdfPreview from './PdfPreview.vue'

const props = defineProps<{ result: Download; name: string; format: 'jpg' | 'pdf' }>()
const panel = ref<HTMLElement>()
const name = ref(props.name)
const zoom = ref(false)
const filename = computed(() => {
  const base = name.value
    .normalize()
    .replace(/[^\p{L}\p{N}\p{M} _-]+/gu, '-')
    .trim()
  return `${base || props.name}.${props.format}`
})
onMounted(() => panel.value?.focus())
</script>

<template>
  <section ref="panel" class="panel results" tabindex="-1">
    <h2>Pratinjau hasil akhir</h2>
    <p>
      {{ result.detail }} · <b>{{ fileSize(result.bytes) }}</b>
    </p>
    <template v-if="result.preview">
      <button type="button" class="clear" @click="zoom = !zoom">
        {{ zoom ? 'Pas di layar' : 'Periksa ukuran asli' }}
      </button>
      <div class="viewer">
        <img :src="result.preview" :class="{ zoomed: zoom }" alt="Hasil scan dokumen" />
      </div>
    </template>
    <PdfPreview v-else-if="format === 'pdf'" :file="result.file" />
    <small>Perlu koreksi? Ubah pengaturan di atas lalu tinjau kembali.</small>
    <div class="result-row">
      <label>
        Nama file
        <input v-model="name" type="text" maxlength="64" :placeholder="props.name" />
        <small>{{ filename }}</small>
      </label>
      <a class="primary" :href="result.url" :download="filename">
        Unduh {{ format.toUpperCase() }} ↓
      </a>
    </div>
  </section>
</template>

<style scoped src="../views/tool.css"></style>
<style scoped>
.results {
  --gap: 26px;
}

.results > small {
  margin-block: 16px;
}

label {
  font-weight: bold;
  overflow-wrap: anywhere;
  width: min(100%, 380px);
}

input {
  display: block;
  font: inherit;
  width: 100%;
  border: 2px solid;
  border-radius: 10px;
  padding: 10px;
  margin-block: 6px;
}

.viewer {
  margin-bottom: 18px;
}
</style>
