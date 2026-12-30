<script setup lang="ts">
import { ref, watch } from 'vue'
import type { ScanOptions } from '@/utils/scan'

const props = defineProps<{ photo: ImageBitmap; options: ScanOptions }>()
const canvas = ref<HTMLCanvasElement>()
const zoom = ref(false)
const failed = ref(false)
const ready = ref(false)

watch(
  () => props.photo,
  (photo, _, cleanup) => {
    const worker = new Worker(new URL('../utils/scan.worker.ts', import.meta.url), {
      type: 'module',
    })
    const scaled = document.createElement('canvas')
    const scale = Math.min(1, 840 / Math.max(photo.width, photo.height))
    scaled.width = Math.max(1, Math.round(photo.width * scale))
    scaled.height = Math.max(1, Math.round(photo.height * scale))
    const ctx = scaled.getContext('2d', { alpha: false })!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, scaled.width, scaled.height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(photo, 0, 0, scaled.width, scaled.height)
    const source = ctx.getImageData(0, 0, scaled.width, scaled.height)
    scaled.width = 0
    let pending: ScanOptions | undefined
    let busy = true
    ready.value = false
    failed.value = false
    worker.onerror = () => (failed.value = true)
    worker.onmessage = ({ data }: MessageEvent<ImageData>) => {
      const target = canvas.value
      if (!target) return
      target.width = data.width
      target.height = data.height
      target.getContext('2d')!.putImageData(data, 0, 0)
      ready.value = true
      if (pending) {
        worker.postMessage(pending)
        pending = undefined
      } else busy = false
    }
    worker.postMessage({ ...props.options, source }, [source.data.buffer])
    const stop = watch(
      () => props.options,
      (options) => {
        if (busy) pending = options
        else {
          busy = true
          worker.postMessage(options)
        }
      },
    )
    cleanup(() => {
      stop()
      worker.terminate()
    })
  },
  { immediate: true },
)
</script>

<template>
  <div class="live">
    <div class="bar">
      <b>Pratinjau langsung</b>
      <button type="button" :disabled="!ready" @click="zoom = !zoom">
        {{ zoom ? 'Pas di layar' : 'Perbesar' }}
      </button>
    </div>
    <div class="stage" tabindex="0">
      <p v-if="failed" role="alert">Pratinjau gagal dimuat. Coba buka kembali foto.</p>
      <p v-else-if="!ready" role="status">Menyiapkan pratinjau…</p>
      <canvas
        v-show="ready && !failed"
        ref="canvas"
        :class="{ zoom }"
        aria-label="Pratinjau koreksi dokumen"
      ></canvas>
    </div>
  </div>
</template>

<style scoped>
.live {
  margin-top: 14px;
  min-width: 0;
}
.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 6px;
}
button {
  border: 0;
  background: transparent;
  font-size: 14px;
  text-decoration: underline;
  min-height: 36px;
}
.stage {
  background: #ede7df;
  padding: 12px;
  border-radius: 12px;
  overflow: auto;
  height: clamp(210px, 34vh, 380px);
  display: flex;
}
canvas,
p {
  margin: auto;
  flex: none;
}
canvas:not(.zoom) {
  max-width: 100%;
  max-height: 100%;
}
</style>
