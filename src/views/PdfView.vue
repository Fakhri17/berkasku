<script setup lang="ts">
import { computed, markRaw, onUnmounted, ref, watch, type Raw } from 'vue'
import type { PDFDocument } from 'pdf-lib'
import ToolIcon from '@/components/ToolIcon.vue'
import LocalPicker from '@/components/LocalPicker.vue'
import DownloadPanel from '@/components/DownloadPanel.vue'
import PdfPreview from '@/components/PdfPreview.vue'
import PageStepper from '@/components/PageStepper.vue'
import { useDownload } from '@/composables/useDownload'
import { fileSize } from '@/utils/documents'
import { maxPages, selectedPages } from '@/utils/pageSelection'

defineProps<{ title: string }>()

type Source = {
  id: number
  name: string
  bytes: number
  count: number
  range: string
  rotation: number
  turns: number[]
  file: File
  pdf: Raw<PDFDocument>
}

let nextId = 0
let disposed = false
const sources = ref<Source[]>([])
const progress = ref('')
const warnings = ref<string[]>([])
const total = computed(() => sources.value.reduce((sum, item) => sum + item.bytes, 0))
const selections = computed(() =>
  sources.value.map((item) => selectedPages(item.range, item.count, item.turns)),
)
const count = computed(() => selections.value.reduce((sum, pages) => sum + (pages?.length ?? 0), 0))
const valid = computed(
  () => count.value > 0 && count.value <= maxPages && selections.value.every(Boolean),
)
const { result, error, exporting, prepare } = useDownload(() => sources.value)
const busy = computed(() => !!progress.value || exporting.value)
const current = ref(1)
const pages = computed(() =>
  valid.value
    ? sources.value.flatMap((source, index) =>
        selections.value[index]!.map((page, position) => ({
          ...page,
          source,
          position,
          indexInList: index,
        })),
      )
    : [],
)
const active = computed(() => pages.value[current.value - 1])
watch(count, (total) => (current.value = Math.max(1, Math.min(current.value, total))))
onUnmounted(() => (disposed = true))

async function add(files: File[]) {
  if (busy.value) return
  warnings.value = []
  progress.value = 'Membuka PDF…'
  try {
    const { PDFDocument, EncryptedPDFError } = await import('pdf-lib')
    for (const [index, file] of files.entries()) {
      if (disposed) return
      if (total.value + file.size > 50 * 1024 ** 2) {
        warnings.value.push(`${file.name}: total file akan melebihi 50 MB.`)
        continue
      }
      progress.value = `Membaca PDF ${index + 1} dari ${files.length}…`
      try {
        const pdf = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false })
        const count = pdf.getPageCount()
        if (!count) throw new Error()
        if (disposed) return
        sources.value.push({
          id: nextId++,
          name: file.name,
          bytes: file.size,
          count,
          range: '',
          rotation: 0,
          turns: [],
          file,
          pdf: markRaw(pdf),
        })
      } catch (cause) {
        const reason =
          cause instanceof EncryptedPDFError
            ? 'PDF terkunci. Pilih salinan tanpa sandi.'
            : 'File bukan PDF yang bisa dibaca.'
        warnings.value.push(`${file.name}: ${reason}`)
      }
    }
  } catch {
    warnings.value.push('Alat PDF gagal dimuat. Muat ulang halaman lalu coba lagi.')
  } finally {
    progress.value = ''
  }
}

function clearFiles() {
  sources.value = []
  warnings.value = []
}

function move(index: number, offset: number) {
  const [source] = sources.value.splice(index, 1)
  sources.value.splice(index + offset, 0, source!)
}

function showSource(index: number) {
  const start = pages.value.findIndex((page) => page.indexInList === index)
  if (start >= 0) current.value = start + 1
}

function updateRange(index: number, event: Event) {
  const source = sources.value[index]!
  source.range = (event.target as HTMLInputElement).value
  source.turns = []
  showSource(index)
}

function editPage(action: 'left' | 'right' | 'rotate' | 'delete' | 'copy') {
  const page = active.value
  if (!page || busy.value) return
  const { source, position, indexInList } = page
  const list = selections.value[indexInList]!.slice()
  if (action === 'rotate') {
    source.turns[position] = (page.turn + 90) % 360
    return
  }
  if (action === 'delete') {
    if (list.length === 1) return
    list.splice(position, 1)
  } else if (action === 'copy') {
    if (count.value >= maxPages) return
    list.splice(position, 0, list[position]!)
    current.value++
  } else {
    const delta = action === 'left' ? -1 : 1
    if (!list[position + delta]) return
    list.splice(position + delta, 0, ...list.splice(position, 1))
    current.value += delta
  }
  source.range = list.map((item) => item.index + 1).join(', ')
  source.turns = list.map((item) => item.turn)
}

function submit() {
  if (!valid.value || busy.value) return
  prepare(async (signal) => {
    const { PDFDocument, degrees } = await import('pdf-lib')
    const output = await PDFDocument.create({ updateMetadata: false })
    for (const [index, source] of sources.value.entries()) {
      signal.throwIfAborted()
      const selected = selections.value[index]!
      const copies = await output.copyPages(
        source.pdf,
        selected.map((item) => item.index),
      )
      for (const [position, page] of copies.entries()) {
        const rotation = source.rotation + selected[position]!.turn
        if (rotation) page.setRotation(degrees((page.getRotation().angle + rotation) % 360))
        output.addPage(page)
      }
    }
    const bytes = await output.save({ useObjectStreams: true })
    return {
      file: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
      detail: `${count.value} halaman dari ${sources.value.length} PDF`,
    }
  })
}
</script>

<template>
  <div class="tool pdf">
    <div class="intro">
      <div class="tool-icon"><ToolIcon name="pages" /></div>
      <div>
        <h1>{{ title }}</h1>
        <p>
          Ambil halaman yang dibutuhkan atau gabungkan beberapa PDF tanpa mengubahnya jadi gambar.
        </p>
      </div>
    </div>
    <form @submit.prevent="submit">
      <section class="panel files">
        <div class="row">
          <h2><span>1</span> Susun PDF</h2>
          <button
            v-if="sources.length"
            type="button"
            class="clear"
            :disabled="busy"
            @click="clearFiles"
          >
            Hapus semua
          </button>
        </div>
        <ol v-if="sources.length">
          <li v-for="(item, index) in sources" :key="item.id">
            <div class="file-info">
              <div>
                <strong>{{ index + 1 }}. {{ item.name }}</strong>
                <small>{{ item.count }} halaman · {{ fileSize(item.bytes) }}</small>
              </div>
            </div>
            <div class="actions">
              <button
                type="button"
                :disabled="busy || !index"
                :aria-label="`Geser PDF ${index + 1} ke atas`"
                @click="move(index, -1)"
              >
                ↑
              </button>
              <button
                type="button"
                :disabled="busy || index === sources.length - 1"
                :aria-label="`Geser PDF ${index + 1} ke bawah`"
                @click="move(index, 1)"
              >
                ↓
              </button>
              <button
                type="button"
                :disabled="busy"
                :aria-label="`Hapus PDF ${index + 1}`"
                @click="sources.splice(index, 1)"
              >
                ×
              </button>
            </div>
            <div class="options">
              <label>
                Halaman
                <input
                  :value="item.range"
                  @input="updateRange(index, $event)"
                  type="text"
                  maxlength="6000"
                  placeholder="Semua"
                  :disabled="busy"
                  :aria-invalid="!selections[index]"
                />
              </label>
              <label>
                Putar ke kanan
                <select v-model="item.rotation" :disabled="busy">
                  <option v-for="angle in [0, 90, 180, 270]" :key="angle" :value="angle">
                    {{ angle }}°
                  </option>
                </select>
              </label>
            </div>
            <small v-if="!selections[index]" class="invalid">
              Gunakan nomor 1–{{ item.count }} dan pilih maksimal {{ maxPages }} halaman.
            </small>
            <button
              v-else
              type="button"
              class="source-link"
              :disabled="!valid"
              @click="showSource(index)"
            >
              Lihat {{ selections[index]?.length }} halaman terpilih →
            </button>
          </li>
        </ol>
        <LocalPicker
          icon="pages"
          :label="sources.length ? 'Tambah PDF' : 'Pilih PDF'"
          :compact="!!sources.length"
          :disabled="busy"
          @select="add"
        />
        <div v-if="warnings.length" role="alert">
          <p v-for="(warning, index) in warnings" :key="index">{{ warning }}</p>
        </div>
        <small
          >Kosongkan untuk semua halaman. Contoh: <b>3, 1-2, 5</b> atau <b>4-1</b>. Mengetik ulang
          rentang mengatur ulang rotasi per halaman.</small
        >
        <p class="privacy">File diproses di perangkatmu.</p>
      </section>
      <section class="panel settings">
        <h2><span>2</span> Edit halaman</h2>
        <template v-if="active">
          <PageStepper v-model="current" :total="count" />
          <PdfPreview
            :file="active.source.file"
            :page="active.index + 1"
            :rotation="active.source.rotation + active.turn"
          />
          <small class="caption"
            >{{ active.source.name }} · Halaman asli {{ active.index + 1 }} · Putar
            {{ (active.source.rotation + active.turn) % 360 }}°</small
          >
          <div class="page-actions">
            <button
              type="button"
              :disabled="busy || active.position === 0"
              @click="editPage('left')"
            >
              ← Geser
            </button>
            <button
              type="button"
              :disabled="busy || active.position + 1 === selections[active.indexInList]?.length"
              @click="editPage('right')"
            >
              Geser →
            </button>
            <button type="button" :disabled="busy" @click="editPage('rotate')">↻ 90°</button>
            <button type="button" :disabled="busy || count >= maxPages" @click="editPage('copy')">
              Salin
            </button>
            <button
              type="button"
              :disabled="busy || selections[active.indexInList]?.length === 1"
              @click="editPage('delete')"
            >
              Hapus
            </button>
          </div>
          <small
            >Geser dalam satu file. Untuk memindahkan atau menghapus seluruh file, gunakan tombol di
            daftar PDF.</small
          >
        </template>
        <small v-else>{{
          sources.length
            ? 'Periksa kembali rentang dan jumlah halaman.'
            : 'Pilih PDF untuk melihat, memutar, atau menyusun halamannya di sini.'
        }}</small>
        <p role="status">
          {{ sources.length }} PDF · {{ fileSize(total) }} · {{ count }} halaman dipilih
        </p>
        <small v-if="count > maxPages" class="invalid"
          >Maksimal {{ maxPages }} halaman per hasil.</small
        >
        <small
          >Gunakan PDF tepercaya. Formulir dan tanda tangan digital bisa kehilangan fungsinya.
          Memilih halaman tidak menjamin data sensitif di bagian lain terhapus.</small
        >
        <button class="primary" type="submit" :disabled="busy || !valid">
          {{ progress || (exporting ? 'Menyusun halaman…' : 'Tinjau PDF akhir →') }}
        </button>
        <p v-if="error" role="alert">{{ error }}</p>
      </section>
    </form>
    <DownloadPanel v-if="result" :result="result" name="dokumen-tersusun" format="pdf" />
  </div>
</template>

<style scoped src="./tool.css"></style>
<style scoped>
.tool.pdf {
  --tool-color: #a9d9ff;
  overflow-wrap: anywhere;
}

.options {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
  width: 100%;
  font-size: 14px;
  font-weight: bold;
}

input,
select {
  display: block;
  width: 100%;
  margin-top: 4px;
  padding: 10px;
  font: inherit;
  font-size: 16px;
  border: 2px solid;
  border-radius: 10px;
  color: inherit;
  background: white;
}

.actions button {
  font-size: 20px;
}

.settings {
  gap: 14px;
}

.source-link {
  color: #144e89;
  font-weight: bold;
  text-decoration: underline;
  min-height: 36px;
}
.caption {
  text-align: center;
}
.page-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
}
.page-actions button {
  border: 1.5px solid;
  border-radius: 9px;
  padding: 8px 10px;
  min-height: 42px;
  font-weight: bold;
  font-size: 14px;
}
.page-actions button:hover:enabled {
  background: var(--tool-color);
}
.page-actions button:last-child {
  color: #a12b0f;
}
@media (min-width: 860px) {
  form {
    grid-template-columns: minmax(0, 1fr) 52%;
    align-items: start;
  }
}
</style>
