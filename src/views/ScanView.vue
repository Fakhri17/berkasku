<script setup lang="ts">
import { computed, ref, watch, watchEffect } from 'vue'
import DownloadPanel from '@/components/DownloadPanel.vue'
import FileSizeLimit from '@/components/FileSizeLimit.vue'
import LocalPicker from '@/components/LocalPicker.vue'
import ToolIcon from '@/components/ToolIcon.vue'
import ScanPreview from '@/components/ScanPreview.vue'
import { useDownload } from '@/composables/useDownload'
import { useLocalImage } from '@/composables/useLocalImage'
import { boundedSize, fullFrame, validFrame, type ScanFilter, type ScanShape } from '@/utils/scan'
import { exportScan } from '@/utils/scanExport'

defineProps<{ title: string }>()
const { photo, fileError, loading, open, clear } = useLocalImage(boundedSize)
const canvas = ref<HTMLCanvasElement>()
const corners = ref(fullFrame())
const rotation = ref(0)
const shape = ref<ScanShape>('Otomatis')
const filter = ref<ScanFilter>('Warna')
const brightness = ref(0)
const contrast = ref(0)
const options = computed(() => {
  const points = fullFrame()
  for (let i = 0; i < 4; i++) {
    points[(i + rotation.value / 90) % 4] = { ...corners.value[i]! }
  }
  return {
    corners: points,
    shape: shape.value,
    filter: filter.value,
    brightness: brightness.value,
    contrast: contrast.value,
  }
})
const format = ref<'jpg' | 'pdf'>('jpg')
const maxBytes = ref<number | null>()
const { result, exporting, error, prepare } = useDownload(() => [
  photo.value,
  options.value,
  format.value,
  maxBytes.value,
])
const pointNames = ['kiri atas', 'kanan atas', 'kanan bawah', 'kiri bawah']
const polygon = computed(() => corners.value.map((p) => `${p.x * 100},${p.y * 100}`).join(' '))
const valid = computed(() => validFrame(corners.value))

function reset() {
  corners.value = fullFrame()
  rotation.value = 0
  brightness.value = 0
  contrast.value = 0
  shape.value = 'Otomatis'
  filter.value = 'Warna'
}

watch(photo, reset)
watchEffect(
  () => {
    const target = canvas.value
    const source = photo.value
    if (!target || !source) return
    const { width, height } = boundedSize(source.width, source.height)
    target.width = width
    target.height = height
    const ctx = target.getContext('2d', { alpha: false })!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, width, height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(source, 0, 0, width, height)
  },
  { flush: 'post' },
)

function move(index: number, dx: number, dy: number) {
  if (exporting.value) return
  const point = corners.value[index]!
  point.x = Math.min(1, Math.max(0, point.x + dx))
  point.y = Math.min(1, Math.max(0, point.y + dy))
}

function drag(event: PointerEvent, index: number) {
  const handle = event.currentTarget as HTMLButtonElement
  if (!handle.hasPointerCapture(event.pointerId) || !canvas.value) return
  const bounds = canvas.value.getBoundingClientRect()
  const point = corners.value[index]!
  move(
    index,
    (event.clientX - bounds.left) / bounds.width - point.x,
    (event.clientY - bounds.top) / bounds.height - point.y,
  )
}

function submit() {
  const target = canvas.value
  const limit = maxBytes.value
  if (!target || !valid.value || exporting.value || limit === null) return
  prepare(async (signal) => {
    const source = target.getContext('2d')!.getImageData(0, 0, target.width, target.height)
    return exportScan({ source, ...options.value }, format.value, limit, signal)
  })
}
</script>

<template>
  <div class="tool scan">
    <div class="intro">
      <div class="tool-icon"><ToolIcon name="scan" /></div>
      <div>
        <h1>{{ title }}</h1>
        <p>Potong tepi dan luruskan foto dokumen yang diambil dari sudut miring.</p>
      </div>
    </div>
    <form @submit.prevent="submit">
      <section class="panel files">
        <div class="row">
          <h2><span>1</span> {{ photo ? 'Tandai sudut' : 'Pilih dokumen' }}</h2>
          <button v-if="photo" type="button" class="clear" :disabled="exporting" @click="clear">
            Ganti foto
          </button>
        </div>
        <LocalPicker
          v-if="!photo"
          icon="scan"
          label="Pilih foto"
          :disabled="loading"
          @select="open"
        />
        <template v-else>
          <small
            >Geser empat titik ke sudut kertas. Gunakan tombol panah untuk penyesuaian kecil.</small
          >
          <div class="stage">
            <div
              class="frame"
              :style="{ width: `min(100%, ${(58 * photo.width) / photo.height}vh)` }"
            >
              <canvas ref="canvas" aria-label="Foto sumber"></canvas>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path :d="`M0 0H100V100H0Z M${polygon}Z`" fill="#201f1c99" fill-rule="evenodd" />
                <polygon
                  :points="polygon"
                  fill="none"
                  stroke="#ff602f"
                  stroke-width="3"
                  vector-effect="non-scaling-stroke"
                />
              </svg>
              <button
                v-for="(point, index) in corners"
                :key="index"
                type="button"
                class="handle"
                :disabled="exporting"
                :aria-label="`Sudut ${pointNames[index]}`"
                :style="{ left: `${point.x * 100}%`, top: `${point.y * 100}%` }"
                @pointerdown.prevent="
                  ($event.currentTarget as HTMLButtonElement).setPointerCapture($event.pointerId)
                "
                @pointermove="drag($event, index)"
                @keydown.left.prevent="move(index, -0.003, 0)"
                @keydown.right.prevent="move(index, 0.003, 0)"
                @keydown.up.prevent="move(index, 0, -0.003)"
                @keydown.down.prevent="move(index, 0, 0.003)"
              ></button>
            </div>
          </div>
          <div class="row">
            <button
              type="button"
              class="turn"
              :disabled="exporting"
              @click="rotation = (rotation + 90) % 360"
            >
              ↻ Putar hasil · {{ rotation }}°
            </button>
            <button type="button" class="clear" :disabled="exporting" @click="reset">
              Atur ulang
            </button>
          </div>
          <small v-if="!valid" class="invalid"
            >Pisahkan keempat titik dan pastikan garis tidak bersilangan.</small
          >
        </template>
        <p v-if="fileError" role="alert">{{ fileError }}</p>
        <p class="privacy">{{ loading ? 'Membuka foto…' : 'Foto diproses di perangkatmu.' }}</p>
      </section>
      <section class="panel settings">
        <h2><span>2</span> Atur hasil scan</h2>
        <ScanPreview v-if="photo && valid" :photo="photo" :options="options" />
        <fieldset v-if="photo" class="adjustments" :disabled="exporting">
          <legend>Koreksi cahaya</legend>
          <label
            >Kecerahan <output>{{ brightness }}</output>
            <input v-model.number="brightness" type="range" min="-80" max="80" />
          </label>
          <label
            >Kontras <output>{{ contrast }}</output>
            <input v-model.number="contrast" type="range" min="-60" max="100" />
          </label>
        </fieldset>
        <fieldset :disabled="exporting">
          <legend>Proporsi dokumen</legend>
          <div class="levels">
            <label
              v-for="option in ['Otomatis', 'A4', 'KTP']"
              :key="option"
              :class="{ active: shape === option }"
            >
              <input v-model="shape" type="radio" name="shape" :value="option" />{{ option }}
            </label>
          </div>
          <small>Otomatis mengikuti panjang sisi yang ditandai.</small>
        </fieldset>
        <fieldset :disabled="exporting">
          <legend>Filter</legend>
          <div class="levels">
            <label
              v-for="option in ['Warna', 'Abu-abu', 'Teks']"
              :key="option"
              :class="{ active: filter === option }"
            >
              <input v-model="filter" type="radio" name="filter" :value="option" />{{ option }}
            </label>
          </div>
          <small>{{
            filter === 'Teks'
              ? 'Hitam putih kontras tinggi. Periksa tulisan tipis yang bisa hilang.'
              : 'Pilih Warna untuk menjaga warna stempel dan tanda tangan.'
          }}</small>
        </fieldset>
        <fieldset :disabled="exporting">
          <legend>Format hasil</legend>
          <div class="formats">
            <label
              v-for="option in ['jpg', 'pdf']"
              :key="option"
              :class="{ active: format === option }"
            >
              <input v-model="format" type="radio" name="format" :value="option" />{{
                option.toUpperCase()
              }}
            </label>
          </div>
        </fieldset>
        <FileSizeLimit v-model="maxBytes" label="Ukuran maksimal hasil" :disabled="exporting" />
        <button
          class="primary"
          type="submit"
          :disabled="!photo || exporting || !valid || maxBytes === null"
        >
          {{ exporting ? 'Meluruskan dokumen…' : 'Tinjau hasil akhir →' }}
        </button>
        <p v-if="error" role="alert">{{ error }}</p>
      </section>
    </form>
    <DownloadPanel v-if="result" :result="result" name="scan-dokumen" :format="format" />
  </div>
</template>

<style scoped src="./tool.css"></style>
<style scoped>
.tool.scan {
  --tool-color: #ffb29c;
}

.stage {
  padding: 24px;
  border-radius: 14px;
  background: #ede7df;
}

.frame {
  position: relative;
  margin: auto;
}

.adjustments label {
  display: grid;
  grid-template-columns: 1fr auto;
  margin-top: 8px;
  font-size: 14px;
}
.adjustments input {
  grid-column: 1 / -1;
  width: 100%;
  height: 28px;
  margin: 0;
  accent-color: #bd401d;
}
@media (min-width: 860px) {
  .files:has(canvas) {
    align-self: start;
    position: sticky;
    top: 12px;
  }
}

canvas {
  display: block;
  width: 100%;
}

.frame svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.handle {
  position: absolute;
  width: 42px;
  height: 42px;
  transform: translate(-50%, -50%);
  touch-action: none;
  cursor: move;
}

.handle::after {
  content: '';
  display: block;
  width: 17px;
  height: 17px;
  border: 3px solid white;
  border-radius: 50%;
  margin: auto;
  background: var(--orange);
  box-shadow: 0 0 0 2px var(--ink);
}

.turn {
  border: 2px solid;
  border-radius: 10px;
  padding: 8px;
  font-weight: bold;
}
</style>
