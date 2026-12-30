<script setup lang="ts">
import { computed, ref, shallowRef, watch, watchEffect } from 'vue'
import DownloadPanel from '@/components/DownloadPanel.vue'
import LocalPicker from '@/components/LocalPicker.vue'
import ToolIcon from '@/components/ToolIcon.vue'
import { useDownload } from '@/composables/useDownload'
import { useLocalImage } from '@/composables/useLocalImage'
import { photoSizes, renderPhoto, sourceDpi, type PhotoSize } from '@/utils/passportPhoto'
import { usePhotoCrop } from '@/composables/usePhotoCrop'
import type { PrintPositions } from '@/utils/printPdf'
import { takePhoto } from '@/utils/photoTransfer'
import { papers, capacity, printLayout, type Paper } from '@/utils/printLayout'

defineProps<{ title: string }>()
const { photo, fileError, open, loading, clear } = useLocalImage()
const transfer = shallowRef(takePhoto())
const paper = ref<Paper>(papers[1])
const guides = ref(true)
const canvas = ref<HTMLCanvasElement>()
const page = ref(0)
const cropCanvas = ref<HTMLCanvasElement>()
const crops = photoSizes.map((size) => usePhotoCrop(photo, ref<PhotoSize>(size)))
const selected = ref(1)
const crop = computed(() => crops[selected.value]!)
const positions = computed<PrintPositions>(() =>
  Object.fromEntries(photoSizes.map((size, i) => [size.label, { ...crops[i]!.position }])),
)
const orders = ref(
  photoSizes.map((size) => ({
    size,
    count: size.label === (transfer.value?.size.label ?? '3×4') ? 4 : 0,
  })),
)
const valid = computed(() =>
  orders.value.every((o) => Number.isInteger(o.count) && o.count >= 0 && o.count <= 100),
)
const sheets = computed(() => printLayout(paper.value, orders.value))
const copies = computed(() => sheets.value.reduce((total, sheet) => total + sheet.length, 0))
watch(
  sheets,
  () => {
    const first = orders.value.findIndex((order) => order.count > 0)
    if (first >= 0 && !orders.value[selected.value]?.count) selected.value = first
  },
  { immediate: true },
)
const lowResolution = computed(() => {
  const image = photo.value
  return (
    image &&
    orders.value.some(
      (o) =>
        o.count > 0 &&
        Math.round(sourceDpi(image, o.size, positions.value[o.size.label]!.zoom)) < 300,
    )
  )
})
const { result, exporting, error, prepare } = useDownload(() => [
  photo.value,
  paper.value,
  guides.value,
  orders.value,
  positions.value,
])
if (transfer.value) open([transfer.value.file])

function selectPhoto(files: File[]) {
  transfer.value = undefined
  open(files)
}

function changePhoto() {
  transfer.value = undefined
  clear()
}

function fill(size: PhotoSize) {
  for (const order of orders.value) {
    order.count = size.label === order.size.label ? capacity(paper.value, size) : 0
  }
}

watch(sheets, () => (page.value = 0))
watch(selected, (index) => {
  const sheet = sheets.value.findIndex((items) =>
    items.some((item) => item.size.label === photoSizes[index]!.label),
  )
  if (sheet >= 0) page.value = sheet
})
watchEffect(
  () => {
    if (!cropCanvas.value || !photo.value) return
    renderPhoto(cropCanvas.value, {
      photo: photo.value,
      size: photoSizes[selected.value]!,
      position: crop.value.position,
      color: '',
    })
  },
  { flush: 'post' },
)

watchEffect(
  () => {
    const target = canvas.value
    const image = photo.value
    const sheet = sheets.value[page.value]
    if (!target || !image || !sheet) return
    const ctx = target.getContext('2d')!
    const scale = 1100 / paper.value.height
    target.width = Math.round(paper.value.width * scale)
    target.height = 1100
    ctx.scale(scale, scale)
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, paper.value.width + 1, paper.value.height)
    ctx.strokeStyle = '#888'
    ctx.lineWidth = 0.15
    const previews = new Map<string, HTMLCanvasElement>()
    for (const { x, y, size } of sheet) {
      const width = size.width * 10
      const height = size.height * 10
      let preview = previews.get(size.label)
      if (!preview) {
        preview = document.createElement('canvas')
        renderPhoto(
          preview,
          { photo: image, size, position: positions.value[size.label]!, color: '' },
          220,
        )
        previews.set(size.label, preview)
      }
      ctx.drawImage(preview, x, y, width, height)
      if (guides.value) ctx.strokeRect(x, y, width, height)
    }
  },
  { flush: 'post' },
)

function submit() {
  const input = photo.value
  if (!input || !copies.value || exporting.value) return
  prepare(async (signal) => {
    const { printPdf } = await import('@/utils/printPdf')
    signal.throwIfAborted()
    const file = await printPdf(
      input,
      paper.value,
      sheets.value,
      guides.value,
      signal,
      positions.value,
      transfer.value,
    )
    return {
      file,
      detail: `${copies.value} foto · ${sheets.value.length} lembar ${paper.value.label}`,
    }
  })
}
</script>

<template>
  <div class="tool print">
    <div class="intro">
      <div class="tool-icon"><ToolIcon name="print" /></div>
      <div>
        <h1>{{ title }}</h1>
        <p>
          Campur beberapa ukuran pas foto dalam satu PDF. Sisa foto otomatis masuk ke lembar
          berikutnya.
        </p>
      </div>
    </div>
    <form @submit.prevent="submit">
      <section class="panel files">
        <div class="row">
          <h2><span>1</span> {{ photo ? 'Pratinjau cetak' : 'Pilih pas foto' }}</h2>
          <button
            v-if="photo"
            type="button"
            class="clear"
            :disabled="exporting"
            @click="changePhoto"
          >
            Ganti foto
          </button>
        </div>
        <LocalPicker
          v-if="!photo"
          icon="print"
          label="Pilih foto"
          :disabled="loading"
          @select="selectPhoto"
        />
        <template v-else-if="copies">
          <div class="sizes" aria-label="Ukuran foto yang diedit">
            <button
              v-for="(order, index) in orders"
              :key="order.size.label"
              type="button"
              :disabled="!order.count || exporting"
              :aria-pressed="selected === index"
              @click="selected = index"
            >
              {{ order.size.label }} cm
            </button>
          </div>
          <div class="studio">
            <div class="stage">
              <b>Geser foto</b>
              <canvas
                ref="cropCanvas"
                class="crop"
                tabindex="0"
                aria-label="Posisi pas foto. Geser, cubit, atau gunakan tombol panah."
                @pointerdown="!exporting && crop.pointerDown($event)"
                @pointermove="!exporting && crop.pointerMove($event)"
                @pointerup="crop.pointerUp($event)"
                @pointercancel="crop.pointerUp($event)"
                @lostpointercapture="crop.pointerUp($event)"
                @keydown.left.prevent="!exporting && crop.move(-0.02, 0)"
                @keydown.right.prevent="!exporting && crop.move(0.02, 0)"
                @keydown.up.prevent="!exporting && crop.move(0, -0.02)"
                @keydown.down.prevent="!exporting && crop.move(0, 0.02)"
              ></canvas>
            </div>
            <div class="stage">
              <b>Lembar {{ paper.label }}</b>
              <canvas
                ref="canvas"
                class="sheet"
                :aria-label="`Lembar ${page + 1} berisi ${sheets[page]?.length} foto`"
              ></canvas>
            </div>
          </div>
          <div class="row">
            <label class="scale">
              Zoom {{ Math.round(crop.position.zoom * 100) }}%
              <input
                type="range"
                min="1"
                max="3"
                step="0.01"
                :disabled="exporting"
                :value="crop.position.zoom"
                @input="crop.zoom(($event.target as HTMLInputElement).valueAsNumber)"
              />
            </label>
            <button type="button" class="clear" :disabled="exporting" @click="crop.reset()">
              Atur ulang
            </button>
          </div>
          <div v-if="sheets.length > 1" class="row pagination">
            <button type="button" :disabled="!page" aria-label="Lembar sebelumnya" @click="page--">
              ←
            </button>
            Lembar {{ page + 1 }} dari {{ sheets.length }}
            <button
              type="button"
              :disabled="page >= sheets.length - 1"
              aria-label="Lembar berikutnya"
              @click="page++"
            >
              →
            </button>
          </div>
          <small
            >Geser atau cubit foto di kiri. Semua salinan ukuran
            {{ photoSizes[selected]?.label }} cm mengikuti perubahan ini. Tambahkan jumlah salinan
            untuk mengedit ukuran lain.</small
          >
        </template>
        <small v-else>Isi jumlah foto untuk melihat pratinjau.</small>
        <p v-if="fileError" role="alert">{{ fileError }}</p>
        <p class="privacy">{{ loading ? 'Membuka foto…' : 'Foto diproses di perangkatmu.' }}</p>
      </section>
      <section class="panel settings">
        <h2><span>2</span> Susun lembar</h2>
        <fieldset :disabled="exporting">
          <legend>Ukuran kertas</legend>
          <div class="levels">
            <label
              v-for="option in papers"
              :key="option.label"
              :class="{ active: paper.label === option.label }"
            >
              <input v-model="paper" type="radio" name="paper" :value="option" />{{ option.label }}
            </label>
          </div>
          <small>{{ paper.width }} × {{ paper.height }} mm · Tepi 5 mm · Jarak 3 mm</small>
        </fieldset>
        <fieldset :disabled="exporting">
          <legend>Jumlah salinan</legend>
          <div v-for="item in orders" :key="item.size.label" class="quantity">
            <label>
              {{ item.size.label }} cm
              <input
                v-model.number="item.count"
                type="number"
                required
                min="0"
                max="100"
                step="1"
                inputmode="numeric"
              />
            </label>
            <button type="button" class="fill" @click="fill(item.size)">
              Isi {{ capacity(paper, item.size) }}
            </button>
          </div>
          <small
            >Tombol “Isi” memenuhi satu lembar dengan satu ukuran dan mengatur ukuran lain ke
            nol.</small
          >
          <small v-if="!valid || !copies" class="invalid"
            >Isi 0–100 per ukuran, minimal satu foto.</small
          >
          <label class="guides"
            ><input v-model="guides" type="checkbox" /> Garis potong tipis</label
          >
        </fieldset>
        <p role="status">
          <b>{{ copies }} foto · {{ sheets.length }} lembar {{ paper.label }}</b>
        </p>
        <small v-if="lowResolution" class="invalid"
          >Resolusi asli di bawah 300 DPI untuk sebagian ukuran. Hasil bisa buram.</small
        >
        <small
          >Pilih kertas yang sama saat mencetak. Gunakan skala 100% atau “Ukuran sebenarnya”.</small
        >
        <button class="primary" type="submit" :disabled="exporting || !photo || !copies">
          {{ exporting ? 'Menyusun foto…' : 'Tinjau PDF cetak →' }}
        </button>
        <p v-if="error" role="alert">{{ error }}</p>
      </section>
    </form>
    <DownloadPanel v-if="result" :result="result" :name="`pas-foto-${paper.label}`" format="pdf" />
  </div>
</template>

<style scoped src="./tool.css"></style>
<style scoped>
.tool.print {
  --tool-color: #ffc3df;
}

.studio,
.sizes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.sizes {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.sizes button {
  font-size: 14px;
  font-weight: bold;
  padding-block: 10px;
  border: 1.5px solid;
  border-radius: 10px;
}
.sizes button[aria-pressed='true'] {
  background: var(--tool-color);
  box-shadow: 2px 2px var(--ink);
}
.stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  font-size: 14px;
  gap: 12px;
  padding: clamp(8px, 1.2vw, 16px);
  background: #f5eaf0;
  border-radius: 14px;
}

.crop {
  cursor: grab;
  touch-action: none;
}
.crop:active {
  cursor: grabbing;
}
.scale {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  flex: 1;
  gap: 8px;
  font-weight: bold;
  font-size: 14px;
}
.scale input {
  flex: 1;
  min-width: 90px;
  height: 34px;
  accent-color: #a13069;
}
canvas {
  display: block;
  width: 100%;
  max-width: 100%;
  height: auto;
  margin: auto;
  box-shadow: 1px 2px 6px #201f1c44;
}

.pagination {
  justify-content: center;
}

.pagination button,
.fill {
  border: 1.5px solid;
  border-radius: 10px;
  padding: 8px 12px;
  font-weight: bold;
  min-height: 42px;
}

.quantity,
.quantity label,
.guides {
  display: flex;
  align-items: center;
  gap: 10px;
}

.quantity {
  margin-block: 10px;
}

.quantity label {
  justify-content: space-between;
  flex: 1;
}

.quantity input {
  width: 74px;
  padding: 8px;
  font: inherit;
  border-radius: 10px;
  border: 2px solid;
}

.fill {
  background: #ffe6f2;
  width: 78px;
  font-size: 14px;
}

.guides {
  margin-block: 16px;
}

.guides input {
  width: 18px;
  height: 18px;
  accent-color: var(--ink);
}

.settings small {
  margin-top: 6px;
}
</style>
