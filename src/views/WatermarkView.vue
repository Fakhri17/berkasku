<script setup lang="ts">
import { ref } from 'vue'
import ToolIcon from '@/components/ToolIcon.vue'
import { useWatermark } from '@/composables/useWatermark'
import { fileSize } from '@/utils/documents'

defineProps<{ title: string }>()

const picker = ref<HTMLInputElement>()
const colors = { Hitam: '#171717', Putih: '#ffffff', Merah: '#d52228', Biru: '#1455b7' }
const sliders = [
  { key: 'size', label: 'Ukuran teks', min: 1, max: 8, step: 0.5, unit: '%' },
  { key: 'transparency', label: 'Transparansi', min: 0, max: 90, step: 5, unit: '%' },
  { key: 'angle', label: 'Sudut', min: -90, max: 90, step: 1, unit: '°' },
] as const
const {
  source,
  canvas,
  mark,
  blocks,
  drawing,
  draft,
  zoom,
  busy,
  error,
  result,
  format,
  canSave,
  pickImage,
  clearImage,
  beginBlock,
  updateBlock,
  finishBlock,
  cancelBlock,
  download,
} = useWatermark()
</script>

<template>
  <div class="tool watermark">
    <div class="intro">
      <div class="tool-icon"><ToolIcon name="stamp" /></div>
      <div>
        <h1>{{ title }}</h1>
        <p>Tandai tujuan penggunaan dokumen dan tutupi data pribadi yang tidak diperlukan.</p>
      </div>
    </div>

    <form @submit.prevent="download">
      <section class="panel files">
        <div class="row">
          <h2><span>1</span> {{ source ? 'Pratinjau' : 'Pilih gambar' }}</h2>
          <button v-if="source" type="button" class="clear" :disabled="busy" @click="clearImage">
            Ganti gambar
          </button>
        </div>
        <input
          ref="picker"
          type="file"
          hidden
          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
          @change="pickImage"
        />
        <button
          v-if="!source"
          type="button"
          class="picker"
          :disabled="busy"
          @click="picker?.click()"
        >
          <svg width="112" height="94" viewBox="0 0 112 94" fill="none" aria-hidden="true">
            <g
              stroke="currentColor"
              stroke-linejoin="round"
              stroke-linecap="round"
              stroke-width="3"
            >
              <g transform="rotate(-10 53 48)">
                <rect x="10" y="23" width="86" height="58" rx="7" fill="#201f1c" />
                <rect x="8" y="19" width="86" height="58" rx="7" fill="#fffaf1" />
                <path d="M8 34h86v-8q0-7-7-7H15q-7 0-7 7Z" fill="#9de4c7" />
                <circle cx="30" cy="50" r="7" fill="#ccc1ff" />
                <path d="M18 68q1-9 12-9t12 9Z" fill="#ccc1ff" />
                <path d="M51 45h31M51 55h21M51 65h27" />
              </g>
              <path d="M84 48l18 7v13q0 11-18 19-18-8-18-19V55Z" fill="#ffdf79" />
              <path d="m76 66 6 6 10-12M15 14l-5-5m14 2V4M8 23l-5-1" />
            </g>
          </svg>
          <span class="choose">{{ busy ? 'Membuka gambar…' : '+ Pilih gambar' }}</span>
          <span>Foto KTP atau dokumen · JPG atau PNG</span>
        </button>
        <p v-if="!source && error" role="alert">{{ error }}</p>

        <template v-if="source">
          <div class="viewport">
            <canvas
              ref="canvas"
              aria-label="Pratinjau dokumen dengan watermark dan blok"
              :class="{ drawing }"
              :style="{ width: `${zoom * 100}%` }"
              @pointerdown="beginBlock"
              @pointermove="updateBlock"
              @pointerup="finishBlock"
              @pointercancel="cancelBlock"
              @lostpointercapture="cancelBlock"
              @contextmenu.prevent
            ></canvas>
          </div>
          <div class="row controls">
            <button
              class="block-button"
              type="button"
              :aria-pressed="drawing"
              :disabled="busy || !!draft"
              @click="drawing = !drawing"
            >
              <span aria-hidden="true"></span>
              {{ drawing ? 'Selesai' : 'Blok area' }}
            </button>
            <div class="zoom">
              <button
                type="button"
                aria-label="Perkecil"
                :disabled="zoom === 1 || !!draft"
                @click="zoom--"
              >
                −
              </button>
              {{ zoom }}×
              <button
                type="button"
                aria-label="Perbesar"
                :disabled="zoom === 3 || !!draft"
                @click="zoom++"
              >
                +
              </button>
            </div>
          </div>
          <small v-if="drawing" class="guidance">
            Tarik kotak di atas data yang ingin ditutup. Pilih Selesai untuk menggeser gambar.
          </small>
          <small v-else class="guidance">
            Perbesar gambar lalu pilih Blok area untuk menutupi data seperti sebagian NIK.
          </small>
          <div v-if="blocks.length" class="row undo">
            <b>{{ blocks.length }} blok</b>
            <button type="button" :disabled="busy || !!draft" @click="blocks.pop()">
              ↶ Batalkan blok terakhir
            </button>
          </div>
        </template>

        <p class="privacy">
          <svg width="21" height="23" viewBox="0 0 24 26" aria-hidden="true">
            <g stroke="currentColor" stroke-width="2" stroke-linejoin="round">
              <path d="M12 2Q7 5 2.5 5v7q0 7 9.5 12 9.5-5 9.5-12V5Q17 5 12 2Z" fill="#74d6a4" />
              <path d="m7.5 12 3.2 3.2 5.9-6" fill="none" stroke-linecap="round" />
            </g>
          </svg>
          File tidak diupload ke server.
        </p>
      </section>

      <section class="panel settings">
        <h2><span>2</span> Atur watermark</h2>
        <fieldset :disabled="busy">
          <label for="watermark-text">Teks watermark</label>
          <textarea
            id="watermark-text"
            v-model="mark.text"
            maxlength="160"
            rows="2"
            placeholder="Hanya untuk lamaran kerja di PT ..."
            spellcheck="false"
            autocomplete="off"
          ></textarea>
        </fieldset>
        <fieldset class="colors" :disabled="busy">
          <legend>Warna teks</legend>
          <button
            v-for="(color, name) in colors"
            :key="name"
            type="button"
            :style="{ backgroundColor: color }"
            :aria-label="name"
            :title="name"
            :aria-pressed="mark.color === color"
            @click="mark.color = color"
          ></button>
          <label class="custom" :class="{ selected: !Object.values(colors).includes(mark.color) }">
            <input v-model="mark.color" type="color" aria-label="Pilih warna lain" />
          </label>
        </fieldset>
        <fieldset class="sliders" :disabled="busy">
          <label v-for="slider in sliders" :key="slider.key">
            <span class="row">
              {{ slider.label }}
              <b>{{ mark[slider.key].toLocaleString('id-ID') }}{{ slider.unit }}</b>
            </span>
            <input
              v-model.number="mark[slider.key]"
              type="range"
              :min="slider.min"
              :max="slider.max"
              :step="slider.step"
              :aria-label="slider.label"
            />
          </label>
          <label class="repeat">
            <input v-model="mark.tiled" type="checkbox" />
            Ulangi watermark
          </label>
        </fieldset>
        <small v-if="!mark.text.trim() && !blocks.length" class="invalid">
          Masukkan teks atau blok area pada gambar.
        </small>
        <small v-else>Watermark dan blok menyatu permanen dengan gambar hasil.</small>
        <button type="submit" class="primary" :disabled="!canSave">
          {{ busy ? 'Memproses…' : `Unduh ${source ? format : 'hasil'} ↓` }}
        </button>
        <small v-if="result && source" role="status">
          {{ source.image.width }} × {{ source.image.height }} piksel · {{ fileSize(result.size) }}
        </small>
        <p v-if="source && error" role="alert">{{ error }}</p>
      </section>
    </form>
  </div>
</template>

<style scoped src="./tool.css"></style>

<style scoped>
.tool.watermark {
  --tool-color: #9de4c7;
}

.picker {
  background: #edfbf5;
  min-height: 260px;
}

.picker:hover:enabled {
  background: #d5f7e9;
}

.viewport {
  max-height: min(60dvh, 490px);
  overflow: auto;
  overscroll-behavior: contain;
  outline: 1px solid #aaa496;
}

canvas {
  display: block;
  height: auto;
  user-select: none;
}

canvas.drawing {
  touch-action: none;
  cursor: crosshair;
}

.block-button,
.zoom,
.colors,
.repeat {
  display: flex;
  align-items: center;
  gap: 10px;
}

.controls button {
  border: 2px solid;
  border-radius: 10px;
  min-width: 42px;
  height: 44px;
}

.block-button {
  font-size: 15px;
  font-weight: bold;
  padding-inline: 12px;
}

.block-button span {
  background: black;
  width: 18px;
  height: 13px;
}

.block-button[aria-pressed='true'] {
  background: var(--tool-color);
  box-shadow: 2px 2px var(--ink);
}

.zoom button {
  font-size: 22px;
}

.guidance {
  margin-top: -6px;
}

.undo {
  font-size: 14px;
  border-block: 1px solid #dcd7ce;
}

.undo button {
  min-height: 44px;
  text-decoration: underline;
}

.settings label {
  font-weight: bold;
}

textarea {
  display: block;
  margin-top: 6px;
  width: 100%;
  border: 2px solid;
  border-radius: 10px;
  padding: 10px 12px;
  font: inherit;
  color: inherit;
  resize: vertical;
}

.colors {
  gap: 14px;
  padding: 10px 4px 4px;
}

.colors button,
.custom {
  border: 1.5px solid;
  width: 36px;
  height: 36px;
  border-radius: 50%;
}

.colors [aria-pressed='true'],
.custom.selected {
  box-shadow:
    0 0 0 2px white,
    0 0 0 4px var(--ink);
}

.custom {
  background: conic-gradient(#e44, #fd5, #5c9, #4cf, #96e, #e44);
}

.custom:focus-within {
  outline: 3px solid #2259c0;
  outline-offset: 5px;
}

.custom input {
  width: 100%;
  height: 100%;
  cursor: pointer;
  opacity: 0;
}

.sliders input {
  accent-color: var(--ink);
  margin: 0;
  cursor: pointer;
}

.sliders b {
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}

input[type='range'] {
  width: 100%;
  height: 36px;
}

.repeat {
  min-height: 44px;
  cursor: pointer;
}

.repeat input {
  width: 18px;
  height: 18px;
}

.settings .primary:hover:enabled,
.controls button:hover:enabled {
  background: #75d7b0;
}

[role='status'] {
  text-align: center;
  margin-top: 12px;
}

@media (min-width: 860px) {
  .files:has(.viewport) {
    align-self: start;
  }
}
</style>
