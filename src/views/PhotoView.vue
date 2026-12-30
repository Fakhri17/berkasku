<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { printPhoto } from '@/utils/photoTransfer'
import FileSizeLimit from '@/components/FileSizeLimit.vue'
import ToolIcon from '@/components/ToolIcon.vue'
import { usePassportPhoto } from '@/composables/usePassportPhoto'
import { fileSize } from '@/utils/documents'
import { backgrounds, photoSizes } from '@/utils/passportPhoto'

defineProps<{ title: string }>()

const picker = ref<HTMLInputElement>()
const router = useRouter()
const camera = ref<HTMLInputElement>()
const {
  photo,
  canvas,
  crop,
  size,
  resolution,
  availableDpi,
  dpi,
  pixels,
  background,
  maxBytes,
  loading,
  busy,
  output,
  outputError,
  error,
  pickPhoto,
  clearPhoto,
  setBackground,
} = usePassportPhoto()
const { position, dragging, zoom, move, pointerDown, pointerMove, pointerUp, reset } = crop
</script>

<template>
  <div class="tool photo">
    <div class="intro">
      <div class="tool-icon"><ToolIcon name="photo" /></div>
      <div>
        <h1>{{ title }}</h1>
        <p>Atur posisi dan warna latar foto, lalu unduh JPG siap cetak hingga 600 DPI.</p>
      </div>
    </div>

    <form @submit.prevent>
      <section class="panel files">
        <div class="row">
          <h2><span>1</span> {{ photo ? 'Atur posisi' : 'Pilih foto' }}</h2>
          <button v-if="photo" type="button" class="clear" :disabled="busy" @click="clearPhoto">
            Ganti foto
          </button>
        </div>
        <input ref="picker" hidden type="file" accept="image/jpeg,image/png" @change="pickPhoto" />
        <input
          ref="camera"
          hidden
          type="file"
          accept="image/*"
          capture="user"
          @change="pickPhoto"
        />

        <div v-if="!photo" class="picker">
          <svg width="105" height="96" viewBox="0 0 105 96" fill="none" aria-hidden="true">
            <g
              stroke="currentColor"
              stroke-width="3"
              stroke-linejoin="round"
              stroke-linecap="round"
            >
              <rect
                x="27"
                y="11"
                width="59"
                height="75"
                rx="6"
                fill="#ffdf79"
                transform="rotate(10 57 48)"
              />
              <g transform="rotate(-8 46 46)">
                <rect x="15" y="7" width="59" height="75" rx="6" fill="white" />
                <path d="M22 14h45v54H22Z" fill="#cbbaff" />
                <path d="M26 68q1-18 18-18t19 18Z" fill="#9de4c7" />
                <circle cx="44" cy="36" r="11" fill="#fffaf1" />
                <path d="M33 36q-2-16 12-13 12 1 10 13l-6-6q-6 6-16 6Z" fill="currentColor" />
              </g>
              <path d="M91 4q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11Z" fill="#ff602f" />
              <path d="M3 72h10M8 67v10" />
            </g>
          </svg>
          <div class="sources">
            <button class="choose" type="button" :disabled="busy" @click="picker?.click()">
              + Pilih foto
            </button>
            <button class="choose camera" type="button" :disabled="busy" @click="camera?.click()">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <g stroke="currentColor" stroke-width="2" stroke-linejoin="round">
                  <path d="M2 7h5l2-3h6l2 3h5v13H2Z" />
                  <circle cx="12" cy="13" r="4" />
                </g>
              </svg>
              Kamera
            </button>
          </div>
          <small>Gunakan foto JPG atau PNG dengan wajah terlihat jelas.</small>
        </div>

        <div v-else class="editor">
          <div class="stage">
            <div class="frame" :class="{ dragging }">
              <canvas
                ref="canvas"
                tabindex="0"
                aria-label="Pratinjau pas foto. Geser atau gunakan tombol panah untuk mengatur posisi."
                @pointerdown="pointerDown"
                @pointermove="pointerMove"
                @pointerup="pointerUp"
                @pointercancel="pointerUp"
                @lostpointercapture="pointerUp"
                @keydown.left.prevent="move(-0.02, 0)"
                @keydown.right.prevent="move(0.02, 0)"
                @keydown.up.prevent="move(0, -0.02)"
                @keydown.down.prevent="move(0, 0.02)"
              ></canvas>
            </div>
          </div>
          <small>Geser untuk mengatur posisi. Cubit untuk memperbesar atau memperkecil.</small>
          <div class="zoom">
            <button
              type="button"
              aria-label="Perkecil"
              :disabled="position.zoom <= 1"
              @click="zoom(position.zoom - 0.1)"
            >
              −
            </button>
            <input
              type="range"
              aria-label="Perbesaran foto"
              min="1"
              max="3"
              step="0.01"
              :value="position.zoom"
              @input="zoom(($event.target as HTMLInputElement).valueAsNumber)"
            />
            <button
              type="button"
              aria-label="Perbesar"
              :disabled="position.zoom >= 3"
              @click="zoom(position.zoom + 0.1)"
            >
              +
            </button>
            <button type="button" class="reset" @click="reset">Atur ulang</button>
          </div>
        </div>
        <p v-if="!photo && error" role="alert">{{ error }}</p>
        <p class="privacy">
          <svg width="21" height="23" viewBox="0 0 24 26" aria-hidden="true">
            <g stroke="currentColor" stroke-width="2" stroke-linejoin="round">
              <path d="M12 2Q7 5 2.5 5v7q0 7 9.5 12 9.5-5 9.5-12V5Q17 5 12 2Z" fill="#74d6a4" />
              <path d="m7.5 12 3.2 3.2 5.9-6" fill="none" stroke-linecap="round" />
            </g>
          </svg>
          Foto tidak diupload ke server.
        </p>
      </section>

      <section class="panel settings">
        <h2><span>2</span> Atur hasil</h2>
        <fieldset>
          <legend>Ukuran cetak (cm)</legend>
          <div class="levels">
            <label
              v-for="option in photoSizes"
              :key="option.label"
              :class="{ active: size.label === option.label }"
            >
              <input v-model="size" type="radio" name="size" :value="option" />
              {{ option.label }}
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend>Resolusi cetak</legend>
          <div class="levels resolution">
            <label
              v-for="option in ['Otomatis', '300 DPI']"
              :key="option"
              :class="{ active: resolution === option }"
            >
              <input v-model="resolution" type="radio" name="resolution" :value="option" />
              {{ option }}
            </label>
          </div>
          <small>{{ pixels.width }} × {{ pixels.height }} piksel · {{ dpi }} DPI</small>
          <small v-if="availableDpi < 300" class="invalid">
            Foto bisa terlihat buram. Kurangi perbesaran atau pilih foto beresolusi lebih tinggi.
          </small>
        </fieldset>

        <fieldset :disabled="busy || !photo">
          <legend>Warna latar</legend>
          <div class="swatches">
            <button
              v-for="(color, name) in backgrounds"
              :key="name"
              type="button"
              :aria-pressed="background === name"
              @click="setBackground(name)"
            >
              <span :style="{ backgroundColor: color }"></span>
              {{ name }}
            </button>
          </div>
          <small v-if="!photo">Pilih foto untuk mengganti latar.</small>
          <small v-else-if="background === 'Asli'">Pilih warna untuk menghapus latar.</small>
          <small v-else>Periksa tepi rambut dan bahu sebelum mengunduh.</small>
        </fieldset>
        <p v-if="photo && error" role="alert">{{ error }}</p>
        <FileSizeLimit v-model="maxBytes" label="Ukuran maksimal JPG" :disabled="busy" />
        <p v-if="outputError" role="alert">{{ outputError }}</p>
        <a
          v-if="output"
          class="primary"
          :href="output.url"
          :download="`pas-foto-${size.label.replace('×', 'x')}.jpg`"
        >
          Unduh JPG ↓
        </a>
        <button v-else class="primary" type="button" disabled>Unduh JPG ↓</button>
        <small class="status" role="status">
          {{ output ? `Ukuran hasil: ${fileSize(output.bytes)}` : loading }}
        </small>
        <button
          v-if="output"
          class="print-link"
          type="button"
          @click="printPhoto(router, output.blob, size)"
        >
          Susun foto ini di lembar cetak →
        </button>
      </section>
    </form>
  </div>
</template>

<style scoped src="./tool.css"></style>

<style scoped>
.tool.photo {
  --tool-color: #ccc1ff;
}

.print-link {
  margin-top: 10px;
  padding: 10px;
  text-decoration: underline;
  font-weight: bold;
}

.picker {
  background: #f5f1ff;
  text-align: center;
  padding-inline: 8px;
}

.picker small {
  max-width: 34ch;
  text-wrap: balance;
}

.sources,
.zoom {
  display: flex;
  align-items: center;
  gap: 10px;
}

.sources {
  flex-wrap: wrap;
  justify-content: center;
}

.choose {
  padding: 10px 14px;
  font-size: 16px;
}

.camera {
  display: none;
  align-items: center;
  gap: 6px;
  background: white;
}

.camera svg {
  margin: 0;
}

.primary:hover,
.choose:hover:enabled {
  background: #b1a0ff;
}

.stage {
  display: grid;
  place-items: center;
  border-radius: 14px;
  padding: 14px;
  background: #ebe7f5;
}

.frame {
  position: relative;
  outline: 2px solid var(--ink);
}

canvas {
  display: block;
  height: min(88vw, 366px);
  width: auto;
  cursor: grab;
  touch-action: none;
}

.dragging canvas {
  cursor: grabbing;
}

.dragging::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(to right, #ffffffa8 1px, transparent 1px),
    linear-gradient(#ffffffa8 1px, transparent 1px);
  background-size: calc(100% / 3) calc(100% / 3);
}

.editor small,
.status {
  text-align: center;
  margin-top: 12px;
  text-wrap: balance;
}

.zoom {
  margin-top: 8px;
}

.zoom input {
  min-width: 0;
  flex: 1;
  height: 42px;
  accent-color: var(--ink);
}

.zoom button {
  height: 42px;
  min-width: 40px;
  border: 1.5px solid;
  border-radius: 10px;
  font-size: 22px;
}

.zoom .reset {
  border: 0;
  text-decoration: underline;
  font-size: 14px;
}

.resolution {
  grid-template-columns: 1fr 1fr;
}

.swatches {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  margin-block: 8px;
  gap: 6px;
}

.swatches button {
  border: 2px solid transparent;
  border-radius: 12px;
  font-size: 14px;
  padding-block: 7px;
}

.swatches [aria-pressed='true'] {
  border-color: var(--ink);
  background: #f1edff;
  font-weight: bold;
}

.swatches span {
  display: block;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1.5px solid;
  margin: 0 auto 4px;
}

.swatches button:first-child span {
  background: repeating-conic-gradient(#ccc 0 25%, white 0 50%) 50% / 14px 14px;
}

@media (any-pointer: coarse), (max-width: 600px) {
  .camera {
    display: flex;
  }
}
</style>
