<script setup lang="ts">
import { nextTick, ref } from 'vue'
import FileSizeLimit from '@/components/FileSizeLimit.vue'
import ToolIcon from '@/components/ToolIcon.vue'
import { useDocumentCompression } from '@/composables/useDocumentCompression'
import { compressionLevels, fileSize } from '@/utils/documents'

defineProps<{ title: string }>()

const {
  images,
  format,
  level,
  maxBytes,
  busy,
  progress,
  error,
  fileError,
  total,
  pages,
  pdf,
  addFiles,
  remove,
  move,
  compress,
} = useDocumentCompression()

const picker = ref<HTMLInputElement>()
const results = ref<HTMLElement>()
const dragging = ref(false)
const dialog = ref<HTMLDialogElement>()
const preview = ref('')
const zoomed = ref(false)

function selectFiles(event: Event) {
  const input = event.target as HTMLInputElement
  addFiles(Array.from(input.files ?? []))
  input.value = ''
}

function drop(event: DragEvent) {
  dragging.value = false
  addFiles(Array.from(event.dataTransfer?.files ?? []))
}

async function submit() {
  await compress()
  await nextTick()
  results.value?.focus()
}

function showPreview(url: string) {
  preview.value = url
  zoomed.value = false
  dialog.value?.showModal()
}
</script>

<template>
  <div class="tool">
    <div class="intro">
      <div class="tool-icon"><ToolIcon name="compress" /></div>
      <div>
        <h1>{{ title }}</h1>
        <p>Kecilkan ukuran gambar atau gabungkan beberapa gambar jadi satu PDF.</p>
      </div>
    </div>

    <form @submit.prevent="submit">
      <section
        class="panel files"
        :class="{ dragging }"
        @dragover.prevent="dragging = true"
        @dragleave.self="dragging = false"
        @drop.prevent="drop"
      >
        <div class="row">
          <h2><span>1</span> Pilih gambar</h2>
          <button
            v-if="images.length"
            type="button"
            class="clear"
            :disabled="busy"
            @click="remove(0, images.length)"
          >
            Hapus semua
          </button>
        </div>
        <input
          ref="picker"
          type="file"
          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
          multiple
          hidden
          :disabled="busy"
          @change="selectFiles"
        />
        <ol v-if="images.length">
          <li v-for="(image, index) in images" :key="image.preview">
            <div class="file-info">
              <img
                :src="image.preview"
                :style="{ transform: `rotate(${image.rotation}deg)` }"
                alt=""
              />
              <div>
                <strong>{{ index + 1 }}. {{ image.file.name }}</strong>
                <small>{{ fileSize(image.file.size) }}</small>
              </div>
            </div>
            <div class="actions">
              <button
                type="button"
                title="Geser ke atas"
                :aria-label="`Geser gambar ${index + 1} ke atas`"
                :disabled="busy || index === 0"
                @click="move(index, -1)"
              >
                <svg viewBox="0 0 24 24"><path d="M12 20V4m-7 7 7-7 7 7" /></svg>
              </button>
              <button
                type="button"
                title="Geser ke bawah"
                :aria-label="`Geser gambar ${index + 1} ke bawah`"
                :disabled="busy || index === images.length - 1"
                @click="move(index, 1)"
              >
                <svg viewBox="0 0 24 24"><path d="M12 4v16m-7-7 7 7 7-7" /></svg>
              </button>
              <button
                type="button"
                title="Putar 90°"
                :aria-label="`Putar gambar ${index + 1} 90°`"
                :disabled="busy"
                @click="image.rotation = (image.rotation + 90) % 360"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M20 4v6h-6m6 0a8.5 8.5 0 1 0 0 5" />
                </svg>
              </button>
              <button
                type="button"
                title="Hapus"
                :aria-label="`Hapus gambar ${index + 1}`"
                :disabled="busy"
                @click="remove(index)"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
                </svg>
              </button>
            </div>
          </li>
        </ol>
        <button
          type="button"
          class="picker"
          :class="{ compact: images.length }"
          :disabled="busy"
          @click="picker?.click()"
        >
          <svg v-if="!images.length" width="96" height="80" viewBox="0 0 96 80" aria-hidden="true">
            <g
              stroke="currentColor"
              stroke-width="3"
              stroke-linejoin="round"
              stroke-linecap="round"
            >
              <rect
                x="29"
                y="14"
                width="53"
                height="56"
                rx="5"
                fill="#ffdf79"
                transform="rotate(12 55 42)"
              />
              <g transform="rotate(-10 40 40)">
                <rect x="12" y="10" width="56" height="59" rx="5" fill="white" />
                <path d="M19 18h42v36H19Z" fill="#ccc1ff" />
                <circle cx="49" cy="29" r="5" fill="#ffdf79" stroke-width="2" />
                <path d="m19 47 12-14 12 13 7-6 11 10v4H19Z" fill="#9de4c7" stroke-width="2" />
              </g>
              <path d="M75 11l3-7m5 12 7-4M8 24l-5-3" />
            </g>
          </svg>
          <span class="choose">{{ images.length ? '+ Tambah gambar' : '+ Pilih gambar' }}</span>
          <span v-if="!images.length">JPG atau PNG · Bisa pilih banyak</span>
          <small v-if="!images.length" class="drag-hint">Atau tarik gambar ke sini</small>
        </button>
        <p v-if="fileError" role="alert">{{ fileError }}</p>
        <p v-if="images.length" class="summary">
          {{ images.length }} gambar · Total {{ fileSize(total) }}
        </p>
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
        <h2><span>2</span> Atur hasil</h2>
        <fieldset :disabled="busy">
          <legend>Format hasil</legend>
          <div class="formats">
            <label
              v-for="option in ['jpg', 'pdf']"
              :key="option"
              :class="{ active: format === option }"
            >
              <input v-model="format" type="radio" name="format" :value="option" />
              <b>{{ option.toUpperCase() }}</b>
              <small>{{ option === 'jpg' ? 'Per gambar' : 'Gabungan' }}</small>
            </label>
          </div>
        </fieldset>
        <fieldset :disabled="busy">
          <legend>Tingkat kompresi</legend>
          <div class="levels">
            <label
              v-for="(_, name) in compressionLevels"
              :key="name"
              :class="{ active: level === name }"
            >
              <input v-model="level" type="radio" name="level" :value="name" />
              {{ name }}
            </label>
          </div>
          <small aria-live="polite">{{ compressionLevels[level].hint }}</small>
        </fieldset>
        <FileSizeLimit
          v-model="maxBytes"
          :label="`Ukuran maksimal ${format === 'jpg' ? 'per gambar' : 'PDF gabungan'}`"
          :disabled="busy"
        />
        <button
          class="primary"
          type="submit"
          :disabled="busy || !images.length || maxBytes === null"
        >
          {{ busy ? progress : format === 'pdf' ? 'Buat PDF' : 'Kompres JPG' }}
          <span v-if="!busy" aria-hidden="true">→</span>
        </button>
        <p v-if="error && !pages.length" role="alert">{{ error }}</p>
      </section>
    </form>

    <section v-if="pages.length" ref="results" class="panel results" tabindex="-1">
      <h2>Hasil kompresi</h2>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-if="pages.some(Boolean)">Ketuk gambar untuk memeriksa apakah teks masih terbaca.</p>
      <div v-if="pdf" class="result-row">
        <div>
          <strong>{{ pages.length }} halaman PDF</strong>
          <p>
            {{ fileSize(total) }} → <b>{{ fileSize(pdf.size) }}</b>
          </p>
        </div>
        <a class="primary" :href="pdf.url" download="berkasku.pdf">Unduh PDF ↓</a>
      </div>
      <div :class="{ gallery: pdf }">
        <div v-for="(page, index) in pages" :key="index" class="result-row">
          <div class="file-info">
            <button
              v-if="page"
              class="preview"
              type="button"
              :aria-label="`Lihat hasil gambar ${index + 1}`"
              @click="showPreview(page.url)"
            >
              <img :src="page.url" loading="lazy" alt="" />
            </button>
            <div v-if="pdf">Halaman {{ index + 1 }}</div>
            <div v-else-if="images[index]">
              <strong>{{ images[index].file.name }}</strong>
              <p v-if="page">
                {{ fileSize(images[index].file.size) }} → <b>{{ fileSize(page.size) }}</b>
              </p>
              <p v-else class="invalid">Target terlalu kecil.</p>
            </div>
          </div>
          <a
            v-if="!pdf && page"
            class="primary"
            :href="page.url"
            :download="`${images[index]?.file.name.replace(/\.[^.]+$/, '')}-kompres.jpg`"
          >
            Unduh JPG ↓
          </a>
        </div>
      </div>
    </section>
    <dialog ref="dialog" aria-label="Pratinjau hasil" @close="preview = ''">
      <div class="row">
        <button type="button" @click="zoomed = !zoomed">
          {{ zoomed ? 'Pas di layar' : 'Ukuran asli' }}
        </button>
        <button type="button" @click="dialog?.close()">Tutup ×</button>
      </div>
      <div class="viewer">
        <img v-if="preview" :src="preview" :class="{ zoomed }" alt="Hasil kompresi" />
      </div>
    </dialog>
  </div>
</template>

<style scoped src="./tool.css"></style>
