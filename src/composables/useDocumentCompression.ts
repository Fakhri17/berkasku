import { computed, onUnmounted, ref, watch } from 'vue'
import {
  compressDocument,
  compressionLevels,
  fileSize,
  readDocumentImage,
  type DocumentImage,
} from '@/utils/documents'

type Output = { url: string; size: number }

function output(blob: Blob): Output {
  return { url: URL.createObjectURL(blob), size: blob.size }
}

function sizeWarning(minimumBytes: number) {
  const minimumKB = Math.ceil(minimumBytes / 1024)
  const size = fileSize(minimumKB * 1024)
  const suggestion = minimumKB >= 1024 ? `${size} (${minimumKB} KB)` : size
  return `Teks bisa sulit dibaca pada batas ini. Coba naikkan ke ${suggestion} atau lebih.`
}

export function useDocumentCompression() {
  const images = ref<DocumentImage[]>([])
  const format = ref<'jpg' | 'pdf'>('jpg')
  const level = ref<keyof typeof compressionLevels>('Medium')
  const maxBytes = ref<number | null>()
  const progress = ref('')
  const error = ref('')
  const fileError = ref('')
  const pages = ref<(Output | null)[]>([])
  const pdf = ref<Output>()
  const controller = new AbortController()
  const { signal } = controller
  const busy = computed(() => !!progress.value)
  const total = computed(() => images.value.reduce((sum, item) => sum + item.file.size, 0))

  function clearResults() {
    for (const page of pages.value) {
      if (page) URL.revokeObjectURL(page.url)
    }
    if (pdf.value) URL.revokeObjectURL(pdf.value.url)
    pages.value = []
    pdf.value = undefined
    error.value = ''
  }

  watch([images, format, level, maxBytes], clearResults, { deep: true })

  onUnmounted(() => {
    controller.abort()
    clearResults()
    for (const image of images.value) URL.revokeObjectURL(image.preview)
  })

  async function addFiles(files: File[]) {
    if (busy.value || !files.length) return
    fileError.value = ''
    let rejected = 0
    for (const [index, file] of files.entries()) {
      progress.value = `Membaca gambar ${index + 1} dari ${files.length}…`
      try {
        const image = await readDocumentImage(file)
        if (signal.aborted) URL.revokeObjectURL(image.preview)
        else images.value.push(image)
      } catch {
        rejected++
      }
      if (signal.aborted) return
    }
    if (rejected) {
      fileError.value = `${rejected} file tidak bisa dibuka. Pilih gambar JPG atau PNG yang tidak rusak.`
    }
    progress.value = ''
  }

  function remove(index: number, count = 1) {
    fileError.value = ''
    for (const image of images.value.splice(index, count)) URL.revokeObjectURL(image.preview)
  }

  function move(index: number, offset: number) {
    if (!images.value[index + offset]) return
    const [image] = images.value.splice(index, 1)
    if (image) images.value.splice(index + offset, 0, image)
  }

  async function compress() {
    if (maxBytes.value === null || !images.value.length || busy.value) return
    clearResults()
    progress.value = 'Menyiapkan berkas…'
    const options = { quality: compressionLevels[level.value].quality, maxBytes: maxBytes.value }
    try {
      if (format.value === 'pdf') {
        const { compressPdf } = await import('@/utils/documentPdf')
        const result = await compressPdf(images.value, options, signal, (step) => {
          progress.value = step
        })
        if (signal.aborted) return
        if (!result.pdf) {
          error.value = `${sizeWarning(result.minimumBytes)} Kamu juga bisa mengurangi jumlah halaman PDF.`
          return
        }
        pdf.value = output(result.pdf)
        pages.value = result.pages.map(output)
      } else {
        const results: (Blob | null)[] = []
        let minimumBytes = 0
        for (const [index, image] of images.value.entries()) {
          progress.value = `Mengompres gambar ${index + 1} dari ${images.value.length}…`
          const result = await compressDocument(image, options, signal)
          if (signal.aborted) return
          results.push(result.blob)
          if (!result.blob) minimumBytes = Math.max(minimumBytes, result.minimumBytes)
        }
        pages.value = results.map((blob) => (blob ? output(blob) : null))
        if (minimumBytes) error.value = sizeWarning(minimumBytes)
      }
    } catch {
      if (!signal.aborted) {
        error.value =
          'Berkas gagal diproses. Coba lagi dengan gambar lebih kecil atau lebih sedikit.'
      }
    } finally {
      progress.value = ''
    }
  }

  return {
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
  }
}
