<script setup lang="ts">
import { ref, shallowRef, watch } from 'vue'
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import PageStepper from './PageStepper.vue'

const props = defineProps<{ file: Blob; page?: number; rotation?: number }>()
const current = ref(1)
const pdf = shallowRef<PDFDocumentProxy>()
const screen = ref<HTMLDivElement>()
const zoom = ref(1)
const loading = ref(true)
const failed = ref(false)

watch(
  () => props.file,
  async (file, _, cleanup) => {
    let stopped = false
    let task: PDFDocumentLoadingTask | undefined
    cleanup(() => {
      stopped = true
      void task?.destroy().catch(() => undefined)
    })
    pdf.value = undefined
    current.value = 1
    failed.value = false
    loading.value = true
    try {
      const [{ openPreview }, bytes] = await Promise.all([
        import('@/utils/pdfPreview'),
        file.arrayBuffer(),
      ])
      if (stopped) return
      task = openPreview(bytes)
      const document = await task.promise
      if (!stopped) pdf.value = document
    } catch {
      if (!stopped) {
        failed.value = true
        loading.value = false
      }
    }
  },
  { immediate: true },
)

watch(
  [pdf, () => props.page ?? current.value, () => props.rotation ?? 0],
  async ([source, number, rotation], _, cleanup) => {
    if (!source) return
    let stopped = false
    let render: RenderTask | undefined
    cleanup(() => {
      stopped = true
      render?.cancel()
    })
    loading.value = true
    failed.value = false
    try {
      const page = await source.getPage(number)
      if (stopped) return
      const angle = (page.rotate + rotation) % 360
      const base = page.getViewport({ scale: 1, rotation: angle })
      const viewport = page.getViewport({
        scale: 1800 / Math.max(base.width, base.height),
        rotation: angle,
      })
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      canvas.setAttribute('aria-label', `Isi PDF halaman ${number}`)
      render = page.render({ canvas, viewport })
      await render.promise
      if (stopped) return
      screen.value?.replaceChildren(canvas)
      screen.value?.scrollTo(0, 0)
      page.cleanup()
    } catch {
      if (!stopped) failed.value = true
    } finally {
      if (!stopped) loading.value = false
    }
  },
  { flush: 'post' },
)
</script>

<template>
  <div class="pdf-preview">
    <div class="toolbar">
      <PageStepper v-if="page === undefined && pdf" v-model="current" :total="pdf.numPages" />
      <div class="zoom">
        <button type="button" :disabled="zoom <= 1" aria-label="Perkecil PDF" @click="zoom -= 0.5">
          −
        </button>
        <button type="button" aria-label="Pas di layar" @click="zoom = 1">{{ zoom * 100 }}%</button>
        <button type="button" :disabled="zoom >= 3" aria-label="Perbesar PDF" @click="zoom += 0.5">
          +
        </button>
      </div>
    </div>
    <div class="paper" :aria-busy="loading">
      <div
        ref="screen"
        class="screen"
        :style="{ '--zoom': zoom }"
        :class="{ hidden: loading || failed }"
        tabindex="0"
      ></div>
      <p v-if="loading" role="status">Memuat halaman…</p>
      <p v-else-if="failed" role="alert">
        Halaman ini tidak dapat ditampilkan. Periksa PDF dengan pembaca PDF di perangkatmu.
      </p>
    </div>
  </div>
</template>

<style scoped>
.pdf-preview {
  min-width: 0;
}
.toolbar,
.zoom {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
}
.toolbar {
  margin-bottom: 10px;
  gap: 10px 20px;
}
button {
  height: 40px;
  min-width: 40px;
  font-weight: bold;
  border: 1.5px solid;
  background: white;
  border-radius: 9px;
}
button:disabled {
  cursor: default;
  opacity: 0.35;
}
.paper {
  position: relative;
  background: #e9edf2;
  border: 1px solid #ccd2d8;
  border-radius: 14px;
  padding: 10px;
}
.screen {
  overflow: auto;
  max-height: 56vh;
  min-height: 180px;
}
.screen :deep(canvas) {
  display: block;
  margin: auto;
  max-width: calc(100% * var(--zoom));
  max-height: calc(55vh * var(--zoom));
  box-shadow: 1px 2px 6px #201f1c30;
}
.hidden {
  visibility: hidden;
}
.paper p {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  text-align: center;
  padding: 12px;
  font-size: 14px;
}
</style>
